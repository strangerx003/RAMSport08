import type { Metadata } from "next";
import LandingPage from "@/components/marketing/LandingPage";

export const metadata: Metadata = {
  title: "RAMSport — Prove reliability. Defend availability. Sign off safety.",
  description:
    "Prove reliability. Defend availability. Sign off safety. Model reliability block diagrams and fault trees, keep one source of component data and export the evidence to PDF, Excel, PowerPoint or Word.",
};

export default function HomePage() {
  return <LandingPage />;
}
