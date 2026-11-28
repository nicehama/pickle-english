"use client";

import { useMemo, useState } from "react";
import { DRILL_MAP, PATTERN_DRILLS, type PatternDrill } from "@/lib/data/patterns";
import { diffSpoken } from "@/lib/text";
import { useEnglish } from "@/lib/store";
import { useRecognition } from "@/lib/speech";
import { sfxComplete, sfxCorrect, sfxWrong } from "@/lib/sfx";
import { Progress, SpeakButton, SpeedToggle } from "./ui";

export default function DrillMode() {
  const drills = useEnglish((s) => s.drills);
  const [active, setActive] = useState<string | null>(null);

  if (active) {
    return <DrillRunner drillId={active} onExit={() => setActive(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-br from-brand-500 to-brand-700 px-5 py-5 text-white">
          <p className="text-[11px] font-black tracking-wide text-white/70">SPEAK-STYLE · PATTERN DRILL</p>
          <h2 className="mt-1 text-xl font-black">패턴 하나를 입에 붙이는 고속 말하기 훈련</h2>
          <p className="mt-1 text-[12.5px] font-semibold leading-relaxed text-white/80">
            핵심 표현 1개를 4가지 상황으로 연속 발화합니다. 말한 단어는 초록, 놓친 단어는 주황으로 표시돼요.
          </p>
        </div>
        <div className="grid gap-2 p-3 sm:grid-cols-3">
          {[
            { icon: "🗣️", t: "4문장 연속 발화", d: "같은 패턴을 상황만 바꿔" },
            { icon: "🟩", t: "단어 단위 채점", d: "일치·누락을 색으로" },
            { icon: "🎤", t: "STT · 타이핑", d: "마이크 없어도 연습" },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl bg-black/[0.03] px-3 py-2.5">
              <p className="text-sm font-black">
                <span className="mr-1">{x.icon}</span>
                {x.t}
              </p>
              <p className="text-[11px] font-semibold text-ink/40">{x.d}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {PATTERN_DRILLS.map((d) => {
          const done = drills[d.id]?.cleared.length ?? 0;
          return (
            <button
              key={d.id}
              onClick={() => setActive(d.id)}
              className="card p-4 text-left transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-xl">{d.icon}</span>
                  <div>
                    <p className="text-[11px] font-bold text-ink/40">{d.level}</p>
                    <p className="text-[15px] font-black leading-tight">{d.pattern}</p>
                  </div>
                </div>
                <span className={`chip ${done >= d.items.length ? "bg-brand-50 text-brand-700" : "bg-black/[0.05] text-ink/50"}`}>
                  {done >= d.items.length ? "클리어 ✅" : `${done}/${d.items.length}`}
                </span>
              </div>
              <p className="mt-2 text-[12px] font-semibold leading-relaxed text-ink/50">{d.meaning}</p>
              <Progress value={(done / d.items.length) * 100} className="mt-3" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DrillRunner({ drillId, onExit }: { drillId: string; onExit: () => void }) {
  const drill = DRILL_MAP[drillId] as PatternDrill;
  const [idx, setIdx] = useState(0);
  const [rate, setRate] = useState(1);
  const [said, setSaid] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const rec = useRecognition();
  const countSpoken = useEnglish((s) => s.countSpoken);
  const clearDrillItem = useEnglish((s) => s.clearDrillItem);
  const spoken = useEnglish((s) => s.spoken);
  const drillsMap = useEnglish((s) => s.drills);
  const cleared = drillsMap[drillId]?.cleared ?? [];

  const item = drill.items[idx];
  const diff = useMemo(() => (said ? diffSpoken(item.en, said) : null), [said, item.en]);

  const attempt = (text: string) => {
    if (!text.trim()) return;
    setSaid(text);
    const d = diffSpoken(item.en, text);
    setScore(d.score);
    countSpoken(item.en, d.score);
    if (d.score >= 60) {
      clearDrillItem(drillId, item.id, d.score);
      sfxCorrect();
    } else {
      sfxWrong();
    }
  };

  const next = () => {
    if (idx + 1 >= drill.items.length) {
      setDone(true);
      sfxComplete();
      return;
    }
    setIdx((i) => i + 1);
    setSaid("");
    setTyped("");
    setScore(null);
  };

  if (done) {
    return (
      <div className="fixed inset-0 z-40 !mt-0 flex flex-col items-center justify-center bg-paper px-6 text-center">
        <div className="animate-pop text-6xl">🏅</div>
        <h2 className="mt-4 text-2xl font-black">패턴 클리어!</h2>
        <p className="mt-1 text-sm font-semibold text-ink/50">
          {drill.pattern} · {drill.items.length}문장 연속 발화 완료
        </p>
        <div className="card mt-6 w-full max-w-sm space-y-2 p-4 text-left">
          {drill.items.map((it, i) => (
            <div key={it.id} className="flex items-center gap-2 text-[12.5px] font-bold">
              <span className={cleared.includes(it.id) ? "text-ok-600" : "text-ink/25"}>{cleared.includes(it.id) ? "✅" : "○"}</span>
              <span className="flex-1">{it.en}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex w-full max-w-sm gap-2">
          <button
            className="btn-ghost flex-1 py-3"
            onClick={() => {
              setIdx(0);
              setSaid("");
              setScore(null);
              setDone(false);
            }}
          >
            다시 하기
          </button>
          <button className="btn-primary flex-1 py-3" onClick={onExit}>
            다른 패턴
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 !mt-0 flex flex-col bg-paper">
      <header className="border-b border-black/5 bg-paper/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button onClick={onExit} aria-label="닫기" className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.06] text-ink/50">
            ✕
          </button>
          <Progress value={((idx + 1) / drill.items.length) * 100} />
          <span className="whitespace-nowrap rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] font-black text-ink/50">{idx + 1}/{drill.items.length}</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-48 pt-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between bg-gradient-to-r from-brand-50 to-white px-4 py-3">
              <div>
                <p className="text-[10px] font-black tracking-wide text-brand-700">핵심 패턴</p>
                <p className="text-lg font-black">{drill.pattern}</p>
                <p className="text-[11px] font-bold text-ink/40">{drill.patternKo}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <SpeedToggle rate={rate} onChange={setRate} compact />
                <span className="chip bg-white text-ink/50">
                  {idx + 1}/{drill.items.length} 변형
                </span>
              </div>
            </div>
            <div className="px-4 py-4">
              <p className="text-[11px] font-black tracking-wide text-ink/35">이렇게 말해 보세요</p>
              <p className="mt-1 text-[22px] font-black leading-snug">{item.ko}</p>
              <div className="mt-3 flex items-center gap-2">
                <SpeakButton text={item.en} rate={rate} label="정답 듣기" prefetch />
                {!said && <span className="text-[11px] font-bold text-ink/25">먼저 말하고, 정답을 확인하세요</span>}
              </div>
            </div>
          </div>

          {diff && (
            <div className="card animate-pop p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-black tracking-wide text-ink/40">내 발화 vs 정답</p>
                <span className={`chip ${(score ?? 0) >= 90 ? "bg-ok-50 text-ok-700" : (score ?? 0) >= 60 ? "bg-sun-50 text-sun-600" : "bg-coral-50 text-coral-600"}`}>
                  일치 {diff.score}%
                </span>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-ink/35">“{said}”</p>
              <p className="mt-3 flex flex-wrap gap-1">
                {diff.target.map((wd, i) => (
                  <span
                    key={i}
                    className={`rounded-lg px-2 py-1 text-[14px] font-extrabold ${wd.matched ? "bg-ok-100 text-ok-700" : "bg-sun-100 text-sun-600"}`}
                  >
                    {wd.word}
                  </span>
                ))}
              </p>
              {diff.extra.length > 0 && (
                <p className="mt-2 text-[11px] font-semibold text-ink/40">
                  덧붙여 인식된 단어: <span className="text-ink/60">{diff.extra.join(" ")}</span>
                </p>
              )}
              <p className="mt-2 rounded-xl bg-ai-50 px-3 py-2 text-[12px] font-semibold leading-relaxed text-ai-600">
                💡 {item.point}
              </p>
            </div>
          )}

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-black tracking-wide text-ink/40">입으로 말하기</p>
              <span className="chip bg-brand-50 text-brand-700">🗣️ 오늘 말한 문장 {spoken.count}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {rec.supported && !typing ? (
                <button
                  className={`btn-key flex-1 py-3 text-sm ${rec.listening ? "border-coral-600 bg-coral-500 text-white" : "border-brand-700 bg-brand-500 text-white"}`}
                  onClick={() => rec.start(attempt)}
                >
                  🎤 {rec.listening ? "듣는 중…" : said ? "다시 말하기" : "말하기"}
                </button>
              ) : (
                <div className="flex w-full gap-2">
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && attempt(typed)}
                    placeholder="영어 문장을 입력하세요"
                    className="min-h-[48px] flex-1 rounded-xl border border-black/10 px-3 text-sm font-semibold outline-none focus:border-brand-500"
                  />
                  <button className="btn-primary px-4 text-sm" onClick={() => attempt(typed)}>
                    확인
                  </button>
                </div>
              )}
              <button className="btn-ghost px-3 py-3 text-xs" onClick={() => setTyping((v) => !v)}>
                {typing ? "🎤 마이크" : "⌨️ 타이핑"}
              </button>
            </div>
            {rec.error && <p className="mt-2 text-[11px] font-semibold text-sun-600">{rec.error}</p>}
            <p className="mt-2 text-[11px] font-semibold leading-relaxed text-ink/35">
              마이크가 없거나 인식이 안 되면 타이핑으로 같은 채점을 받을 수 있어요.
            </p>
          </div>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-3 backdrop-blur thumb-zone">
        <div className="mx-auto flex max-w-2xl gap-2">
          <button
            className="btn-ghost flex-1 py-3.5 text-sm"
            onClick={() => {
              setSaid("");
              setTyped("");
              setScore(null);
            }}
          >
            다시 시도
          </button>
          <button className="btn-primary flex-[1.4] py-3.5 text-base" onClick={next} disabled={score === null}>
            다음 변형 →
          </button>
        </div>
      </div>
    </div>
  );
}
