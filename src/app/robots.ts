import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/campaigns", "/contacts", "/segments", "/media", "/settings", "/users", "/logs", "/api", "/unsubscribe", "/login"],
    },
    sitemap: `${process.env.APP_URL || "https://zcashafrique.vercel.app"}/sitemap.xml`,
  };
}
