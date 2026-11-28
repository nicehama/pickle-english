"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SCENARIOS, SCENARIO_MAP, type Scenario } from "@/lib/data/scenarios";
import { correctDemo, currentHint, demoReply, type CorrectionResult } from "@/lib/feedback";
import { matchesAny } from "@/lib/text";
import { useEnglish, type ChatTurn } from "@/lib/store";
import { speak, useRecognition } from "@/lib/speech";
import { sfxComplete, sfxMission } from "@/lib/sfx";
import { Progress, SpeakButton, SpeedToggle, Toast } from "./ui";

export default function ChatTab() {
  const scenarios = useEnglish((s) => s.scenarios);
  const [open, setOpen] = useState<string | null>(null);

  if (open) return <ChatRoom scenarioId={open} onExit={() => setOpen(null)} />;

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-br from-ai-500 to-[#5E1839] px-5 py-5 text-white">
          <p className="text-[11px] font-black tracking-wide text-white/70">AI ROLEPLAY · MISSION CLEAR</p>
          <h2 className="mt-1 text-xl font-black">미션을 깨며 진짜 대화를 합니다</h2>
          <p className="mt-1 text-[12.5px] font-semibold leading-relaxed text-white/80">
            시나리오마다 미션 3개가 있어요. 말할 때마다 자동으로 체크되고, 문장마다 교정 카드와 원어민 표현이 붙습니다.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-black/5">
          {[
            { v: "🎯 3", l: "미션 체크리스트" },
            { v: "✍️ 실시간", l: "문장 교정" },
            { v: "🔊 0.8~1.2x", l: "AI 음성 속도" },
          ].map((x) => (
            <div key={x.l} className="px-3 py-3 text-center">
              <p className="text-[13px] font-black">{x.v}</p>
              <p className="text-[10.5px] font-bold text-ink/40">{x.l}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((s) => {
          const session = scenarios[s.id];
          const done = session?.missions.length ?? 0;
          const cleared = !!session?.completedAt;
          return (
            <button key={s.id} onClick={() => setOpen(s.id)} className="card p-4 text-left transition-transform hover:-translate-y-0.5">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ai-50 text-2xl">{s.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[15px] font-black">{s.title}</p>
                    {cleared && <span className="chip bg-brand-50 text-brand-700">클리어</span>}
                  </div>
                  <p className="text-[11.5px] font-semibold text-ink/40">{s.place} · {s.persona.name} {s.persona.role}</p>
                  <p className="mt-1 text-[11px] font-bold text-ai-600">미션 {done}/{s.missions.length} · {session?.turns.length ? "이어하기" : "대화 시작"}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5">
                {s.missions.map((m) => (
                  <span
                    key={m.id}
                    className={`flex-1 truncate rounded-lg px-2 py-1 text-center text-[10px] font-bold ${
                      session?.missions.includes(m.id) ? "bg-brand-50 text-brand-700" : "bg-black/[0.04] text-ink/35"
                    }`}
                  >
                    {session?.missions.includes(m.id) ? "✅ " : ""}
                    {m.label}
                  </span>
                ))}
              </div>
              <Progress value={(done / s.missions.length) * 100} className="mt-2" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

async function postJson<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function ChatRoom({ scenarioId, onExit }: { scenarioId: string; onExit: () => void }) {
  const scenario = SCENARIO_MAP[scenarioId] as Scenario;
  const session = useEnglish((s) => s.scenarios[scenarioId]);
  const saveTurns = useEnglish((s) => s.saveTurns);
  const setMission = useEnglish((s) => s.setMission);
  const completeScenario = useEnglish((s) => s.completeScenario);
  const resetScenario = useEnglish((s) => s.resetScenario);
  const settings = useEnglish((s) => s.settings);
  const setSettings = useEnglish((s) => s.setSettings);

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [missions, setMissions] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"mic" | "type">("type");
  const [justCleared, setJustCleared] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rec = useRecognition();

  // 첫 진입: AI 오프닝 + 저장된 대화 복원
  useEffect(() => {
    const saved = useEnglish.getState().scenarios[scenarioId];
    if (saved?.turns?.length) {
      setTurns(saved.turns);
      setMissions(saved.missions);
    } else {
      const opening: ChatTurn = {
        id: "ai-0",
        role: "ai",
        text: scenario.beats[0].ai,
        ko: scenario.beats[0].ko,
      };
      setTurns([opening]);
      saveTurns(scenarioId, [opening]);
      setMissions([]);
    }
  }, [scenarioId, scenario, saveTurns]);

  const userTurnCount = useMemo(() => turns.filter((t) => t.role === "user").length, [turns]);
  const allMissions = missions.length === scenario.missions.length;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, pending]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || pending) return;
      setInput("");
      setShowHint(false);
      const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: "user", text };
      const withUser = [...turns, userTurn];
      setTurns(withUser);
      setPending(true);

      // 1) 미션 자동 체크
      const newly: string[] = [];
      for (const m of scenario.missions) {
        if (missions.includes(m.id) || newly.includes(m.id)) continue;
        if (matchesAny(text, m.keywords)) {
          newly.push(m.id);
          setMission(scenarioId, m.id);
          setJustCleared(m.label);
          setTimeout(() => setJustCleared(null), 2200);
        }
      }
      const nextMissions = [...missions, ...newly];
      if (newly.length) setMissions(nextMissions);

      // 2) 교정 카드 + AI 응답 (키 없으면 서버/클라이언트 모두 스마트 데모)
      const localCorrection = correctDemo(text, scenarioId);
      const [corr, chat] = await Promise.all([
        postJson<CorrectionResult>("/api/correct", { text, scenarioId }),
        postJson<{ ai: string; ko?: string }>("/api/chat", {
          scenarioId,
          userTurnCount: userTurnCount + 1,
          text,
          history: withUser.slice(-8).map((t) => ({ role: t.role, text: t.text })),
        }),
      ]);

      const correction = corr ?? localCorrection;
      const reply = chat ?? demoReply(scenario, userTurnCount + 1, text);

      setTurns((prev) => {
        const updated = prev.map((t) => (t.id === userTurn.id ? { ...t, correction } : t));
        const aiTurn: ChatTurn = { id: `a-${Date.now()}`, role: "ai", text: reply.ai, ko: reply.ko };
        const next = [...updated, aiTurn];
        saveTurns(scenarioId, next);
        return next;
      });
      setPending(false);

      if (settings.autoPlay) void speak(reply.ai, settings.rate);

      if (nextMissions.length === scenario.missions.length) {
        completeScenario(scenarioId);
        sfxComplete();
        setToast("🎉 모든 미션 클리어! 시나리오 완료");
      } else if (newly.length) {
        sfxMission();
        setToast(`✅ 미션 달성: ${newly.map((id) => scenario.missions.find((m) => m.id === id)?.label).join(", ")}`);
      }
    },
    [pending, turns, missions, scenario, scenarioId, saveTurns, setMission, completeScenario, settings.autoPlay, settings.rate, userTurnCount]
  );

  const hint = currentHint(scenario, userTurnCount);
  const missionDone = missions.length;

  return (
    <div className="fixed inset-0 z-40 !mt-0 flex flex-col bg-paper">
      <header className="border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2.5">
          <button onClick={onExit} aria-label="닫기" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-black/[0.06] text-ink/50">
            ✕
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-black leading-tight">
              {scenario.icon} {scenario.title}
            </p>
            <p className="truncate text-[10.5px] font-semibold text-ink/40">
              {scenario.persona.emoji} {scenario.persona.name} · {scenario.place}
            </p>
          </div>
          <button
            className={`btn-ghost flex-none px-2.5 py-1.5 text-[11px] ${settings.subtitles ? "text-ai-600" : "text-ink/35"}`}
            onClick={() => setSettings({ subtitles: !settings.subtitles })}
          >
            자막 {settings.subtitles ? "ON" : "OFF"}
          </button>
        </div>

        {/* 미션 체크리스트 */}
        <div className="mx-auto max-w-3xl px-4 pb-2.5">
          <div className="rounded-2xl bg-gradient-to-r from-ai-50 to-brand-50 p-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="text-[10.5px] font-black tracking-wide text-ai-600">오늘의 미션 {missionDone}/{scenario.missions.length}</p>
              <div className="flex items-center gap-1.5">
                {allMissions && <span className="chip bg-brand-500 text-white">미션 클리어 🎉</span>}
                <SpeedToggle rate={settings.rate} onChange={(r) => setSettings({ rate: r })} compact />
              </div>
            </div>
            <div className="mt-1.5 grid gap-1 sm:grid-cols-3">
              {scenario.missions.map((m) => {
                const done = missions.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors ${
                      done ? "bg-white text-brand-700" : "bg-white/60 text-ink/45"
                    }`}
                  >
                    <span className={`flex h-4 w-4 flex-none items-center justify-center rounded-full text-[9px] ${done ? "bg-brand-500 text-white" : "border border-ink/20 text-transparent"}`}>
                      ✓
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold leading-tight">{m.label}</p>
                      <p className="hidden truncate text-[9px] font-semibold text-ink/30 sm:block">{m.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-44 pt-3">
        <div className="mx-auto max-w-3xl space-y-3">
          {turns.map((t) =>
            t.role === "ai" ? (
              <div key={t.id} className="flex items-start gap-2">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-ai-100 text-base">{scenario.persona.emoji}</span>
                <div className="max-w-[85%]">
                  <div className="rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5 shadow-sm">
                    <p className="text-[14px] font-semibold leading-relaxed text-ink">{t.text}</p>
                    {settings.subtitles && t.ko && <p className="mt-1 text-[11.5px] font-semibold text-ink/40">{t.ko}</p>}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <SpeakButton text={t.text} rate={settings.rate} label="다시 듣기" />
                  </div>
                </div>
              </div>
            ) : (
              <div key={t.id} className="space-y-2">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-brand-500 px-3.5 py-2.5 text-white shadow-sm">
                    <p className="text-[14px] font-semibold leading-relaxed">{t.text}</p>
                  </div>
                </div>
                {t.correction && <CorrectionCard c={t.correction} rate={settings.rate} />}
              </div>
            )
          )}
          {pending && (
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ai-100 text-base">{scenario.persona.emoji}</span>
              <div className="flex gap-1 rounded-2xl bg-white px-3 py-3 shadow-sm">
                <Dot delay="0ms" />
                <Dot delay="150ms" />
                <Dot delay="300ms" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/95 backdrop-blur thumb-zone">
        <div className="mx-auto max-w-3xl px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] pt-2">
          {showHint && (
            <button
              className="mb-2 w-full animate-pop rounded-xl border border-ai-100 bg-ai-50 px-3 py-2 text-left"
              onClick={() => setInput(hint)}
            >
              <p className="text-[10px] font-black text-ai-600">추천 답변 (눌러서 입력)</p>
              <p className="text-[13px] font-bold text-ink/80">{hint}</p>
            </button>
          )}
          <div className="flex items-end gap-2">
            <button
              className={`flex h-11 w-11 flex-none items-center justify-center rounded-2xl border text-lg ${
                mode === "mic" ? "border-coral-500 bg-coral-50" : "border-black/10 bg-white"
              }`}
              onClick={() => setMode((m) => (m === "mic" ? "type" : "mic"))}
              title={mode === "mic" ? "타이핑으로 전환" : "마이크로 전환"}
            >
              {mode === "mic" ? "🎤" : "⌨️"}
            </button>
            {mode === "type" ? (
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="영어로 말해 보세요"
                className="min-h-[44px] max-h-28 flex-1 resize-none rounded-2xl border border-black/10 px-3 py-2.5 text-[14px] font-semibold outline-none focus:border-brand-500"
              />
            ) : (
              <button
                className={`flex-1 rounded-2xl py-3 text-sm font-black ${
                  rec.listening ? "bg-coral-500 text-white" : "bg-ink text-white"
                }`}
                onClick={() =>
                  rec.supported
                    ? rec.start((t) => {
                        setInput(t);
                        void send(t);
                      })
                    : setToast("이 브라우저는 음성 인식을 지원하지 않아요. 타이핑으로 전환해 주세요.")
                }
              >
                {rec.listening ? "듣는 중… 말이 끝나면 자동 전송" : "🎤 눌러서 말하기"}
              </button>
            )}
            <button className="btn-ghost h-11 flex-none px-2.5 text-[11px]" onClick={() => setShowHint((v) => !v)}>
              💬 힌트
            </button>
            <button
              className="btn-primary h-11 w-11 flex-none p-0 text-base"
              onClick={() => send(input)}
              disabled={!input.trim() || pending}
              aria-label="전송"
            >
              ↑
            </button>
          </div>
          {rec.error && <p className="mt-1.5 text-[11px] font-semibold text-sun-600">{rec.error}</p>}
          <div className="mt-1.5 flex items-center justify-between">
            <button
              className="text-[10.5px] font-bold text-ink/30 underline"
              onClick={() => {
                resetScenario(scenarioId);
                const opening: ChatTurn = { id: "ai-0", role: "ai", text: scenario.beats[0].ai, ko: scenario.beats[0].ko };
                setTurns([opening]);
                setMissions([]);
                saveTurns(scenarioId, [opening]);
                setToast("대화를 처음부터 다시 시작합니다");
              }}
            >
              처음부터 다시
            </button>
            <span className="text-[10.5px] font-bold text-ink/30">{userTurnCount}턴 · 미션 {missionDone}/{scenario.missions.length}</span>
          </div>
        </div>
      </div>
      <Toast message={justCleared ? `✅ 미션 달성: ${justCleared}` : toast} />
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ai-500/50" style={{ animationDelay: delay }} />;
}

function CorrectionCard({ c, rate }: { c: CorrectionResult; rate: number }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="ml-6 max-w-[88%] overflow-hidden rounded-2xl border border-ai-100 bg-white shadow-sm">
      <button className="flex w-full items-center justify-between bg-ai-50/60 px-3 py-2" onClick={() => setOpen((v) => !v)}>
        <span className="text-[10.5px] font-black tracking-wide text-ai-600">실시간 교정 카드</span>
        <span className="text-[10px] font-bold text-ai-600/60">{open ? "접기" : "보기"}</span>
      </button>
      {open && (
        <div className="space-y-2 px-3 py-2.5">
          <Row label="원문" tone="muted">
            {c.original}
          </Row>
          <Row label="교정문" tone="brand">
            {c.corrected}
            <span className="ml-1 inline-block align-middle">
              <SpeakButton text={c.corrected} rate={rate} label="듣기" />
            </span>
          </Row>
          <div>
            <p className="text-[10px] font-black tracking-wide text-ink/35">핵심 포인트</p>
            <ul className="mt-0.5 space-y-0.5">
              {c.points.map((p, i) => (
                <li key={i} className="text-[12px] font-semibold leading-relaxed text-ink/65">
                  · {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-ai-50 px-2.5 py-2">
            <p className="text-[10px] font-black tracking-wide text-ai-600">원어민 자연스러운 표현</p>
            <p className="text-[13px] font-extrabold text-ai-600">{c.natural}</p>
            <p className="mt-0.5 text-[11px] font-semibold leading-relaxed text-ink/45">{c.naturalNote}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, tone, children }: { label: string; tone: "muted" | "brand"; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className={`mt-0.5 w-11 flex-none text-[10px] font-black tracking-wide ${tone === "brand" ? "text-brand-700" : "text-ink/35"}`}>{label}</span>
      <span className={`flex-1 text-[12.5px] font-semibold leading-relaxed ${tone === "brand" ? "text-brand-700" : "text-ink/50 line-through decoration-ink/20"}`}>
        {children}
      </span>
    </div>
  );
}
