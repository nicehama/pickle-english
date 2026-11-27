/** 문장 비교·키워드 매칭에 쓰는 작은 유틸 모음 */

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?;:"“”‘’]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(" ") : [];
}

export interface WordDiff {
  target: { word: string; matched: boolean }[];
  extra: string[];
  matchedCount: number;
  score: number; // 0~100
}

/**
 * 따라 말한 문장과 정답 문장을 단어 단위로 비교합니다.
 * 정답 단어 중 LCS로 정렬된 것은 초록(일치), 나머지는 주황(누락·오인식)입니다.
 * 비교는 소문자로 하지만, 화면에는 원래 표기(대소문자)를 보여 줍니다.
 */
export function diffSpoken(target: string, said: string): WordDiff {
  const display = target.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.,!?;:"]/g, ""));
  const t = display.map((w) => normalize(w));
  const s = tokenize(said);
  const n = t.length;
  const m = s.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = t[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const aligned = new Set<number>();
  const usedSaid = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (t[i] === s[j]) {
      aligned.add(i);
      usedSaid.add(j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const targetWords = t.map((word, idx) => ({ word: display[idx] ?? word, matched: aligned.has(idx) }));
  const extra = s.filter((_, idx) => !usedSaid.has(idx));
  const matchedCount = aligned.size;
  const score = n === 0 ? 0 : Math.round((matchedCount / n) * 100);
  return { target: targetWords, extra, matchedCount, score };
}

export function matchesAny(text: string, keywords: string[]): boolean {
  const n = normalize(text);
  if (!n) return false;
  return keywords.some((k) => {
    const key = normalize(k);
    if (!key) return false;
    if (key.includes(" ")) return n.includes(key);
    return n.split(" ").includes(key);
  });
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysBetween(aKey: string, bKey: string): number {
  const a = new Date(aKey + "T00:00:00");
  const b = new Date(bKey + "T00:00:00");
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
