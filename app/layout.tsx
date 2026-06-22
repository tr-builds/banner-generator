import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "楽天・LINE バナー自動生成ツール",
  description: "Gemini API で楽天・LINE 用のセール告知バナーを自動生成します。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
