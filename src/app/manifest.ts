import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KESSALA VISION",
    short_name: "Kessala",
    description: "Informer, éduquer et transformer.",
    start_url: "/fr",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#123b78",
  };
}
