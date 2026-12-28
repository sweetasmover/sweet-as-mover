import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages from the old Wix site, so existing Google results and links keep working.
  async redirects() {
    return [
      { source: "/services", destination: "/moving", permanent: true },
      { source: "/privacy-terms", destination: "/privacy", permanent: true },
      { source: "/contact-8", destination: "/contact", permanent: true },
      { source: "/faq", destination: "/contact", permanent: false },
      { source: "/faq-minivan-rental", destination: "/contact", permanent: false },
      { source: "/tips", destination: "/", permanent: false },
    ];
  },
  // Files the quotation PDFs read from disk.
  outputFileTracingIncludes: {
    "/quotation/*/pdf": ["src/assets/fonts/*.ttf", "public/images/logo.png"],
    "/admin/bookings/*/quote/*/pdf": ["src/assets/fonts/*.ttf", "public/images/logo.png"],
  },
  // A quotation's address is the customer's key to it, so it isn't shared with other sites, kept or indexed.
  async headers() {
    return [{ source: "/quotation/:path*", headers: [
      { key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" },
    ] }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
