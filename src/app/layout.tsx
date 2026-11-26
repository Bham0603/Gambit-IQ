import type { Metadata } from "next";
import "./globals.css";
import { AppLayout } from "@/components/layout/AppLayout";

export const metadata: Metadata = {
  title: "GambitIQ — Understand Your Game. Master Your Strategy.",
  description:
    "AI-powered chess performance analytics and improvement platform. Master openings, tactical calculation, middlegame mastery, and endgame precision.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080B10] text-slate-100 antialiased selection:bg-gold-500/20 selection:text-gold-200">
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}
