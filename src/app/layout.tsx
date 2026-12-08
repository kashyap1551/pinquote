import type { Metadata } from "next";
import "./globals.css";
import { HOME, UI } from "./wording";

export const metadata: Metadata = {
  title: UI.title,
  description: HOME.headline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
