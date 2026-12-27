import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the in-browser background remover use several CPU threads (about 7x faster).
  // "credentialless" keeps ordinary cross-origin images (Supabase, shop results) working.
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
    ] }];
  },
  async redirects() {
    return [{ source: "/palette", destination: "/insights", permanent: true }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
