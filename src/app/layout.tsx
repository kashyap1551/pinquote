import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { THEME_SCRIPT } from "./theme";
import { HOME, UI } from "./wording";

// The font is fetched once, by the build, and served from our own site: a visitor's browser asks no one else for it.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: UI.title,
  description: HOME.headline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script in the head may set data-theme before React reads the page: that one difference is expected.
    <html lang="en" className={`h-full antialiased ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
