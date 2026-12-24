import type { ProductGlyphKind } from "@/lib/invoice";

type Props = {
  kind: ProductGlyphKind | "custom";
  size?: number;
};

const TEE_PATH =
  "M14 8 9 11 5.5 17 9.5 20 12.5 17.5 12.5 32 27.5 32 27.5 17.5 30.5 20 34.5 17 31 11 26 8C24.5 11 15.5 11 14 8Z";

export default function InvoiceProductGlyph({ kind, size = 22 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="invoice-glyph"
    >
      {kind === "allover" ? (
        <>
          <path d={TEE_PATH} fill="currentColor" fillOpacity="0.12" />
          <path d="M15.5 17.5 20 16M20 22.5 24.5 21M15.5 27 20 25.5M24 27.5 26 27M13.5 22 15 21.6" strokeWidth="1.5" />
          <circle cx="24.5" cy="16.5" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="17" cy="31" r="0.9" fill="currentColor" stroke="none" />
        </>
      ) : null}

      {kind === "front" ? (
        <>
          <path d={TEE_PATH} fill="currentColor" fillOpacity="0.1" />
          <path d="M14.8 13.5C17 15 23 15 25.2 13.5L25.2 31 14.8 31Z" fill="currentColor" fillOpacity="0.2" strokeWidth="1.3" />
          <path d="M20 17v10M17.5 20h5M17.5 24h5" strokeWidth="1.2" />
        </>
      ) : null}

      {kind === "frontback" ? (
        <>
          <path d={TEE_PATH} transform="translate(3 -3) scale(0.94)" opacity="0.42" />
          <path d={TEE_PATH} fill="currentColor" fillOpacity="0.16" />
          <path d="M17 17.5h6M17 22h6M17 26.5h6" strokeWidth="1.4" />
        </>
      ) : null}

      {kind === "tee" ? (
        <>
          <path d={TEE_PATH} fill="currentColor" fillOpacity="0.12" />
          <path d="M14 8C15.5 11 24.5 11 26 8" strokeWidth="1.5" />
          <path d="M12.5 17.5 12.5 31M27.5 17.5 27.5 31" opacity="0.35" strokeWidth="1.2" />
        </>
      ) : null}

      {kind === "cap" ? (
        <>
          <path d="M10.5 25C10.5 15 15.5 9 21.5 9C28 9 32 15 32 24.5L32 26 10.5 26Z" fill="currentColor" fillOpacity="0.14" />
          <path d="M10.5 26C5.5 26 2.5 27.4 2.5 29.3 8.5 28.3 15 27.8 22 27.8 29 27.8 34.5 28.6 37.8 29.4 37.8 27.4 35 26 32 26" />
          <path d="M21.5 9V26M14.8 24C15.2 17.5 17.3 12.8 19.2 11M28.8 24C28.4 17.5 26.3 12.8 24.4 11" opacity="0.55" strokeWidth="1.3" />
          <circle cx="21.5" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
        </>
      ) : null}

      {kind === "pant" ? (
        <>
          <path d="M9 9H31L33 32H23.2L20 17.5 16.8 32H7Z" fill="currentColor" fillOpacity="0.12" />
          <path d="M9 13.5H31" strokeWidth="1.4" />
          <path d="M20 13.5V17.5" strokeWidth="1.4" />
          <path d="M23 20 24 31M17 20 16 31" opacity="0.4" strokeWidth="1.2" />
        </>
      ) : null}

      {kind === "kit" ? (
        <>
          <g transform="translate(-2.5 2) scale(0.58)">
            <path d={TEE_PATH} fill="currentColor" fillOpacity="0.14" />
            <path d="M15 8.5C16.5 11.5 23.5 11.5 25 8.5" strokeWidth="1.7" />
          </g>
          <g transform="translate(13 10) scale(0.6)">
            <path d="M9 9H31L33 32H23.2L20 17.5 16.8 32H7Z" fill="currentColor" fillOpacity="0.14" />
            <path d="M9 13.5H31" strokeWidth="1.8" />
            <path d="M20 13.5V17.5" strokeWidth="1.8" />
          </g>
        </>
      ) : null}

      {kind === "custom" ? (
        <>
          <rect x="8" y="8" width="24" height="24" rx="7" strokeDasharray="3 3.2" fill="currentColor" fillOpacity="0.06" />
          <path d="M20 14.5v11M14.5 20h11" strokeWidth="1.9" />
        </>
      ) : null}
    </svg>
  );
}
