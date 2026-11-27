"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ---------------- TTS ---------------- */

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferred = [
    "Samantha",
    "Google US English",
    "Microsoft Aria",
    "Microsoft Jenny",
    "Alex",
    "Ava",
  ];
  for (const name of preferred) {
    const found = voices.find((v) => v.name.includes(name));
    if (found) return found;
  }
  return voices.find((v) => v.lang?.toLowerCase().startsWith("en-us")) ?? voices.find((v) => v.lang?.toLowerCase().startsWith("en")) ?? null;
}

export function speak(text: string, rate = 1): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    u.pitch = 1;
    const v = pickVoice();
    if (v) u.voice = v;
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

export function useSpeechSupport() {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof window !== "undefined" && !!window.speechSynthesis);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // 일부 브라우저는 음성 목록을 비동기로 채웁니다.
      window.speechSynthesis.getVoices();
    }
  }, []);
  return supported;
}

/* ---------------- STT ---------------- */

type AnyRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

export function recognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as any;
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface RecognitionState {
  supported: boolean;
  listening: boolean;
  error: string | null;
  start: (onFinal: (text: string) => void) => void;
  stop: () => void;
}

export function useRecognition(): RecognitionState {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<AnyRecognition | null>(null);

  useEffect(() => {
    setSupported(recognitionSupported());
    return () => {
      try {
        ref.current?.abort();
      } catch {
        /* noop */
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      ref.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  }, []);

  const start = useCallback((onFinal: (text: string) => void) => {
    setError(null);
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      setError("이 브라우저는 음성 인식을 지원하지 않아요. 타이핑으로 연습해 주세요.");
      return;
    }
    try {
      const rec: AnyRecognition = new Ctor();
      ref.current = rec;
      rec.lang = "en-US";
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let finalText = "";
      rec.onresult = (e: any) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript + " ";
          else interim += r[0].transcript;
        }
        if (interim) finalText = finalText || interim;
      };
      rec.onerror = (e: any) => {
        const code = e?.error ?? "unknown";
        setError(
          code === "not-allowed"
            ? "마이크 권한이 꺼져 있어요. 타이핑으로 연습하거나 브라우저에서 마이크를 허용해 주세요."
            : code === "no-speech"
            ? "소리가 들리지 않았어요. 조금 크게 다시 말해 볼까요?"
            : "음성 인식이 잠시 멈췄어요. 다시 시도하거나 타이핑으로 연습해 주세요."
        );
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
        const text = finalText.trim();
        if (text) onFinal(text);
      };
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("마이크를 열 수 없어요. 타이핑으로 연습해 주세요.");
    }
  }, []);

  return { supported, listening, error, start, stop };
}
