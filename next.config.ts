import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost", "localhost:3000"],
    },
  },
};

export default nextConfig;
