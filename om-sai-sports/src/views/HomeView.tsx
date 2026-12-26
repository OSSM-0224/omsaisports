"use client";

import Navbar from "@/components/Navbar";
import Hero from "@/features/hero/Hero";
import BestSellers from "@/features/bestsellers/BestSellers";
import Footer from "@/sections/Footer";
import type { JerseyDesign } from "@/lib/designs";

type HomeViewProps = {
  initialDesigns?: JerseyDesign[];
};

export default function HomeView({ initialDesigns }: HomeViewProps) {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <BestSellers initialDesigns={initialDesigns} />
      </main>
      <Footer />
    </>
  );
}
