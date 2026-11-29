"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { bindAudioUnlock } from "@/lib/speech";
import { UNITS } from "@/lib/data/units";
import { useEnglish, levelInfo, dueCards } from "@/lib/store";
import LearnTab from "./LearnTab";
import ChatTab from "./ChatTab";
import ReviewTab from "./ReviewTab";
import WordsTab from "./WordsTab";
import ProfileTab from "./ProfileTab";
import Quiz from "./Quiz";

type Tab = "learn" | "chat" | "review" | "words" | "profile";

/** 브랜드 마크 — 쾌적하마 얼굴 로고(공식 CI) */
function HamaMark({ size, className = "" }: { size: number; className?: string }) {
  return (
    <Image
      src="/brand/hama-face.png"
      alt=""
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
      priority={size >= 40}
    />
  );
}

const TABS: { id: Tab; label: string; icon: string; en: string }[] = [
  { id: "learn", label: "학습", icon: "🗺️", en: "Learn" },
  { id: "chat", label: "AI 회화", icon: "💬", en: "AI Talk" },
  { id: "review", label: "복습", icon: "🔁", en: "Review" },
  { id: "words", label: "단어장", icon: "📖", en: "Words" },
  { id: "profile", label: "프로필", icon: "🦛", en: "Me" },
];

interface QuizState {
  ids: string[];
  mode: "unit" | "review";
  title: string;
}

export default function AppShell() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("learn");
  const [quiz, setQuiz] = useState<QuizState | null>(null);

  const xp = useEnglish((s) => s.xp);
  const streak = useEnglish((s) => s.streakCount);
  const queue = useEnglish((s) => s.queue);
  const cards = useEnglish((s) => s.cards);

  useEffect(() => bindAudioUnlock(), []);

  useEffect(() => {
    let alive = true;
    Promise.resolve(useEnglish.persist.rehydrate()).finally(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const dueCount = useMemo(() => {
    const due = new Set([...queue, ...dueCards(cards)]);
    return due.size;
  }, [queue, cards]);

  const lvl = levelInfo(xp);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <div className="animate-floaty">
          <HamaMark size={64} />
        </div>
        <p className="text-sm font-black text-ink/40">영어하마 불러오는 중…</p>
      </div>
    );
  }

  const startUnit = (unitId: string) => {
    const unit = UNITS.find((u) => u.id === unitId);
    if (!unit) return;
    setQuiz({ ids: unit.questions.map((q) => q.id), mode: "unit", title: unit.title });
  };

  const startReview = (ids: string[]) => {
    if (!ids.length) return;
    setQuiz({ ids, mode: "review", title: "오늘의 복습" });
  };

  return (
    <div className="min-h-screen">
      {/* PC 좌측 내비 */}
      <aside className="fixed left-0 top-0 z-20 hidden h-screen w-64 flex-col border-r border-black/5 bg-white/70 px-4 py-6 backdrop-blur md:flex">
        <div className="flex items-center gap-2 px-2">
          <HamaMark size={40} />
          <div>
            <p className="text-[15px] font-black leading-none">영어하마</p>
            <p className="text-[10px] font-bold tracking-[0.08em] text-ink/35">ENGLISH HAMA</p>
          </div>
        </div>

        <nav className="mt-8 space-y-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                tab === t.id ? "bg-brand-50 text-brand-700" : "text-ink/50 hover:bg-black/[0.03]"
              }`}
            >
              {t.id === "profile" ? (
                <HamaMark size={20} className={tab === t.id ? "" : "opacity-60"} />
              ) : (
                <span className="text-lg">{t.icon}</span>
              )}
              <span className="flex-1 text-[13px] font-black">{t.label}</span>
              {t.id === "review" && dueCount > 0 && <span className="chip bg-coral-500 text-white">{dueCount}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-black/[0.03] px-3 py-3">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-ink/45">
              <span>레벨 {lvl.level}</span>
              <span>{lvl.into}/{lvl.need} XP</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(3, lvl.pct)}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-black">
              <span>🔥 {streak}일</span>
              <span className="text-ink/40">⚡ {xp} XP</span>
            </div>
          </div>
          <p className="px-1 text-[10px] font-semibold leading-relaxed text-ink/30">
            1차 프로토타입 · PC/모바일 반응형
            <br />
            진도는 브라우저에 자동 저장됩니다.
          </p>
        </div>
      </aside>

      {/* 모바일 상단 바 */}
      <header className="sticky top-0 z-20 border-b border-black/5 bg-paper/85 backdrop-blur md:hidden">
        <div className="flex items-center gap-2 px-4 py-2.5">
          <HamaMark size={30} />
          <p className="flex-1 text-[14px] font-black">영어하마</p>
          <span className="chip bg-coral-50 text-coral-600">🔥 {streak}</span>
          <span className="chip bg-sun-50 text-sun-600">⚡ {xp}</span>
        </div>
      </header>

      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-3xl px-4 pb-safe pt-3 md:pb-12 md:pt-8">
          <div className="mb-3 hidden items-end justify-between md:flex">
            <div>
              <h2 className="text-[22px] font-black leading-tight">{TABS.find((t) => t.id === tab)?.label}</h2>
              <p className="text-[11px] font-bold text-ink/35">{TABS.find((t) => t.id === tab)?.en}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="chip bg-white text-ink/50">🔥 {streak}일 연속</span>
              <span className="chip bg-white text-ink/50">⚡ {xp} XP</span>
            </div>
          </div>

          {tab === "learn" && <LearnTab onStartUnit={startUnit} />}
          {tab === "chat" && <ChatTab />}
          {tab === "review" && <ReviewTab onStartReview={startReview} />}
          {tab === "words" && <WordsTab />}
          {tab === "profile" && <ProfileTab />}
        </main>
      </div>

      {/* 모바일 하단 탭바 */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 backdrop-blur md:hidden">
        <div className="bottom-safe flex items-stretch px-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} className={`tabbtn ${active ? "tabbtn-active" : ""}`} aria-current={active ? "page" : undefined}>
                <span className="relative text-[19px] leading-none">
                  {t.id === "profile" ? (
                    <HamaMark size={20} className={active ? "" : "opacity-60"} />
                  ) : (
                    t.icon
                  )}
                  {t.id === "review" && dueCount > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-coral-500 px-1 text-[9px] font-black text-white">
                      {dueCount}
                    </span>
                  )}
                </span>
                <span>{t.label}</span>
                {active && <span className="mt-0.5 h-1 w-6 rounded-full bg-brand-500" />}
              </button>
            );
          })}
        </div>
      </nav>

      {quiz && (
        <Quiz
          ids={quiz.ids}
          mode={quiz.mode}
          title={quiz.title}
          onExit={() => setQuiz(null)}
          onGoReview={() => {
            setQuiz(null);
            setTab("review");
          }}
        />
      )}
    </div>
  );
}
