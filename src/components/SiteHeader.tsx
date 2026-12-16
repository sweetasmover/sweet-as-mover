"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const nav = [
  { href: "/", label: "Home" },
  { href: "/moving", label: "Book a move" },
  { href: "/about", label: "About us" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
  { href: "/manage-booking", label: "Manage my booking" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Sweet as Mover home">
          <Image src="/images/logo.png" alt="Sweet as Mover logo" width={64} height={64} priority className="h-14 w-14" />
          <span className="text-base font-extrabold leading-tight tracking-tight sm:text-lg sm:leading-tight">Sweet as Mover</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="font-medium text-neutral-800 hover:text-brand-blue">
              {n.label}
            </Link>
          ))}
          <Link href="/quote" className="rounded-full bg-brand-orange px-5 py-2.5 font-bold text-brand-ink hover:brightness-95">
            Get Instant Quote
          </Link>
        </nav>
        <div className="flex items-center gap-2 lg:hidden">
          <Link href="/quote" className="flex min-h-11 items-center whitespace-nowrap rounded-full bg-brand-orange px-3 text-sm font-bold text-brand-ink">
            Get Instant Quote
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen(!open)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-neutral-300"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden className="text-xl">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-neutral-200 px-4 pb-4 lg:hidden">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block py-3 text-lg font-medium">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
