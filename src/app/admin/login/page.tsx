import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

const notices: Record<string, string> = {
  noaccess: "That email isn't set up for dashboard access. Ask the owner to add you as staff.",
  link: "That link has expired, was already used, or was opened in a different browser. Please request a new one and open it in the same browser.",
  pending: "Your account is waiting for the owner to approve it. You'll be able to sign in once it's approved.",
  password: "Your password has been set. Please sign in.",
};

async function Notice({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return <LoginForm notice={e ? notices[e] : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<LoginForm />}>
      <Notice searchParams={searchParams as Promise<{ e?: string }>} />
    </Suspense>
  );
}
