import type { Metadata } from "next";
import { HOME, UI } from "./wording";

// What a pasted link shows in a chat or a post: the name, the one-sentence description and the picture (opengraph-image.jpg beside this file,
// found by Next from its name). The tab's icon is icon.svg. `metadataBase` turns the picture's path into the full address a chat needs.
export const SITE = "https://pinquote.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: UI.title,
  description: HOME.headline,
  openGraph: { type: "website", siteName: UI.title, title: UI.title, description: HOME.headline },
  twitter: { card: "summary_large_image", title: UI.title, description: HOME.headline },
};
