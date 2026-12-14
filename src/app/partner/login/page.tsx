import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/app/admin/login/LoginForm";

export const metadata: Metadata = { title: "Partner sign in" };

const notices: Record<string, string> = {
  noapp: "We couldn't find a partner application for this email. Apply first, or sign in with the email you applied with.",
  link: "That link didn't work here. This usually happens when the email opens inside the Gmail or Google app. Sign in with your password, or request one new email and type the 6-digit code from it.",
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
