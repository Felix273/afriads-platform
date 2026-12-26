import type { MetadataRoute } from "next";

/** Lets people add AfriAds to their phone's home screen, until there is a store app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AfriAds", short_name: "AfriAds", description: "Plan, run and measure your ads in one place.",
    start_url: "/overview", display: "standalone", background_color: "#0E1F35", theme_color: "#0E1F35",
    icons: [
      { src: "/brand/afriads-app-icon-navy-square-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/afriads-app-icon-navy-square-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/afriads-android-maskable-navy-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
