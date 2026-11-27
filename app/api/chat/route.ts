import { NextResponse } from "next/server";
import { SCENARIO_MAP, type Scenario } from "@/lib/data/scenarios";
import { demoReply } from "@/lib/feedback";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonFrom(text: string): { ai?: string; ko?: string } | null {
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
  return NextResponse.json({
    ok: true,
    mode: process.env.OPENAI_API_KEY ? "openai" : "demo",
    scenarios: Object.keys(SCENARIO_MAP),
  });
}

export async function POST(req: Request) {
  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const scenario: Scenario | undefined = SCENARIO_MAP[body?.scenarioId];
  if (!scenario) return NextResponse.json({ error: "unknown scenario" }, { status: 404 });
  const text: string = String(body?.text ?? "").slice(0, 600);
  const userTurnCount = Math.max(1, Number(body?.userTurnCount) || 1);
  const history: { role: string; text: string }[] = Array.isArray(body?.history) ? body.history.slice(-8) : [];
  const key = process.env.OPENAI_API_KEY;

  if (key) {
    try {
      const system = [
        `You are ${scenario.persona.name}, the ${scenario.persona.role} at ${scenario.place}.`,
        `You are role-playing with a Korean learner of English in a ${scenario.title} situation.`,
        `Speak like a real person in that job: 1-2 short, natural sentences, and gently push the conversation forward so the learner can finish these missions: ${scenario.missions.map((m) => m.en).join(", ")}.`,
        `Never switch to Korean inside the English line. Keep it under 35 words.`,
        `Return strict JSON only: {"ai": "<your English line>", "ko": "<natural Korean translation>"}`,
      ].join(" ");
      const messages = [
        { role: "system", content: system },
        ...history.map((h) => ({ role: h.role === "ai" ? "assistant" : "user", content: h.text })),
        { role: "user", content: text },
      ];
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages,
          temperature: 0.7,
          max_tokens: 220,
          response_format: { type: "json_object" },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = jsonFrom(String(data?.choices?.[0]?.message?.content ?? ""));
        if (parsed?.ai) return NextResponse.json({ ai: parsed.ai, ko: parsed.ko ?? "", source: "openai" });
      }
    } catch {
      /* 키가 있어도 실패하면 데모로 매끄럽게 이어갑니다 */
    }
  }

  const reply = demoReply(scenario, userTurnCount, text);
  return NextResponse.json({ ...reply, source: "demo" });
}
