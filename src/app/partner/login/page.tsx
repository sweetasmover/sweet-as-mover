import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/app/admin/login/LoginForm";

export const metadata: Metadata = { title: "Partner sign in" };

const notices: Record<string, string> = {
  noapp: "We couldn't find a partner application for this email. Apply first, or sign in with the email you applied with.",
  link: "That link has expired, was already used, or was opened in a different browser. Please request a new one.",
};

async function WithNotice({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return <LoginForm portal="partner" notice={e ? notices[e] : undefined} />;
}

export default function PartnerLoginPage({ searchParams }: PageProps<"/partner/login">) {
  return (
    <Suspense fallback={<LoginForm portal="partner" />}>
      <WithNotice searchParams={searchParams as Promise<{ e?: string }>} />
    </Suspense>
  );
}
