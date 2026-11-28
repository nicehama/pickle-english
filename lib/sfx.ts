"use client";

/*
 * 정답·오답·콤보·완료 순간의 아주 짧은 효과음.
 * iOS Safari는 사용자 제스처 전에 AudioContext를 만들면 suspended 상태로 남기 때문에,
 * 첫 터치(pointerdown/touchend/keydown)에서 resume 해 둡니다. (bindAudioUnlock에서 호출)
 */

type Ctor = typeof AudioContext;

let ctx: AudioContext | null = null;
let muted = false;

export function setSfxMuted(value: boolean) {
  muted = value;
}

export function isSfxMuted() {
  return muted;
}

export function unlockSfx() {
  if (typeof window === "undefined") return;
  try {
    const CtorRef: Ctor | undefined = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!CtorRef) return;
    if (!ctx) ctx = new CtorRef();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    /* 오디오를 못 쓰는 브라우저는 조용히 넘어갑니다 */
  }
}

function note(freq: number, start: number, duration: number, gain = 0.06, type: OscillatorType = "sine") {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function play(fn: () => void) {
  if (muted) return;
  unlockSfx();
  if (!ctx || ctx.state !== "running") return;
  try {
    fn();
  } catch {
    /* noop */
  }
}

/** 정답: 밝은 두 음 상승 */
export function sfxCorrect() {
  play(() => {
    note(784, 0, 0.12, 0.055, "sine");
    note(1047, 0.085, 0.16, 0.05, "sine");
  });
}

/** 오답: 짧게 내려가는 두 음 */
export function sfxWrong() {
  play(() => {
    note(233, 0, 0.14, 0.05, "triangle");
    note(196, 0.1, 0.18, 0.045, "triangle");
  });
}

/** 콤보: 살짝 더 높은 반짝임 */
export function sfxCombo() {
  play(() => {
    note(988, 0, 0.09, 0.045, "sine");
    note(1319, 0.07, 0.12, 0.04, "sine");
  });
}

/** 세션 완료: 세 음 팡파르 */
export function sfxComplete() {
  play(() => {
    note(659, 0, 0.14, 0.05, "sine");
    note(880, 0.11, 0.14, 0.05, "sine");
    note(1175, 0.22, 0.3, 0.05, "sine");
  });
}

/** 미션 클리어 */
export function sfxMission() {
  play(() => {
    note(880, 0, 0.1, 0.04, "sine");
    note(1109, 0.08, 0.1, 0.04, "sine");
    note(1319, 0.16, 0.16, 0.04, "sine");
  });
}

/** 마이크 시작/종료 같은 가벼운 탭음 */
export function sfxTap() {
  play(() => note(523, 0, 0.06, 0.03, "sine"));
}
