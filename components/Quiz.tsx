"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { QUESTION_MAP, UNIT_MAP, type Question } from "@/lib/data/units";
import { GRADE_META, type Grade } from "@/lib/srs";
import { diffSpoken, normalize, shuffle } from "@/lib/text";
import { useEnglish, levelInfo } from "@/lib/store";
import { prefetchSpeech, useRecognition } from "@/lib/speech";
import { setSfxMuted, sfxComplete, sfxCombo, sfxCorrect, sfxWrong } from "@/lib/sfx";
import { Progress, SpeakButton, SpeedToggle, Toast } from "./ui";

interface QuizProps {
  ids: string[];
  mode?: "unit" | "review";
  title: string;
  onExit: () => void;
  onGoReview?: () => void;
}

function unitLabel(q: Question) {
  const unit = Object.values(UNIT_MAP).find((u) => u.questions.some((x) => x.id === q.id));
  return unit ? `${unit.title}` : "학습";
}

export default function Quiz({ ids, mode = "unit", title, onExit, onGoReview }: QuizProps) {
  const [list, setList] = useState<string[]>(ids);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [phase, setPhase] = useState<"asking" | "answered" | "done">("asking");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const [rate, setRate] = useState(1);
  const [said, setSaid] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [stats, setStats] = useState({ correct: 0, total: 0, combo: 0, best: 0, xp: 0 });
  const [toast, setToast] = useState<string | null>(null);

  const recordAnswer = useEnglish((s) => s.recordAnswer);
  const addToQueue = useEnglish((s) => s.addToQueue);
  const gradeCard = useEnglish((s) => s.gradeCard);
  const countSpoken = useEnglish((s) => s.countSpoken);
  const spokenToday = useEnglish((s) => s.spoken);
  const combo = useEnglish((s) => s.combo);
  const hearts = useEnglish((s) => s.hearts);
  const xp = useEnglish((s) => s.xp);
  const setSettings = useEnglish((s) => s.setSettings);
  const sfxOn = useEnglish((s) => s.settings.sfx !== false);
  const rec = useRecognition();

  useEffect(() => {
    setSfxMuted(!sfxOn);
  }, [sfxOn]);

  const qid = list[idx];
  const q = qid ? QUESTION_MAP[qid] : undefined;

  const tiles = useMemo(() => (q?.tiles ? shuffle(q.tiles) : []), [q?.id]);
  const options = useMemo(() => (q?.options ? shuffle(q.options) : []), [q?.id]);

  useEffect(() => {
    setSelected(null);
    setPicked([]);
    setPhase("asking");
    setIsCorrect(null);
    setHintShown(false);
    setSaid("");
    setTyped("");
    setTyping(false);
  }, [qid, idx]);

  // 지금 문항의 문장 오디오를 미리 받아 두면 '듣기' 첫 탭이 바로 재생됩니다.
  useEffect(() => {
    if (q?.sentence) prefetchSpeech(q.sentence);
  }, [q?.id, q?.sentence]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 1600);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const submit = useCallback(() => {
    if (!q || phase !== "asking") return;
    let ok = false;
    if (q.type === "choice") {
      if (!selected) return;
      ok = selected.trim().toLowerCase() === q.answer.trim().toLowerCase();
    } else {
      if (!picked.length) return;
      const built = picked.map((i) => tiles[i]).join(" ");
      ok = normalize(built) === normalize(q.answer);
    }
    setPhase("answered");
    setIsCorrect(ok);
    if (ok) {
      if (combo + 1 >= 3) sfxCombo();
      else sfxCorrect();
    } else {
      sfxWrong();
    }
    setStats((s) => {
      const nextCombo = ok ? s.combo + 1 : 0;
      return {
        correct: s.correct + (ok ? 1 : 0),
        total: s.total + 1,
        combo: nextCombo,
        best: Math.max(s.best, nextCombo),
        xp: s.xp + (ok ? 10 : 2),
      };
    });
    if (mode === "unit") recordAnswer(q.id, ok);
    if (!ok) {
      addToQueue(q.id);
      setList((prev) => (prev.filter((x) => x === q.id).length >= 2 ? prev : [...prev, q.id]));
      setToast("오답은 세션 마지막에 한 번 더 나와요");
    }
  }, [q, phase, selected, picked, tiles, mode, recordAnswer, addToQueue]);

  const grade = (g: Grade) => {
    if (!q) return;
    gradeCard(q.id, g);
    if (g === "again") {
      setList((prev) => [...prev, q.id]);
      setToast("10분 뒤 복습 대기열에 다시 올라갑니다");
    }
    next();
  };

  const next = useCallback(() => {
    if (idx + 1 >= list.length) {
      setPhase("done");
      sfxComplete();
      return;
    }
    setIdx((i) => i + 1);
  }, [idx, list.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        onExit();
        return;
      }
      if (phase === "asking" && q) {
        if (q.type === "choice" && ["1", "2", "3", "4"].includes(e.key)) {
          const opt = options[Number(e.key) - 1];
          if (opt) setSelected(opt);
        }
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      } else if (phase === "answered") {
        if (e.key === "Enter") {
          e.preventDefault();
          if (mode === "review") grade("good");
          else next();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, q, options, submit, next, mode, onExit]);

  if (!q) {
    return (
      <div className="fixed inset-0 z-40 !mt-0 flex flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
        <div className="text-5xl">🎉</div>
        <p className="text-lg font-extrabold">오늘 복습할 카드가 없어요</p>
        <p className="text-sm text-ink/50">학습 탭에서 유닛을 풀면 복습 카드가 자동으로 쌓입니다.</p>
        <button className="btn-primary px-6 py-3" onClick={onExit}>
          돌아가기
        </button>
      </div>
    );
  }

  const total = list.length;
  const progress = phase === "done" ? 100 : (idx / total) * 100;
  const lvl = levelInfo(xp);
  const diff = said ? diffSpoken(q.sentence, said) : null;

  if (phase === "done") {
    const acc = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0;
    return (
      <div className="fixed inset-0 z-40 !mt-0 flex flex-col bg-paper">
        <div className="flex-1 overflow-y-auto px-5 pb-32 pt-10">
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto mb-4 flex h-24 w-24 animate-pop items-center justify-center rounded-full bg-brand-100 text-5xl">
              {acc >= 80 ? "🏆" : acc >= 50 ? "💪" : "🌱"}
            </div>
            <h2 className="text-2xl font-black">세션 완료!</h2>
            <p className="mt-1 text-sm text-ink/50">{title} · {stats.total}문항</p>
            <div className="mt-6 grid grid-cols-3 gap-2">
              <Stat label="정답률" value={`${acc}%`} tone="brand" />
              <Stat label="최고 콤보" value={`${stats.best}`} tone="sun" />
              <Stat label="획득 XP" value={`+${stats.xp}`} tone="ai" />
            </div>
            <div className="card mt-5 flex items-center gap-3 p-4 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-lg font-black text-white">{lvl.level}</div>
              <div className="flex-1">
                <p className="text-xs font-bold text-ink/50">레벨 {lvl.level} · {lvl.into}/{lvl.need} XP</p>
                <Progress value={lvl.pct} className="mt-1.5" />
              </div>
            </div>
            <div className="mt-6 space-y-2">
              <button className="btn-primary w-full py-3.5" onClick={() => { setStats({ correct: 0, total: 0, combo: 0, best: 0, xp: 0 }); setIdx(0); setPhase("asking"); setList(ids); }}>
                한 번 더 풀기
              </button>
              {onGoReview && (
                <button className="btn-ghost w-full py-3" onClick={onGoReview}>
                  복습 대기열 보기
                </button>
              )}
              <button className="w-full py-2 text-sm font-bold text-ink/40" onClick={onExit}>
                나가기
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 !mt-0 flex flex-col bg-paper">
      <header className="sticky top-0 z-10 border-b border-black/5 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <button onClick={onExit} aria-label="닫기" className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.06] text-ink/50">
            ✕
          </button>
          <div className="flex-1">
            <Progress value={progress} />
            <p className="mt-1 text-[11px] font-bold text-ink/40">
              {mode === "review" ? "SRS 복습" : title} · {idx + 1}/{total}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSettings({ sfx: !sfxOn })}
              aria-label={sfxOn ? "효과음 끄기" : "효과음 켜기"}
              title={sfxOn ? "효과음 켜짐" : "효과음 꺼짐"}
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] ${
                sfxOn ? "bg-brand-50 text-brand-700" : "bg-black/[0.06] text-ink/35"
              }`}
            >
              {sfxOn ? "🔔" : "🔕"}
            </button>
            <span className="chip bg-coral-50 text-coral-600">❤️ {hearts}</span>
            <span className="chip bg-sun-50 text-sun-600">🔥 {combo}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-44 pt-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="chip bg-black/[0.05] text-ink/50">{unitLabel(q)}</span>
            <SpeedToggle rate={rate} onChange={setRate} />
          </div>

          <div className="card p-5">
            <p className="text-[13px] font-bold leading-relaxed text-ink/45">{q.ko}</p>
            <div className="mt-3 flex items-start gap-3">
              <p className="flex-1 text-[21px] font-extrabold leading-snug tracking-tight">
                {q.type === "choice" ? (
                  <>
                    {q.prompt.split("___").map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span
                            className={`mx-1 inline-block min-w-[64px] border-b-[3px] text-center ${
                              phase === "answered"
                                ? isCorrect
                                  ? "border-ok-500 text-ok-600"
                                  : "border-coral-500 text-coral-600"
                                : selected
                                ? "border-brand-500 text-brand-600"
                                : "border-black/20 text-ink/20"
                            }`}
                          >
                            {selected ?? "\u00A0"}
                          </span>
                        )}
                      </span>
                    ))}
                  </>
                ) : (
                  <span className="text-ink/25">단어를 조립해 문장을 완성하세요</span>
                )}
              </p>
              <SpeakButton text={q.sentence} rate={rate} label="문장" prefetch />
            </div>
            {hintShown && (
              <p className="mt-3 rounded-xl bg-sun-50 px-3 py-2 text-xs font-bold text-sun-600">
                힌트 · {q.answer.charAt(0)}
                {"_".repeat(Math.max(0, q.answer.length - 1))} ({q.answer.replace(/ /g, "").length}글자, {q.answer.split(" ").length}단어)
              </p>
            )}
          </div>

          {q.type === "choice" ? (
            <div className="grid gap-2.5">
              {options.map((opt, i) => {
                const cls =
                  phase === "answered"
                    ? opt === q.answer
                      ? "option option-correct"
                      : opt === selected
                      ? "option option-wrong"
                      : "option opacity-60"
                    : selected === opt
                    ? "option option-selected"
                    : "option";
                return (
                  <button key={opt} className={cls} onClick={() => phase === "asking" && setSelected(opt)} disabled={phase === "answered"}>
                    <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-black/[0.06] text-[11px] font-black text-ink/40">{i + 1}</span>
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex min-h-[76px] flex-wrap items-start gap-2 rounded-2xl border-2 border-dashed border-black/10 bg-white/60 p-3">
                {picked.length === 0 && <span className="px-1 py-2 text-sm font-bold text-ink/25">아래 단어를 눌러 순서대로 놓아 보세요</span>}
                {picked.map((pi, i) => (
                  <button
                    key={`${pi}-${i}`}
                    className="tile"
                    onClick={() => phase === "asking" && setPicked((p) => p.filter((_, k) => k !== i))}
                  >
                    {tiles[pi]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {tiles.map((t, i) => (
                  <button
                    key={`${t}-${i}`}
                    className={`tile ${picked.includes(i) ? "tile-used" : ""}`}
                    onClick={() => phase === "asking" && setPicked((p) => [...p, i])}
                    disabled={phase === "answered"}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {picked.length > 0 && phase === "asking" && (
                <button className="text-xs font-bold text-ink/40 underline" onClick={() => setPicked([])}>
                  모두 지우기
                </button>
              )}
            </div>
          )}

          {phase === "answered" && (
            <div className="space-y-3 animate-pop">
              <div className={`rounded-2xl px-4 py-3 ${isCorrect ? "bg-ok-50" : "bg-coral-50"}`}>
                <p className={`text-sm font-black ${isCorrect ? "text-ok-700" : "text-coral-600"}`}>
                  {isCorrect ? "정답이에요! +10 XP" : "아쉬워요 — 정답은 아래 문장이에요"}
                </p>
                <p className="mt-1 text-[15px] font-extrabold text-ink">{q.sentence}</p>
                <p className="mt-0.5 text-xs font-semibold text-ink/40">{q.phonetic}</p>
              </div>

              <div className="card p-4">
                <p className="text-[11px] font-black tracking-wide text-brand-700">뉘앙스 해설</p>
                <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-ink/75">{q.nuance}</p>
                <p className="mt-3 rounded-xl bg-ai-50 px-3 py-2 text-[12.5px] font-semibold leading-relaxed text-ai-600">
                  🗣️ 원어민 한마디 · {q.tip}
                </p>
              </div>

              <div className="card p-4">
                <p className="text-[11px] font-black tracking-wide text-ink/40">단어장에 담기</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {q.vocab.map((v) => (
                    <VocabChip key={v.word} word={v.word} phonetic={v.phonetic} ko={v.ko} note={v.note} rate={rate} />
                  ))}
                </div>
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 flex-1 text-[11px] font-black leading-snug tracking-wide text-ink/40">
                    리스닝 · 쉐도잉 <span className="text-ink/25">— 따라 말하면 단어별로 채점해요</span>
                  </p>
                  <span className="chip flex-none whitespace-nowrap bg-brand-50 text-brand-700">오늘 말한 문장 {spokenToday.count}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <SpeakButton text={q.sentence} rate={rate} label="듣기" />
                  {rec.supported && !typing ? (
                    <button
                      className={`btn-key px-3 py-1.5 text-xs ${rec.listening ? "bg-coral-500 text-white border-coral-600" : "bg-white border-black/10 text-ink/70"}`}
                      onClick={() => rec.start((t) => { setSaid(t); countSpoken(q.sentence, 0); })}
                    >
                      🎤 {rec.listening ? "듣는 중…" : "따라 말하기"}
                    </button>
                  ) : null}
                  <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setTyping((v) => !v)}>
                    ⌨️ 타이핑으로 연습
                  </button>
                </div>
                {rec.error && <p className="mt-2 text-[11px] font-semibold text-sun-600">{rec.error}</p>}
                {typing && (
                  <div className="mt-2 flex gap-2">
                    <input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setSaid(typed);
                          countSpoken(typed, 0);
                        }
                      }}
                      placeholder="영어 문장을 입력해 보세요"
                      className="min-h-[44px] flex-1 rounded-xl border border-black/10 px-3 text-sm font-semibold outline-none focus:border-brand-500"
                    />
                    <button
                      className="btn-primary px-4 text-xs"
                      onClick={() => {
                        setSaid(typed);
                        countSpoken(typed, 0);
                      }}
                    >
                      확인
                    </button>
                  </div>
                )}
                {diff && (
                  <div className="mt-3 rounded-xl bg-black/[0.03] p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-black text-ink/40">발화 비교</p>
                      <span className={`chip ${diff.score >= 90 ? "bg-ok-50 text-ok-700" : diff.score >= 60 ? "bg-sun-50 text-sun-600" : "bg-coral-50 text-coral-600"}`}>
                        일치 {diff.score}%
                      </span>
                    </div>
                    <p className="mt-2 flex flex-wrap gap-1">
                      {diff.target.map((w, i) => (
                        <span key={i} className={`rounded-md px-1.5 py-0.5 text-[13px] font-bold ${w.matched ? "bg-ok-100 text-ok-700" : "bg-sun-100 text-sun-600"}`}>
                          {w.word}
                        </span>
                      ))}
                    </p>
                    {diff.extra.length > 0 && (
                      <p className="mt-1.5 text-[11px] font-semibold text-ink/40">
                        인식된 군더더기: <span className="text-ink/60">{diff.extra.join(" ")}</span>
                      </p>
                    )}
                    <p className="mt-1.5 text-[11px] font-semibold text-ink/40">
                      {diff.score >= 90 ? "완벽해요! 속도를 1.2x로 올려 다시 말해 보세요." : "주황색 단어를 천천히 한 번 더 발음해 보세요."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/95 backdrop-blur thumb-zone">
        <div className="mx-auto max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-3">
          {phase === "asking" ? (
            <div className="flex items-center gap-2">
              {!hintShown && (
                <button className="btn-ghost px-4 py-3.5 text-sm" onClick={() => setHintShown(true)}>
                  💡 힌트
                </button>
              )}
              <button className="btn-primary flex-1 py-3.5 text-base" onClick={submit} disabled={q.type === "choice" ? !selected : !picked.length}>
                확인
                <span className="ml-1 hidden text-[10px] font-black opacity-70 sm:inline">Enter</span>
              </button>
            </div>
          ) : mode === "review" ? (
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(GRADE_META) as Grade[]).map((g) => (
                <button key={g} className={`btn-key border-black/10 py-3 text-xs ${GRADE_META[g].cls}`} onClick={() => grade(g)}>
                  <span aria-hidden>{GRADE_META[g].icon}</span>
                  {GRADE_META[g].label}
                </button>
              ))}
            </div>
          ) : (
            <button className="btn-primary w-full py-3.5 text-base" onClick={next}>
              다음 문제
              <span className="ml-1 hidden text-[10px] font-black opacity-70 sm:inline">Enter</span>
            </button>
          )}
        </div>
      </div>
      <Toast message={toast} />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: "brand" | "sun" | "ai" }) {
  const tones = { brand: "bg-brand-50 text-brand-700", sun: "bg-sun-50 text-sun-600", ai: "bg-ai-50 text-ai-600" };
  return (
    <div className={`rounded-2xl px-2 py-3 ${tones[tone]}`}>
      <p className="text-lg font-black">{value}</p>
      <p className="text-[10px] font-bold opacity-70">{label}</p>
    </div>
  );
}

export function VocabChip({
  word,
  phonetic,
  ko,
  note,
  rate = 1,
}: Readonly<{ word: string; phonetic: string; ko: string; note?: string; rate?: number }>) {
  const saved = useEnglish((s) => !!s.savedWords[word]);
  const toggle = useEnglish((s) => s.toggleWord);
  return (
    <button
      onClick={() => toggle(word)}
      title={note ?? `${phonetic} ${ko}`}
      className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-left transition-colors ${
        saved ? "border-brand-500 bg-brand-50" : "border-black/10 bg-white hover:bg-black/[0.02]"
      }`}
    >
      <span className="text-[12.5px] font-extrabold text-ink">{word}</span>
      <span className="text-[10px] font-semibold text-ink/40">{phonetic}</span>
      <span className="text-[11px] font-bold text-ink/50">{ko}</span>
      <span className={`text-[11px] ${saved ? "text-brand-600" : "text-ink/20 group-hover:text-ink/40"}`}>{saved ? "★" : "☆"}</span>
    </button>
  );
}
