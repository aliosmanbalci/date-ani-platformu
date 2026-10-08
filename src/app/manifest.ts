import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Date & Anı",
    short_name: "Date & Anı",
    description: "Çiftlere özel date planlama ve dijital anı defteri",
    start_url: "/dashboard",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff8f4",
    theme_color: "#fff8f4",
    lang: "tr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
