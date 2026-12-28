import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { SHOP_FILE, shopReport } from "../../../demo/shop";
import { REPORT } from "../../wording";
import { ShopExample } from "./ShopExample";

// Built ahead of time from the invented ticket file (PQ-89): no code to enter, nothing to type, no AI call. Internal notes stop at the build.
export const dynamic = "error";

export const metadata: Metadata = { title: REPORT.shopPageTitle };

export default function ShopExamplePage() {
  return <ShopExample {...shopReport(readFileSync(join(process.cwd(), "fixtures", "desk", SHOP_FILE), "utf8"))} />;
}
