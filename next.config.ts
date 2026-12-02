import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // here.now serves static files only — emit a plain `out/` directory.
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
};

export default nextConfig;
