"use client";

import Image from "next/image";
import { useState } from "react";
import { useEnglish, levelInfo, totalMastered } from "@/lib/store";
import { todayKey } from "@/lib/text";
import { SpeakButton, SpeedToggle } from "./ui";

export default function ProfileTab() {
  const s = useEnglish();
  const lvl = levelInfo(s.xp);
  const mastered = totalMastered(s.cards);
  const accuracy = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
  const [confirm, setConfirm] = useState(false);

  const last28 = Array.from({ length: 28 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    const key = todayKey(d);
    return { key, studied: s.studyDates.includes(key) };
  });

  const appRate = s.streakCount;
  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-br from-ink to-ink-soft px-5 py-6 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white/10">
              <Image src="/brand/hama-face.png" alt="영어하마 로고" width={64} height={64} className="h-16 w-16" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-bold text-white/50">이수호 님의 학습 프로필</p>
              <p className="text-xl font-black">레벨 {lvl.level} · {s.xp} XP</p>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-brand-300" style={{ width: `${Math.max(3, lvl.pct)}%` }} />
                </div>
                <span className="text-[10px] font-bold text-white/60">다음 레벨까지 {lvl.need - lvl.into} XP</span>
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2 text-center">
            {[
              { v: `🔥 ${s.streakCount}`, l: "연속일" },
              { v: `${accuracy}%`, l: "정답률" },
              { v: `${mastered}`, l: "완전히 익힘" },
              { v: `${s.bestCombo}`, l: "최고 콤보" },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-white/[0.07] px-1 py-2.5">
                <p className="text-[15px] font-black leading-tight">{x.v}</p>
                <p className="text-[9.5px] font-bold text-white/45">{x.l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-black">최근 4주 학습</p>
            <span className="chip bg-brand-50 text-brand-700">{s.studyDates.length}일 기록</span>
          </div>
          <div className="mt-2 grid grid-cols-14 gap-1.5" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
            {last28.map((d) => (
              <div
                key={d.key}
                title={d.key}
                className={`aspect-square rounded-md ${d.studied ? "bg-brand-500" : "bg-black/[0.06]"}`}
              />
            ))}
          </div>
          <p className="mt-2 text-[10.5px] font-semibold text-ink/35">
            스트릭이 끊기지 않게 매일 한 유닛이라도 풀어 보세요. {appRate > 0 ? `지금 ${appRate}일째 이어지는 중입니다.` : "오늘 첫 칸을 채워 보세요."}
          </p>
        </div>
      </div>

      <div className="card p-4">
        <p className="text-[12.5px] font-black">학습 설정</p>
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12.5px] font-bold">기본 재생 속도</p>
              <p className="text-[10.5px] font-semibold text-ink/35">AI 회화·듣기 기본값</p>
            </div>
            <SpeedToggle rate={s.settings.rate} onChange={(r) => s.setSettings({ rate: r })} />
          </div>
          <Toggle
            label="AI 대사 자동 재생"
            desc="AI가 말하면 바로 읽어 줍니다"
            on={s.settings.autoPlay}
            onChange={(v) => s.setSettings({ autoPlay: v })}
          />
          <Toggle
            label="효과음"
            desc="정답·콤보·완료 순간의 짧은 소리"
            on={s.settings.sfx !== false}
            onChange={(v) => s.setSettings({ sfx: v })}
          />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12.5px] font-bold">소리 테스트</p>
              <p className="text-[10.5px] font-semibold text-ink/35">소리가 안 들리면 이 버튼으로 확인하세요</p>
            </div>
            <SpeakButton text="Hi, this is a sound test. Can you hear me?" label="테스트" prefetch />
          </div>
          <Toggle
            label="한국어 자막 표시"
            desc="AI 회화에서 해석을 함께 봅니다"
            on={s.settings.subtitles}
            onChange={(v) => s.setSettings({ subtitles: v })}
          />
        </div>
      </div>

      <div className="card p-4">
        <p className="text-[12.5px] font-black">학습 기록</p>
        <div className="mt-2 space-y-1.5">
          {[
            { l: "푼 문항", v: `${s.answered}개` },
            { l: "복습 대기", v: `${s.queue.length}개` },
            { l: "저장한 단어", v: `${Object.values(s.savedWords).filter(Boolean).length}개` },
            { l: "AI 회화 세션", v: `${Object.values(s.scenarios).filter((x) => x.turns.length > 1).length}개` },
            { l: `오늘 말한 문장 (${s.spoken.date})`, v: `${s.spoken.count}개` },
          ].map((x) => (
            <div key={x.l} className="flex items-center justify-between text-[12px] font-semibold">
              <span className="text-ink/45">{x.l}</span>
              <span className="font-black text-ink/80">{x.v}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 rounded-xl bg-black/[0.03] px-3 py-2 text-[10.5px] font-semibold leading-relaxed text-ink/40">
          모든 진도(XP·스트릭·복습 카드·대화·단어장)는 이 브라우저에 자동 저장됩니다. 새로고침하거나 창을 닫아도 이어서 학습됩니다.
        </p>
      </div>

      <div className="card p-4">
        {confirm ? (
          <div className="space-y-2">
            <p className="text-[12.5px] font-black text-coral-600">정말 모든 진도를 지울까요?</p>
            <p className="text-[11px] font-semibold text-ink/40">XP, 스트릭, 복습 카드, 대화 기록이 모두 사라지고 되돌릴 수 없습니다.</p>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1 py-2.5 text-xs" onClick={() => setConfirm(false)}>
                취소
              </button>
              <button
                className="btn-key flex-1 border-coral-600 bg-coral-500 py-2.5 text-xs text-white"
                onClick={() => {
                  s.resetAll();
                  setConfirm(false);
                }}
              >
                모두 지우기
              </button>
            </div>
          </div>
        ) : (
          <button className="text-[11.5px] font-bold text-ink/35 underline" onClick={() => setConfirm(true)}>
            학습 기록 초기화
          </button>
        )}
      </div>
    </div>
  );
}

function Toggle({ label, desc, on, onChange }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-[12.5px] font-bold">{label}</p>
        <p className="text-[10.5px] font-semibold text-ink/35">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!on)}
        aria-pressed={on}
        className={`relative h-7 w-12 rounded-full transition-colors ${on ? "bg-brand-500" : "bg-black/15"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}
