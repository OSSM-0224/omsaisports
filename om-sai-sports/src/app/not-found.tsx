import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/sections/Footer";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="design-detail-page">
        <div className="design-detail-missing">
          <h1>
            That one isn’t
            <br />
            <em>on the wall.</em>
          </h1>
          <p>The page may have been removed, or the link could be incorrect.</p>
          <a className="button button-orange" href="/#designs">
            <ArrowLeft size={16} /> Back to the archive
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}
