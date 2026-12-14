import type { Metadata } from "next";
import { MovingLanding } from "@/components/MovingLanding";
export const metadata: Metadata = { title: "Book a move" };
export default function MovingPage() {
  return <MovingLanding />;
}
