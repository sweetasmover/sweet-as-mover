"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const nav = [
  { href: "/", label: "Home" },
  { href: "/moving", label: "Book a move" },
  { href: "/about", label: "About us" },
  { href: "/enquiry", label: "Other enquiries" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" className="flex items-center gap-2" aria-label="Sweet as Mover home">
          <Image src="/images/logo.png" alt="Sweet as Mover logo" width={64} height={64} priority className="h-14 w-14" />
          <span className="text-lg font-extrabold tracking-tight">Sweet as Mover</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-5 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="font-medium text-neutral-800 hover:text-brand-blue">
              {n.label}
            </Link>
          ))}
          <Link href="/become-a-partner" className="rounded-full bg-brand-orange px-4 py-2 font-semibold text-white hover:brightness-110">
            Partner With Us
          </Link>
          <Link href="/manage-booking" className="rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue hover:bg-brand-blue hover:text-white">
            Manage my booking
          </Link>
        </nav>
        <div className="flex items-center gap-2 lg:hidden">
          <Link href="/manage-booking" className="rounded-full border-2 border-brand-blue px-3 py-2 text-sm font-semibold text-brand-blue">
            Manage booking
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
          <Link href="/become-a-partner" onClick={() => setOpen(false)} className="mt-2 block rounded-full bg-brand-orange px-4 py-3 text-center text-lg font-bold text-white">
            Partner With Us
          </Link>
        </nav>
      )}
    </header>
  );
}
