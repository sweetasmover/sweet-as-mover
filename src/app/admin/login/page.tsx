import type { Metadata } from "next";
import { Suspense } from "react";
import { safeNext } from "@/lib/admin/next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

const notices: Record<string, string> = {
  noaccess: "That email isn't set up for dashboard access. Ask the owner to add you as staff.",
  link: "That link didn't work here. This usually happens when the email opens inside the Gmail or Google app. Sign in with your password, or request one new email and type the 6-digit code from it.",
  pending: "Your account is waiting for the owner to approve it. You'll be able to sign in once it's approved.",
  password: "Your password has been set. Please sign in.",
};

async function Notice({ searchParams }: { searchParams: Promise<{ e?: string; next?: string }> }) {
  const { e, next } = await searchParams;
  return <LoginForm notice={e ? notices[e] : undefined} next={safeNext(typeof next === "string" ? next : null) ?? undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<LoginForm />}>
      <Notice searchParams={searchParams as Promise<{ e?: string; next?: string }>} />
    </Suspense>
  );
}
