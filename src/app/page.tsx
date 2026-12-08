import { loadDemo } from "../demo/load";
import { Site } from "./Site";

// Built once, ahead of time, from the demo data, so no number on the page is typed in.
export const dynamic = "error";

export default function Home() {
  return <Site model={loadDemo()} />;
}
