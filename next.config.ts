import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com"
      },
      {
        protocol: "https",
        hostname: "www.gravatar.com"
      },
      {
        protocol: "https",
        hostname: "secure.gravatar.com"
      }
    ]
  }
};

export default nextConfig;
