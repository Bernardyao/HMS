import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Output standalone mode for Docker deployment
  output: "standalone",

  // Enable gzip compression
  compress: true,

  // Disable X-Powered-By header for security
  poweredByHeader: false,

  // Image optimization configuration
  images: {
    unoptimized: true,
  },

  // Experimental features
  experimental: {
    // Enable if needed for your use case
    // serverActions: true,
  },

  // Environment variables that should be available at build time
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },

  // Headers configuration for security
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
