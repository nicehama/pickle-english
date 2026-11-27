import { NextResponse } from "next/server";
import { correctDemo, type CorrectionResult } from "@/lib/feedback";
import { SCENARIO_MAP } from "@/lib/data/scenarios";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonFrom(text: string): any | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function GET() {
  return NextResponse.json({ ok: true, mode: process.env.OPENAI_API_KEY ? "openai" : "demo" });
}

export async function POST(req: Request) {
  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const text = String(body?.text ?? "").trim().slice(0, 600);
  const scenarioId = typeof body?.scenarioId === "string" ? body.scenarioId : undefined;
  if (!text) return NextResponse.json({ error: "empty text" }, { status: 400 });

  const scenario = scenarioId ? SCENARIO_MAP[scenarioId] : undefined;
  const key = process.env.OPENAI_API_KEY;

  if (key) {
    try {
      const system = [
        "You are a warm, precise English coach for Korean learners.",
        scenario ? `The learner is role-playing: ${scenario.title} (${scenario.place}).` : "",
        "Correct the learner's sentence. Keep their meaning. Fix grammar, articles, prepositions and politeness.",
        "Then give ONE natural expression a native speaker would actually use in this situation.",
        "Write all explanations in Korean, short and concrete (no more than 40 Korean characters each).",
        'Return strict JSON only: {"corrected": "...", "points": ["...", "..."], "natural": "...", "naturalNote": "..."}',
      ]
        .filter(Boolean)
        .join(" ");
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: system },
            { role: "user", content: text },
          ],
          temperature: 0.3,
          max_tokens: 320,
          response_format: { type: "json_object" },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = jsonFrom(String(data?.choices?.[0]?.message?.content ?? ""));
        if (parsed?.corrected) {
          const result: CorrectionResult = {
            original: text,
            corrected: String(parsed.corrected),
            points: Array.isArray(parsed.points) ? parsed.points.slice(0, 3).map(String) : [],
            natural: String(parsed.natural ?? parsed.corrected),
            naturalNote: String(parsed.naturalNote ?? ""),
            source: "ai",
          };
          return NextResponse.json(result);
        }
      }
    } catch {
      /* 데모 엔진으로 폴백 */
    }
  }

  return NextResponse.json(correctDemo(text, scenarioId));
}
