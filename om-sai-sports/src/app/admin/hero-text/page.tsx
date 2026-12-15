import type { Metadata } from "next";
import HeroTextEditor from "@/features/admin/HeroTextEditor";

export const metadata: Metadata = {
  title: "Hero Text",
  robots: { index: false, follow: false },
};

export default function HeroTextPage() {
  return <HeroTextEditor />;
}
