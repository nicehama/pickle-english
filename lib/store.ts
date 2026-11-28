"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ALL_QUESTIONS, QUESTION_MAP, UNITS } from "./data/units";
import { newCard, reviewCard, type Grade, type SrsCard } from "./srs";
import { daysBetween, todayKey } from "./text";
import type { CorrectionResult } from "./feedback";

export interface UnitProgress {
  answered: number;
  correct: number;
  bestCombo: number;
  done: boolean;
}

export interface ChatTurn {
  id: string;
  role: "ai" | "user";
  text: string;
  ko?: string;
  correction?: CorrectionResult;
}

export interface ScenarioSession {
  turns: ChatTurn[];
  missions: string[];
  startedAt: number;
  completedAt?: number;
}

export interface Settings {
  rate: number;
  subtitles: boolean;
  autoPlay: boolean;
  /** 정답·콤보 효과음 (undefined는 켜짐으로 봅니다) */
  sfx?: boolean;
}

interface EnglishState {
  xp: number;
  hearts: number;
  combo: number;
  bestCombo: number;
  streakCount: number;
  lastStudyDate: string | null;
  studyDates: string[];
  answered: number;
  correct: number;
  units: Record<string, UnitProgress>;
  cards: Record<string, SrsCard>;
  queue: string[];
  savedWords: Record<string, boolean>;
  spoken: { date: string; count: number; log: { text: string; score: number }[] };
  drills: Record<string, { cleared: string[]; best: number }>;
  scenarios: Record<string, ScenarioSession>;
  settings: Settings;

  recordAnswer: (qid: string, isCorrect: boolean) => void;
  gradeCard: (qid: string, grade: Grade) => void;
  addToQueue: (qid: string) => void;
  removeFromQueue: (qid: string) => void;
  toggleWord: (word: string) => void;
  countSpoken: (text: string, score: number) => void;
  clearDrillItem: (drillId: string, itemId: string, score: number) => void;
  setMission: (scenarioId: string, missionId: string) => void;
  saveTurns: (scenarioId: string, turns: ChatTurn[]) => void;
  completeScenario: (scenarioId: string) => void;
  resetScenario: (scenarioId: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
}

const initialSpoken = { date: todayKey(), count: 0, log: [] as { text: string; score: number }[] };

const initialState = {
  xp: 0,
  hearts: 5,
  combo: 0,
  bestCombo: 0,
  streakCount: 0,
  lastStudyDate: null as string | null,
  studyDates: [] as string[],
  answered: 0,
  correct: 0,
  units: {} as Record<string, UnitProgress>,
  cards: {} as Record<string, SrsCard>,
  queue: [] as string[],
  savedWords: {} as Record<string, boolean>,
  spoken: initialSpoken,
  drills: {} as Record<string, { cleared: string[]; best: number }>,
  scenarios: {} as Record<string, ScenarioSession>,
  settings: { rate: 1, subtitles: true, autoPlay: true, sfx: true } as Settings,
};

function touchedStreak(state: { lastStudyDate: string | null; streakCount: number; studyDates: string[] }) {
  const today = todayKey();
  if (state.lastStudyDate === today) {
    return { lastStudyDate: today, streakCount: Math.max(1, state.streakCount), studyDates: state.studyDates.includes(today) ? state.studyDates : [...state.studyDates, today].slice(-60) };
  }
  const gap = state.lastStudyDate ? daysBetween(state.lastStudyDate, today) : 99;
  const nextCount = gap === 1 ? state.streakCount + 1 : 1;
  return {
    lastStudyDate: today,
    streakCount: nextCount,
    studyDates: [...new Set([...state.studyDates, today])].slice(-60),
  };
}

export const useEnglish = create<EnglishState>()(
  persist(
    (set, get) => ({
      ...initialState,

      recordAnswer: (qid, isCorrect) => {
        const q = QUESTION_MAP[qid];
        const now = Date.now();
        set((state) => {
          const unitId = findUnitId(qid);
          const units = { ...state.units };
          if (unitId) {
            const prev = units[unitId] ?? { answered: 0, correct: 0, bestCombo: 0, done: false };
            const answered = prev.answered + 1;
            const correct = prev.correct + (isCorrect ? 1 : 0);
            const combo = isCorrect ? state.combo + 1 : 0;
            units[unitId] = {
              answered,
              correct,
              bestCombo: Math.max(prev.bestCombo, combo),
              done: correct >= (unitQuestionCount(unitId) ?? 99),
            };
          }
          const nextCombo = isCorrect ? state.combo + 1 : 0;
          const card = reviewCard(state.cards[qid], isCorrect ? "good" : "again", now);
          const queue = isCorrect ? state.queue : Array.from(new Set([...state.queue, qid]));
          return {
            ...state,
            ...touchedStreak(state),
            xp: state.xp + (isCorrect ? 10 : 2),
            combo: nextCombo,
            bestCombo: Math.max(state.bestCombo, nextCombo),
            hearts: isCorrect ? Math.min(5, state.hearts + (nextCombo % 3 === 0 ? 1 : 0)) : Math.max(0, state.hearts - 1),
            answered: state.answered + 1,
            correct: state.correct + (isCorrect ? 1 : 0),
            units,
            cards: { ...state.cards, [qid]: card },
            queue,
          };
        });
      },

      gradeCard: (qid, grade) =>
        set((state) => ({
          ...state,
          ...touchedStreak(state),
          xp: state.xp + (grade === "again" ? 3 : grade === "hard" ? 8 : 12),
          cards: { ...state.cards, [qid]: reviewCard(state.cards[qid] ?? get().cards[qid], grade) },
          queue: state.queue.filter((id) => id !== qid),
          answered: state.answered + 1,
        })),

      addToQueue: (qid) => set((state) => ({ ...state, queue: Array.from(new Set([...state.queue, qid])) })),

      removeFromQueue: (qid) => set((state) => ({ ...state, queue: state.queue.filter((id) => id !== qid) })),

      toggleWord: (word) =>
        set((state) => ({ ...state, savedWords: { ...state.savedWords, [word]: !state.savedWords[word] } })),

      countSpoken: (text, score) => {
        const today = todayKey();
        set((state) => {
          const base = state.spoken.date === today ? state.spoken : { date: today, count: 0, log: [] };
          return {
            ...state,
            ...touchedStreak(state),
            spoken: { date: today, count: base.count + 1, log: [{ text, score }, ...base.log].slice(0, 20) },
            xp: state.xp + 4,
          };
        });
      },

      clearDrillItem: (drillId, itemId, score) =>
        set((state) => {
          const prev = state.drills[drillId] ?? { cleared: [], best: 0 };
          return {
            ...state,
            xp: state.xp + (score >= 90 ? 8 : 5),
            drills: {
              ...state.drills,
              [drillId]: { cleared: Array.from(new Set([...prev.cleared, itemId])), best: Math.max(prev.best, score) },
            },
          };
        }),

      setMission: (scenarioId, missionId) =>
        set((state) => {
          const prev = state.scenarios[scenarioId] ?? { turns: [], missions: [], startedAt: Date.now() };
          if (prev.missions.includes(missionId)) return state;
          return {
            ...state,
            ...touchedStreak(state),
            xp: state.xp + 15,
            scenarios: {
              ...state.scenarios,
              [scenarioId]: { ...prev, missions: [...prev.missions, missionId] },
            },
          };
        }),

      saveTurns: (scenarioId, turns) =>
        set((state) => {
          const prev = state.scenarios[scenarioId] ?? { turns: [], missions: [], startedAt: Date.now() };
          return { ...state, scenarios: { ...state.scenarios, [scenarioId]: { ...prev, turns } } };
        }),

      completeScenario: (scenarioId) =>
        set((state) => {
          const prev = state.scenarios[scenarioId] ?? { turns: [], missions: [], startedAt: Date.now() };
          if (prev.completedAt) return state;
          return {
            ...state,
            xp: state.xp + 25,
            scenarios: { ...state.scenarios, [scenarioId]: { ...prev, completedAt: Date.now() } },
          };
        }),

      resetScenario: (scenarioId) =>
        set((state) => ({
          ...state,
          scenarios: { ...state.scenarios, [scenarioId]: { turns: [], missions: [], startedAt: Date.now() } },
        })),

      setSettings: (patch) => set((state) => ({ ...state, settings: { ...state.settings, ...patch } })),

      resetAll: () => set(() => ({ ...initialState, studyDates: [], spoken: { ...initialSpoken } })),
    }),
    {
      name: "pickle-english-v1",
      version: 1,
      skipHydration: true,
    }
  )
);

function findUnitId(qid: string): string | undefined {
  return UNITS.find((u) => u.questions.some((q) => q.id === qid))?.id;
}

function unitQuestionCount(unitId: string): number {
  return UNITS.find((u) => u.id === unitId)?.questions.length ?? 0;
}

export function levelInfo(xp: number) {
  const level = Math.floor(xp / 120) + 1;
  const floor = (level - 1) * 120;
  const into = xp - floor;
  return { level, into, need: 120, pct: Math.min(100, Math.round((into / 120) * 100)) };
}

export function dueCards(cards: Record<string, SrsCard>, now = Date.now()): string[] {
  return Object.entries(cards)
    .filter(([, c]) => c.due <= now)
    .map(([id]) => id);
}

export function totalMastered(cards: Record<string, SrsCard>): number {
  return Object.values(cards).filter((c) => c.reps >= 3 && c.interval >= 7).length;
}

export { ALL_QUESTIONS };
