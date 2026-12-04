export const BRAND = {
  name: "OM SAI SPORTS",
  foundedYear: 2000,
  founder: "Yashwant Namdeo Mhatre",
  region: "Navi Mumbai, Maharashtra",
  address: "Plot 14, Sector 7, Panvel – Navi Mumbai, Maharashtra 410206",
  phoneDisplay: "+91 99202 00218",
  email: "omsaisports1975@gmail.com",
  instagramHandle: "@__om_sai_sports__",
  instagramUrl: "https://www.instagram.com/__om_sai_sports__/",
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919920200218",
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
