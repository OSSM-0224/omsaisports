import { Anton, DM_Sans, Outfit, Space_Grotesk } from "next/font/google";

export const fontAnton = Anton({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: "400",
  display: "swap",
  variable: "--font-anton",
});

export const fontDmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

export const fontOutfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-outfit",
});

export const fontSpaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});

export const fontVariables = [
  fontAnton.variable,
  fontDmSans.variable,
  fontOutfit.variable,
  fontSpaceGrotesk.variable,
].join(" ");
