import saved from "../demo/rotaplum.json";
import { modelOf, type Study } from "../live/business";
import { Site } from "./Site";

// Built once, ahead of time, from the example company's saved report, so no number on the page is typed in.
export const dynamic = "error";

export default function Home() {
  return <Site model={modelOf(saved.study as Study)} />;
}
