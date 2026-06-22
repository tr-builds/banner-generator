import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // sharp はネイティブ依存のためバンドルせず外部パッケージとして扱う
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
