import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#141A17",
        paper: "#F6F7F3",
        brand: {
          50: "#EEFBEF",
          100: "#D6F5DA",
          300: "#8AE79A",
          500: "#2FBE5B",
          600: "#22A24B",
          700: "#187A38",
        },
        ai: {
          50: "#F3EEFF",
          100: "#E6DBFF",
          500: "#7C4DFF",
          600: "#6A3BEF",
        },
        sun: {
          50: "#FFF7E6",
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
        card: "0 2px 0 0 rgba(20,26,23,0.08), 0 12px 30px -18px rgba(20,26,23,0.5)",
        key: "0 4px 0 0 rgba(20,26,23,0.18)",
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
      },
      animation: {
        pop: "pop 260ms ease-out both",
        floaty: "floaty 3s ease-in-out infinite",
        ripple: "ripple 1.2s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
