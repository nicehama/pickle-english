/**
 * SM-2 변형 간격 반복(SRS).
 * 4단계 평가(오답·어려움·정답·쉬움)로 다음 복습 시점과 난이도 계수를 조정합니다.
 */

export type Grade = "again" | "hard" | "good" | "easy";

export interface SrsCard {
  reps: number;
  ease: number;
  /** 일 단위 간격 */
  interval: number;
  /** 다음 복습 시각 (ms) */
  due: number;
  lapses: number;
  lastGrade?: Grade;
  learnedAt: number;
  lastReview?: number;
}

const DAY = 86400000;
const MIN_GAP = 10 * 60000; // 오답은 10분 뒤 다시

export function newCard(now = Date.now()): SrsCard {
  return { reps: 0, ease: 2.3, interval: 0, due: now, lapses: 0, learnedAt: now };
}

export function reviewCard(card: SrsCard | undefined, grade: Grade, now = Date.now()): SrsCard {
  const c: SrsCard = card ? { ...card } : newCard(now);
  c.lastGrade = grade;
  c.lastReview = now;
  switch (grade) {
    case "again":
      c.lapses += 1;
      c.reps = 0;
      c.interval = 0;
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.due = now + MIN_GAP;
      break;
    case "hard":
      c.reps += 1;
      c.ease = Math.max(1.3, c.ease - 0.15);
      c.interval = Math.max(1, Math.round((c.interval || 1) * 1.2));
      c.due = now + c.interval * DAY;
      break;
    case "good":
      c.reps += 1;
      c.interval = c.reps <= 1 ? 1 : c.reps === 2 ? 3 : Math.max(1, Math.round(c.interval * c.ease));
      c.due = now + c.interval * DAY;
      break;
    case "easy":
      c.reps += 1;
      c.ease = Math.min(2.8, c.ease + 0.15);
      c.interval = Math.max(2, Math.round((c.interval || 1) * c.ease * 1.3));
      c.due = now + c.interval * DAY;
      break;
  }
  return c;
}

export function isDue(card: SrsCard | undefined, now = Date.now()): boolean {
  if (!card) return false;
  return card.due <= now;
}

export const GRADE_META: Record<Grade, { label: string; en: string; icon: string; cls: string }> = {
  again: { label: "오답", en: "Again", icon: "🔁", cls: "bg-coral-50 text-coral-600 border-coral-500/30" },
  hard: { label: "어려움", en: "Hard", icon: "😣", cls: "bg-sun-50 text-sun-600 border-sun-500/30" },
  good: { label: "정답", en: "Good", icon: "👍", cls: "bg-brand-50 text-brand-700 border-brand-500/30" },
  easy: { label: "쉬움", en: "Easy", icon: "⚡", cls: "bg-ai-50 text-ai-600 border-ai-500/30" },
};
