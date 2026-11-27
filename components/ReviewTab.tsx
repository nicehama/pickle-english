"use client";

import { useMemo } from "react";
import { QUESTION_MAP, UNIT_MAP } from "@/lib/data/units";
import { useEnglish, dueCards, totalMastered } from "@/lib/store";
import { Progress } from "./ui";

export default function ReviewTab({ onStartReview }: { onStartReview: (ids: string[]) => void }) {
  const cards = useEnglish((s) => s.cards);
  const queue = useEnglish((s) => s.queue);
  const removeFromQueue = useEnglish((s) => s.removeFromQueue);
  const answered = useEnglish((s) => s.answered);
  const correct = useEnglish((s) => s.correct);

  const due = useMemo(() => {
    const fromCards = dueCards(cards);
    return Array.from(new Set([...queue, ...fromCards])).filter((id) => QUESTION_MAP[id]);
  }, [cards, queue]);

  const upcoming = useMemo(
    () =>
      Object.entries(cards)
        .filter(([id, c]) => !due.includes(id) && QUESTION_MAP[id])
        .sort((a, b) => a[1].due - b[1].due)
        .slice(0, 6),
    [cards, due]
  );

  const mastered = totalMastered(cards);
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-br from-sun-300 to-sun-500 px-5 py-5 text-ink">
          <p className="text-[11px] font-black tracking-wide text-ink/50">SPACED REPETITION · SM-2</p>
          <h2 className="mt-1 text-[22px] font-black">잊을 때쯤 다시 만나요</h2>
          <p className="mt-1 text-[12.5px] font-semibold leading-relaxed text-ink/60">
            오답은 10분 뒤, 맞힌 문장은 1일 → 3일 → 7일 간격으로 돌아옵니다. 평가 버튼으로 간격을 직접 조절하세요.
          </p>
          <div className="mt-4 flex items-center gap-2">
            {due.length ? (
              <button className="btn-key flex-1 border-sun-600 bg-white py-3 text-sm text-sun-600" onClick={() => onStartReview(due)}>
                오늘 복습 시작 · {due.length}개
              </button>
            ) : (
              <div className="flex-1 rounded-2xl bg-white/70 py-3 text-center text-sm font-black text-sun-600">오늘 복습 완료 🎉</div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-black/5">
          {[
            { v: `${due.length}`, l: "오늘 복습" },
            { v: `${mastered}`, l: "완전히 익힘" },
            { v: `${accuracy}%`, l: "누적 정답률" },
          ].map((x) => (
            <div key={x.l} className="px-2 py-3 text-center">
              <p className="text-lg font-black">{x.v}</p>
              <p className="text-[10.5px] font-bold text-ink/40">{x.l}</p>
            </div>
          ))}
        </div>
      </div>

      <section>
        <h3 className="mb-2 px-1 text-[13px] font-black">복습 대기열</h3>
        {due.length === 0 ? (
          <div className="card px-4 py-8 text-center">
            <p className="text-3xl">🌤️</p>
            <p className="mt-2 text-sm font-black">대기열이 비었어요</p>
            <p className="mt-1 text-[12px] font-semibold text-ink/40">학습 탭에서 유닛을 풀면 오답이 자동으로 등록됩니다.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {due.map((id) => {
              const q = QUESTION_MAP[id] ?? null;
              if (!q) return null;
              const unit = Object.values(UNIT_MAP).find((u) => u.questions.some((x) => x.id === id));
              const card = cards[id];
              return (
                <div key={id} className="card flex items-center gap-3 px-3.5 py-3">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-coral-50 text-sm">🔁</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-black">{q.sentence}</p>
                    <p className="text-[10.5px] font-semibold text-ink/40">
                      {unit?.title} · {card ? (card.lapses ? "오답 " + card.lapses + "회" : "복습 예정") : "오답 대기"}
                    </p>
                  </div>
                  <button className="flex-none rounded-xl px-2 py-1 text-[10.5px] font-bold text-ink/30 hover:bg-black/[0.04]" onClick={() => removeFromQueue(id)}>
                    제거
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h3 className="mb-2 px-1 text-[13px] font-black">다음 복습 예정</h3>
          <div className="card divide-y divide-black/5">
            {upcoming.map(([id, c]) => {
              const q = QUESTION_MAP[id];
              const days = Math.max(0, Math.round((c.due - Date.now()) / 86400000));
              return (
                <div key={id} className="flex items-center gap-2 px-3.5 py-2.5">
                  <span className="text-[11px] font-black text-brand-600">D+{days}</span>
                  <p className="flex-1 truncate text-[12px] font-semibold text-ink/60">{q.sentence}</p>
                  <span className="text-[10px] font-bold text-ink/25">간격 {c.interval}일</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="card space-y-2 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[12.5px] font-black">오늘의 학습량</p>
          <span className="chip bg-brand-50 text-brand-700">{answered}/20</span>
        </div>
        <Progress value={(answered / 20) * 100} />
        <p className="text-[11px] font-semibold leading-relaxed text-ink/40">
          하루 20문항이면 입에 붙는 페이스예요. 오늘 {Math.max(0, 20 - answered)}문항 남았습니다.
        </p>
      </div>
    </div>
  );
}
