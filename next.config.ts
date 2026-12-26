import type { NextConfig } from "next";

// Every page is static, so the build is plain files in out/ that Cloudflare serves. See wrangler.jsonc.
const config: NextConfig = { output: "export" };

export default config;
