import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  webpack(config) {
    if (process.env.NO_WEBPACK_CACHE === "1") config.cache = false;
    return config;
  },
};

export default nextConfig;
