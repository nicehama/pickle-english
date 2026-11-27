import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "말하마 · 말해보카 × 듀오링고 × 스픽 영어 학습",
  description:
    "빈칸 퀴즈와 뉘앙스 해설, SM-2 복습, AI 롤플레이 교정, 스픽식 패턴 말하기 훈련을 한 화면에 담은 PC·모바일 영어 학습 웹앱",
  applicationName: "말하마",
};

export const viewport: Viewport = {
  themeColor: "#2FBE5B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
