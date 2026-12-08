import type { Metadata } from "next";
import { LIVE } from "../wording";
import { Add } from "./Add";

// Built ahead of time: everything on this page happens in the browser, up to the one request the visitor sends.
export const dynamic = "error";

export const metadata: Metadata = { title: LIVE.pageTitle };

export default function AddPage() {
  return <Add />;
}
