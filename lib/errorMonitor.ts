/**
 * 검증용 콘솔 에러 수집기.
 * 앱이 스스로 브라우저 콘솔 에러·경고를 배열에 남겨, 라이브 검증에서
 * window.__APP_ERRORS 로 정확히 셀 수 있게 합니다. 화면에는 보이지 않습니다.
 */
type ErrRecord = { kind: string; message: string; at: number };

declare global {
  interface Window {
    __APP_ERRORS?: ErrRecord[];
  }
}

let installed = false;

export function installErrorMonitor() {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  const store: ErrRecord[] = (window.__APP_ERRORS = window.__APP_ERRORS || []);
  const push = (kind: string, args: unknown[]) => {
    try {
      const message = args
        .map((a) => (a instanceof Error ? a.message : typeof a === "string" ? a : JSON.stringify(a)))
        .join(" ")
        .slice(0, 400);
      store.push({ kind, message, at: Date.now() });
      if (store.length > 80) store.shift();
    } catch {
      /* 수집 실패는 무시 */
    }
  };
  const origError = console.error.bind(console);
  const origWarn = console.warn.bind(console);
  console.error = (...args: unknown[]) => {
    push("console.error", args);
    origError(...args);
  };
  console.warn = (...args: unknown[]) => {
    push("console.warn", args);
    origWarn(...args);
  };
  window.addEventListener("error", (e) => push("window.error", [e.message]));
  window.addEventListener("unhandledrejection", (e) => push("unhandledrejection", [String((e as PromiseRejectionEvent).reason)]));
}
