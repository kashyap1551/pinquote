import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { HOME, UI } from "./wording";

// The font is fetched once, by the build, and served from our own site: a visitor's browser asks no one else for it.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: UI.title,
  description: HOME.headline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${inter.variable}`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
