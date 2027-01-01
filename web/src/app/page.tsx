import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import NexoApp from "@/components/NexoApp";
import { describeComparison } from "@/lib/server-data";

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const d = describeComparison(await searchParams);
  if (!d) return {};
  const title = `${d.title} | Nexo Brasil`;
  return { title, description: d.description, openGraph: { title, description: d.description }, twitter: { card: "summary_large_image", title, description: d.description } };
}

async function Connection() {
  await connection();
  return null;
}

export default function Page() {
  return (
    <>
      <Suspense fallback={<p className="p-6 text-muted">Carregando…</p>}>
        <NexoApp />
      </Suspense>
      <Suspense fallback={null}>
        <Connection />
      </Suspense>
    </>
  );
}
