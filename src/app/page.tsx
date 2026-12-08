import Link from "next/link";
import { HOME, UI } from "./wording";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="text-sm font-semibold text-accent">{UI.title}</h1>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">{HOME.headline}</p>
      <p className="mt-8">
        <Link href="/demo" className="inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-paper shadow-card">
          {HOME.demo}
        </Link>
      </p>
    </main>
  );
}
