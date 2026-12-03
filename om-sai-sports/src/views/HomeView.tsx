"use client";

import Navbar from "@/components/Navbar";
import Hero from "@/features/hero/Hero";
import UnderConstruction from "@/sections/UnderConstruction";
import Footer from "@/sections/Footer";

export default function HomeView() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <UnderConstruction />
      </main>
      <Footer />
    </>
  );
}
