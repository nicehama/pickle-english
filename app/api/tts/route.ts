import { NextResponse } from "next/server";

/*
 * /api/tts?text=Hello&lang=en&speed=1.0
 *
 * iOS Safari의 speechSynthesis는 무음·발화 누락이 잦아서, 서버에서 실제 오디오(mp3)를
 * 만들어 주는 경로입니다.
 *   1) OPENAI_API_KEY 가 있으면 OpenAI TTS (tts-1)
 *   2) 없거나 실패하면 Google Translate TTS 공개 오디오를 서버에서 프록시
 *   3) 둘 다 실패하면 502 → 클라이언트가 Web Speech API로 폴백
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_CHARS = 600;
const GOOGLE_CHUNK = 185;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

function timeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

function cleanText(raw: string | null): string {
  return String(raw ?? "")
    .replace(/\s+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_CHARS);
}

function normalizeLang(raw: string | null): string {
  const lang = String(raw ?? "en").toLowerCase();
  if (lang.startsWith("ko")) return "ko";
  if (lang.startsWith("ja")) return "ja";
  if (lang.startsWith("zh")) return "zh-CN";
  return "en";
}

function clampSpeed(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(1.5, Math.max(0.5, Math.round(n * 100) / 100));
}

/* ---------------- OpenAI ---------------- */

const OPENAI_VOICES = new Set(["alloy", "echo", "fable", "onyx", "nova", "shimmer", "coral", "sage"]);

async function openAiSpeech(text: string, speed: number, voice: string): Promise<Buffer> {
  const key = process.env.OPENAI_API_KEY as string;
  const model = process.env.OPENAI_TTS_MODEL || "tts-1";
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      voice,
      input: text,
      response_format: "mp3",
      speed,
    }),
    signal: timeoutSignal(20000),
  });
  if (!res.ok) throw new Error(`openai ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error("openai short body");
  return buf;
}

/* ---------------- Google Translate TTS 프록시 ---------------- */

function splitChunks(text: string, limit = GOOGLE_CHUNK): string[] {
  const sentences = text.match(/[^.!?…,;]+[.!?…,;]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let cur = "";
  const flush = () => {
    const t = cur.trim();
    if (t) chunks.push(t);
    cur = "";
  };
  const pushWords = (sentence: string) => {
    for (const word of sentence.split(" ")) {
      if (!word) continue;
      if ((cur ? cur + " " + word : word).length > limit) flush();
      cur = cur ? cur + " " + word : word;
    }
    flush();
  };
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > limit) {
      flush();
      pushWords(sentence);
    } else if ((cur ? cur + " " + sentence : sentence).length > limit) {
      flush();
      cur = sentence;
    } else {
      cur = cur ? cur + " " + sentence : sentence;
    }
  }
  flush();
  return chunks.length ? chunks : [text];
}

async function googleChunk(chunk: string, lang: string): Promise<Buffer> {
  const query = `ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
  const hosts = ["https://translate.google.com/translate_tts", "https://translate.googleapis.com/translate_tts"];
  let lastError: unknown = null;
  for (const host of hosts) {
    try {
      const res = await fetch(`${host}?${query}`, {
        headers: { "User-Agent": UA, Referer: "https://translate.google.com/", Accept: "audio/mpeg,*/*" },
        signal: timeoutSignal(12000),
      });
      if (!res.ok) throw new Error(`google ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 512) throw new Error("google short body");
      return buf;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("google failed");
}

async function googleSpeech(text: string, lang: string): Promise<Buffer> {
  const chunks = splitChunks(text);
  const parts: Buffer[] = [];
  for (const chunk of chunks) {
    // 짧은 문장을 여러 개 이어 붙일 때 지나친 연속 요청을 피합니다.
    if (parts.length) await new Promise((r) => setTimeout(r, 60));
    parts.push(await googleChunk(chunk, lang));
  }
  return Buffer.concat(parts);
}

/* ---------------- handler ---------------- */

export async function GET(req: Request) {
  const url = new URL(req.url);
  const text = cleanText(url.searchParams.get("text") ?? url.searchParams.get("q"));
  if (!text) return NextResponse.json({ error: "empty text" }, { status: 400 });

  const lang = normalizeLang(url.searchParams.get("lang"));
  const speed = clampSpeed(url.searchParams.get("speed"));
  const requestedVoice = String(url.searchParams.get("voice") ?? "").toLowerCase();
  const voice = OPENAI_VOICES.has(requestedVoice) ? requestedVoice : "nova";

  let audio: Buffer | null = null;
  let source = "";

  if (process.env.OPENAI_API_KEY) {
    try {
      audio = await openAiSpeech(text, speed, voice);
      source = "openai";
    } catch (err) {
      console.warn("[tts] openai 실패, google로 폴백:", err instanceof Error ? err.message : err);
    }
  }

  if (!audio) {
    try {
      audio = await googleSpeech(text, lang);
      source = "google";
    } catch (err) {
      console.warn("[tts] google 실패:", err instanceof Error ? err.message : err);
      return NextResponse.json(
        { error: "tts_unavailable", detail: err instanceof Error ? err.message : String(err) },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  return new NextResponse(audio, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(audio.length),
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "X-TTS-Source": source,
      "X-TTS-Voice": source === "openai" ? voice : `google-${lang}`,
      "X-TTS-Chars": String(text.length),
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-TTS-Source": process.env.OPENAI_API_KEY ? "openai" : "google" },
  });
}
