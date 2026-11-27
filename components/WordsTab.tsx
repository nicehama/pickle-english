"use client";

import { useMemo, useState } from "react";
import { ALL_QUESTIONS, UNIT_MAP } from "@/lib/data/units";
import { useEnglish } from "@/lib/store";
import { SpeakButton } from "./ui";

interface WordRow {
  word: string;
  phonetic: string;
  ko: string;
  note?: string;
  unit: string;
}

export default function WordsTab() {
  const [query, setQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const savedWords = useEnglish((s) => s.savedWords);
  const toggleWord = useEnglish((s) => s.toggleWord);

  const rows = useMemo(() => {
    const map = new Map<string, WordRow>();
    for (const q of ALL_QUESTIONS) {
      const unit = Object.values(UNIT_MAP).find((u) => u.questions.some((x) => x.id === q.id))?.title ?? "";
      for (const v of q.vocab) {
        if (!map.has(v.word)) map.set(v.word, { ...v, unit });
      }
    }
    return Array.from(map.values());
  }, []);

  const filtered = rows.filter((r) => {
    if (onlySaved && !savedWords[r.word]) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return r.word.toLowerCase().includes(q) || r.ko.includes(q) || r.note?.includes(q);
  });

  const savedCount = Object.values(savedWords).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-black">내 단어장</h2>
            <p className="text-[11.5px] font-semibold text-ink/40">퀴즈에서 만난 표현을 모아 두고, 탭해서 별표 하세요.</p>
          </div>
          <span className="chip bg-ai-50 text-ai-600">★ {savedCount}</span>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="단어·뜻으로 검색"
          className="mt-3 min-h-[44px] w-full rounded-xl border border-black/10 px-3 text-sm font-semibold outline-none focus:border-brand-500"
        />
        <div className="mt-2 flex gap-2">
          <button
            className={`chip ${!onlySaved ? "bg-brand-50 text-brand-700" : "bg-black/[0.05] text-ink/45"}`}
            onClick={() => setOnlySaved(false)}
          >
            전체 {rows.length}
          </button>
          <button
            className={`chip ${onlySaved ? "bg-brand-50 text-brand-700" : "bg-black/[0.05] text-ink/45"}`}
            onClick={() => setOnlySaved(true)}
          >
            저장한 단어 {savedCount}
          </button>
        </div>
      </div>

      <div className="card divide-y divide-black/5">
        {filtered.length === 0 && (
          <div className="px-4 py-10 text-center">
            <p className="text-2xl">🔎</p>
            <p className="mt-2 text-[13px] font-bold text-ink/40">해당하는 단어가 없어요</p>
          </div>
        )}
        {filtered.map((r) => {
          const saved = !!savedWords[r.word];
          return (
            <div key={r.word} className="flex items-center gap-3 px-3.5 py-3">
              <button
                onClick={() => toggleWord(r.word)}
                aria-label={`${r.word} 저장`}
                className={`flex h-8 w-8 flex-none items-center justify-center rounded-xl text-sm ${saved ? "bg-brand-50 text-brand-600" : "bg-black/[0.04] text-ink/30"}`}
              >
                {saved ? "★" : "☆"}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <p className="text-[14px] font-black">{r.word}</p>
                  <p className="text-[11px] font-semibold text-ink/40">{r.phonetic}</p>
                  <p className="text-[12px] font-bold text-ink/70">{r.ko}</p>
                </div>
                {r.note && <p className="mt-0.5 text-[11px] font-semibold text-ink/40">{r.note}</p>}
              </div>
              <SpeakButton text={r.word} label="듣기" className="flex-none px-2.5 py-1" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
