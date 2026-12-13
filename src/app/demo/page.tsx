import type { Metadata } from "next";
import { loadDemo } from "../../demo/load";
import { DEMO } from "../wording";
import { Demo } from "./Demo";

// Built once, ahead of time: the quote check runs in the build, and the page asks for nothing afterwards.
export const dynamic = "error";

export const metadata: Metadata = { title: DEMO.pageTitle };

export default function DemoPage() {
  const { examples, specs, ...model } = loadDemo();
  return <Demo model={model} examples={examples} specs={specs} />;
}
