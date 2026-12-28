const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

type UploadImageOptions = {
  folder?: string;
};

export async function uploadImageToCloudinary(
  file: File,
  options: UploadImageOptions = {},
): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary is not configured. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env.local.",
    );
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);
  if (options.folder) {
    body.append("folder", options.folder);
  }

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body,
    },
  );

  const data = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!res.ok || !data.secure_url) {
    throw new Error(
      data.error?.message ||
        "Cloudinary upload failed. Check the cloud name and unsigned upload preset.",
    );
  }

  return data.secure_url;
}

/** Request a small, auto-formatted Cloudinary derivative for admin thumbnails. */
export function cloudinaryThumbnail(url: string, width = 160): string {
  const marker = "/upload/";
  const index = url.indexOf(marker);
  if (index === -1 || !url.includes("res.cloudinary.com")) return url;
  return `${url.slice(0, index + marker.length)}f_auto,q_auto,w_${width},c_fit/${url.slice(index + marker.length)}`;
}
