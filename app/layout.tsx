import type { Metadata, Viewport } from "next";
import "./globals.css";

const BRAND = "영어하마";
const DESCRIPTION =
  "빈칸 퀴즈와 뉘앙스 해설, SM-2 복습, AI 롤플레이 교정, 스픽식 패턴 말하기 훈련을 한 화면에 담은 PC·모바일 영어 학습 웹앱";

export const metadata: Metadata = {
  title: `${BRAND} · 말해보카 × 듀오링고 × 스픽 영어 학습`,
  description: DESCRIPTION,
  applicationName: BRAND,
  openGraph: {
    title: `${BRAND} · 말해보카 × 듀오링고 × 스픽 영어 학습`,
    description: DESCRIPTION,
    siteName: BRAND,
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `${BRAND} · 말해보카 × 듀오링고 × 스픽 영어 학습`,
    description: DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: BRAND,
    statusBarStyle: "default",
  },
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
