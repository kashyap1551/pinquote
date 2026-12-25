import type { Metadata } from "next";
import { WORK } from "../wording";
import { Own } from "./Own";

// Built ahead of time: everything on this page happens in the browser, up to the requests the visitor sends.
export const dynamic = "error";

export const metadata: Metadata = { title: WORK.pageTitle };

export default function ReportPage() {
  return <Own />;
}
