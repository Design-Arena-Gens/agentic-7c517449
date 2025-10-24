import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NovaSound | Mobile Music Player",
  description:
    "Experience a fluid, mobile-first music player with curated playlists and immersive playback.",
  metadataBase: new URL("https://agentic-7c517449.vercel.app"),
  openGraph: {
    title: "NovaSound | Mobile Music Player",
    description:
      "Stream curated playlists, discover trending tracks, and control playback with a tactile mobile UI.",
    url: "https://agentic-7c517449.vercel.app",
    siteName: "NovaSound",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NovaSound | Mobile Music Player",
    description:
      "A modern, mobile-first music experience with curated mixes and dynamic controls.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
