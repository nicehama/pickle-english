"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { THEMES, UNITS, type Unit } from "@/lib/data/units";
import { useEnglish, levelInfo } from "@/lib/store";
import { Progress } from "./ui";
import DrillMode from "./DrillMode";

export default function LearnTab({ onStartUnit }: { onStartUnit: (unitId: string) => void }) {
  const [view, setView] = useState<"map" | "drill">("map");
  const unitsProgress = useEnglish((s) => s.units);
  const xp = useEnglish((s) => s.xp);
  const streak = useEnglish((s) => s.streakCount);
  const answered = useEnglish((s) => s.answered);
  const lvl = levelInfo(xp);

  const nextUnit = useMemo(() => {
    for (const theme of THEMES) {
      const list = UNITS.filter((u) => u.theme === theme.id);
      for (const u of list) {
        const p = unitsProgress[u.id];
        if (!p?.done) return u;
      }
    }
    return UNITS[0];
  }, [unitsProgress]);

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="relative bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 px-5 py-5 text-white">
          <div className="pointer-events-none absolute -right-5 -top-7" aria-hidden>
            <Image src="/brand/hama-head.png" alt="" width={128} height={128} className="h-[128px] w-[128px] opacity-20" />
          </div>
          <p className="text-[11px] font-black tracking-wide text-white/70">ENGLISH HAMA · 영어하마</p>
          <h1 className="mt-1 text-[22px] font-black leading-tight">
            오늘 5분, 입이 트이는 영어
          </h1>
          <p className="mt-1 text-[12.5px] font-semibold leading-relaxed text-white/80">
            말해보카식 빈칸 퀴즈 · 듀오링고식 스트릭 · 스픽식 말하기 훈련을 한 화면에.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-white/70">
                <span>레벨 {lvl.level}</span>
                <span>
                  {lvl.into}/{lvl.need} XP
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-white transition-all" style={{ width: `${Math.max(3, lvl.pct)}%` }} />
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-1.5 text-center">
              <p className="text-base font-black leading-none">🔥 {streak}</p>
              <p className="text-[9px] font-bold text-white/70">연속일</p>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-1.5 text-center">
              <p className="text-base font-black leading-none">⚡ {xp}</p>
              <p className="text-[9px] font-bold text-white/70">XP</p>
            </div>
          </div>
          <button
            className="btn-key mt-4 w-full border-brand-700 bg-white py-3 text-sm text-brand-700"
            onClick={() => onStartUnit(nextUnit.id)}
          >
            {answered === 0 ? "첫 유닛 시작하기" : `이어서 학습 · ${nextUnit.title}`}
          </button>
        </div>
      </div>

      <div className="flex rounded-2xl bg-black/[0.05] p-1">
        {[
          { id: "map" as const, label: "유닛 맵", icon: "🗺️" },
          { id: "drill" as const, label: "패턴 드릴 (스픽)", icon: "🗣️" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setView(t.id)}
            className={`flex-1 rounded-xl py-2 text-[12.5px] font-black transition-all ${
              view === t.id ? "bg-white text-ink shadow-sm" : "text-ink/45"
            }`}
          >
            <span className="mr-1">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {view === "drill" ? (
        <DrillMode />
      ) : (
        <div className="space-y-5">
          {THEMES.map((theme) => {
            const list = UNITS.filter((u) => u.theme === theme.id);
            return (
              <section key={theme.id}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <span className="text-lg">{theme.icon}</span>
                  <h2 className="text-[15px] font-black">{theme.label}</h2>
                  <span className="text-[11px] font-bold text-ink/35">{theme.en}</span>
                </div>
                <div className="relative space-y-2.5">
                  <div className="absolute bottom-6 left-[26px] top-6 w-0.5 border-l-2 border-dashed border-black/10" aria-hidden />
                  {list.map((unit, i) => {
                    const globalIndex = UNITS.findIndex((u) => u.id === unit.id);
                    const p = unitsProgress[unit.id];
                    const prev = i === 0 ? null : list[i - 1];
                    const prevDone = !prev || !!unitsProgress[prev.id]?.done;
                    const locked = !prevDone;
                    const pct = p ? Math.round((p.correct / unit.questions.length) * 100) : 0;
                    return (
                      <div key={unit.id} className="relative flex items-center gap-3">
                        <div
                          className={`z-10 flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full border-[3px] text-xl ${
                            p?.done
                              ? "border-brand-500 bg-brand-500 text-white"
                              : locked
                              ? "border-black/10 bg-white text-ink/25"
                              : "border-brand-300 bg-white text-ink"
                          }`}
                        >
                          {p?.done ? "✓" : locked ? "🔒" : unit.icon}
                        </div>
                        <button
                          disabled={locked}
                          onClick={() => onStartUnit(unit.id)}
                          className={`card flex flex-1 items-center gap-2 px-3.5 py-3 text-left transition-transform ${
                            locked ? "opacity-55" : "hover:-translate-y-0.5"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-black">{unit.title}</p>
                            <p className="truncate text-[11px] font-semibold text-ink/40">
                              {locked ? "이전 유닛을 마치면 열려요" : unit.subtitle} · {unit.questions.length}문항
                            </p>
                            <Progress value={pct} className="mt-1.5 h-1.5" />
                          </div>
                          <div className="flex-none text-right">
                            <p className={`text-[11px] font-black ${p?.done ? "text-brand-600" : "text-ink/30"}`}>
                              {p ? `${p.correct}/${unit.questions.length}` : `0/${unit.questions.length}`}
                            </p>
                            <p className="text-[9.5px] font-bold text-ink/25">STEP {globalIndex + 1}</p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <p className="px-1 pb-2 text-center text-[10.5px] font-semibold leading-relaxed text-ink/30">
            PC에서는 숫자 1~4로 보기를 고르고 Enter로 확인할 수 있어요.
            <br />
            모바일에서는 확인·다음 버튼이 엄지가 닿는 하단에 고정됩니다.
          </p>
        </div>
      )}
    </div>
  );
}
