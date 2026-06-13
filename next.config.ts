import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project — a stray lockfile in the home
  // directory was making Next infer the wrong root.
  turbopack: {
    root: path.join(__dirname),
  },
  // Canonical host: send www.wisprcode.live → wisprcode.live (308).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.wisprcode.live" }],
        destination: "https://wisprcode.live/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
