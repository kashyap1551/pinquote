import type { Metadata } from "next";
import { REPORT } from "../wording";
import { Example } from "./Example";

// Built ahead of time from the saved answers of a real run (scripts/makeExample.ts): no code to enter, nothing to type, no AI call.
export const dynamic = "error";

export const metadata: Metadata = { title: REPORT.pageTitle };

export default function ExamplePage() {
  return <Example />;
}
