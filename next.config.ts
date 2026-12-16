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
