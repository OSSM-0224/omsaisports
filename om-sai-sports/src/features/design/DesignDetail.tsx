"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Copy, ExternalLink, Shirt } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../sections/Footer";
import { buildDesignInquiryMessage, buildWhatsAppUrl } from "../../lib/config";
import type { Design } from "../../types";

type Props = {
  design: Design;
  related: Design[];
};

export default function DesignDetail({ design, related }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [design.id]);

  const waLink = buildWhatsAppUrl(
    buildDesignInquiryMessage(design.id, design.title),
  );

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/design/${design.id}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="design-detail-page">
        <Link className="design-detail-back" href="/#designs" data-cursor="BACK">
          <ArrowLeft size={16} /> Back to the design archive
        </Link>
        <div className="design-detail">
          <div className="design-detail-media">
            <img src={design.imageUrl} alt={design.alt || design.title} />
            <span className="design-detail-tag">
              {design.category} / {design.id}
            </span>
          </div>
          <div className="design-detail-copy">
            <h1>{design.title}</h1>
            <p>
              {design.description ||
                "A custom teamwear concept made for movement, identity and the moments that bring a team together."}
            </p>
            <dl className="design-detail-meta">
              <div>
                <dt>Design ID</dt>
                <dd>{design.id}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{design.category}</dd>
              </div>
              <div>
                <dt>Made by</dt>
                <dd>OM SAI SPORTS</dd>
              </div>
            </dl>
            <div className="design-detail-actions">
              <a
                className="button button-orange"
                href={waLink}
                target="_blank"
                rel="noreferrer"
                data-cursor="ENQUIRE"
              >
                Ask about this design <ExternalLink size={16} />
              </a>
              <button
                className="button button-outline"
                onClick={copyLink}
                data-cursor="COPY LINK"
              >
                <Copy size={15} /> {copied ? "Link copied" : "Copy link"}
              </button>
            </div>
            <p className="design-detail-note">
              <Shirt size={17} /> Every jersey is made to order in the Navi
              Mumbai region. Share your team colours and we’ll take it from
              there.
            </p>
          </div>
        </div>

        {related.length > 0 && (
          <section className="design-related">
            <div className="design-related-head">
              <h2>
                More from <em>the wall.</em>
              </h2>
              <Link className="text-link" href="/#designs">
                See all designs <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="design-related-grid">
              {related.map((d) => (
                <Link
                  className="design-related-card"
                  href={`/design/${d.id}`}
                  key={d.id}
                >
                  <img src={d.imageUrl} alt={d.alt || d.title} loading="lazy" />
                  <span>
                    {d.category} / {d.id}
                  </span>
                  <h3>{d.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
