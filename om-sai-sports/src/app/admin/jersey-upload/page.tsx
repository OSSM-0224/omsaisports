import type { Metadata } from "next";
import JerseyUpload from "@/features/admin/JerseyUpload";

export const metadata: Metadata = {
  title: "Jersey Upload",
  robots: { index: false, follow: false },
};

export default function JerseyUploadPage() {
  return <JerseyUpload />;
}
