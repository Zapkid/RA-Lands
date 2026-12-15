import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Chat widget (LeadConnector / GoHighLevel) loads scripts, styles, images and a socket from these hosts.
const chatHosts = "https://*.leadconnectorhq.com https://*.msgsndr.com";

// Static CSP (no per-request nonce) so pages stay statically generated.
const contentSecurityPolicy = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${chatHosts}`,
  `style-src 'self' 'unsafe-inline' ${chatHosts}`,
  `img-src 'self' data: blob: https://*.public.blob.vercel-storage.com ${chatHosts} https://storage.googleapis.com`,
  `font-src 'self' data: ${chatHosts} https://fonts.gstatic.com`,
  `connect-src 'self'${isDev ? " ws:" : ""} ${chatHosts} wss://*.leadconnectorhq.com wss://*.msgsndr.com`,
  `frame-src ${chatHosts}`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'none'`,
  `upgrade-insecure-requests`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Listing photos uploaded in the admin live in Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" }],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
