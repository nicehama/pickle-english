import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1A1418",
        paper: "#FBF7F8",
        /*
         * 쾌적하마 공식 핑크 (#EB2E67 — 견적서 로고·합계 바에서 추출)
         * 50/100/300 = 배경 틴트·보더, 500 = 메인, 600/700/800 = 호버·진한 대비
         */
        brand: {
          50: "#FDF2F6",
          100: "#FCE6ED",
          200: "#FBD5E1",
          300: "#F9C6D6",
          400: "#F2739A",
          500: "#EB2E67",
          600: "#D12257",
          700: "#A81A43",
          800: "#8A1638",
        },
        /* AI(플럼 베리) — 핑크 계열 안에서 깊이만 다른 보조색 */
        ai: {
          50: "#F8EFF4",
          100: "#F1DEE8",
          500: "#8E2458",
          600: "#731C46",
        },
        /* 의미색: 정답(초록) — 브랜드 핑크와 섞이지 않게 따로 둡니다 */
        ok: {
          50: "#EDFAF2",
          100: "#D6F4E2",
          500: "#1FA85C",
          600: "#17864A",
          700: "#12683A",
        },
        sun: {
          50: "#FFF7E6",
          100: "#FFEFCC",
          300: "#FFD166",
          500: "#F4A31C",
          600: "#D88710",
        },
        coral: {
          50: "#FFF1EE",
          500: "#FF6B5A",
          600: "#E8543F",
        },
      },
      boxShadow: {
        card: "0 2px 0 0 rgba(26,20,24,0.08), 0 12px 30px -18px rgba(26,20,24,0.5)",
        key: "0 4px 0 0 rgba(26,20,24,0.18)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Pretendard",
          "Malgun Gothic",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      keyframes: {
        pop: {
          "0%": { transform: "scale(0.9)", opacity: "0" },
          "60%": { transform: "scale(1.02)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        ripple: {
          "0%": { transform: "scale(0.8)", opacity: "0.7" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        bar: {
          "0%,100%": { transform: "scaleY(0.35)" },
          "50%": { transform: "scaleY(1)" },
        },
      },
      animation: {
        pop: "pop 260ms ease-out both",
        floaty: "floaty 3s ease-in-out infinite",
        ripple: "ripple 1.2s ease-out infinite",
        bar: "bar 900ms ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
