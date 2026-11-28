export function getHeroVideoSources(
  videoUrl: string,
  mobileVideoUrl: string | undefined,
  isSmallMobile: boolean,
): { mp4?: string; webm?: string; hasLightMobileSource: boolean } {
  const cleanDesktop = videoUrl.trim();
  const cleanMobile = (mobileVideoUrl || "").trim();

  if (isSmallMobile) {
    if (cleanMobile) {
      return {
        mp4: cleanMobile,
        webm: cleanMobile.includes("res.cloudinary.com")
          ? cleanMobile.replace(
              /\/upload\/(?:[^/]+\/)?/,
              "/upload/f_webm,q_auto:eco,w_720,vc_auto/",
            )
          : undefined,
        hasLightMobileSource: true,
      };
    }
    if (
      cleanDesktop.includes("res.cloudinary.com") &&
      cleanDesktop.includes("/video/upload/")
    ) {
      return {
        mp4: cleanDesktop.replace(
          /\/upload\/(?:[^/]+\/)?/,
          "/upload/f_mp4,q_auto:eco,w_720,vc_auto/",
        ),
        webm: cleanDesktop.replace(
          /\/upload\/(?:[^/]+\/)?/,
          "/upload/f_webm,q_auto:eco,w_720,vc_auto/",
        ),
        hasLightMobileSource: true,
      };
    }
    return { hasLightMobileSource: false };
  }

  if (!cleanDesktop) return { hasLightMobileSource: false };

  if (
    cleanDesktop.includes("res.cloudinary.com") &&
    cleanDesktop.includes("/video/upload/")
  ) {
    return {
      mp4: cleanDesktop.replace(
        /\/upload\/(?:[^/]+\/)?/,
        "/upload/f_mp4,q_auto:good,vc_auto/",
      ),
      webm: cleanDesktop.replace(
        /\/upload\/(?:[^/]+\/)?/,
        "/upload/f_webm,q_auto:good,vc_auto/",
      ),
      hasLightMobileSource: true,
    };
  }

  if (cleanDesktop.toLowerCase().endsWith(".webm")) {
    return {
      webm: cleanDesktop,
      mp4: cleanDesktop,
      hasLightMobileSource: false,
    };
  }

  return { mp4: cleanDesktop, hasLightMobileSource: false };
}
