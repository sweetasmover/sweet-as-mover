import Link from "next/link";
export function ComingSoon({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-3xl font-black">{title}</h1>
      <p className="mt-4 text-neutral-700">{children ?? "This page is being built and will be ready soon."}</p>
      <Link href="/moving" className="mt-8 inline-block rounded-full bg-brand-blue px-6 py-3 font-bold text-white">
        Back to booking options
      </Link>
    </section>
  );
}
