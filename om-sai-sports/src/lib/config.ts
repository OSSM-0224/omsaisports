export const BRAND = {
  name: "OM SAI SPORTS",
  foundedYear: 2000,
  founder: "Yashwant Namdeo Mhatre",
  region: "Navi Mumbai, Maharashtra",
  address: "Plot 14, Sector 7, Panvel – Navi Mumbai, Maharashtra 410206",
  phoneDisplay: "+91 98200 00000",
  email: "hello@omsaisports.in",
  instagramHandle: "@omsaisports.in",
  instagramUrl: "https://instagram.com",
  whatsappNumber:
    (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) ||
    "919820000000",
};

export function buildWhatsAppUrl(message: string): string {
  const cleanNumber = BRAND.whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function buildDesignInquiryMessage(
  designId: string,
  title: string,
): string {
  return `Hi, I liked design ${designId} – ${title} on your website. I'd like to know more.`;
}
