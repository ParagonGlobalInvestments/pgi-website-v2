// Workers Builds sets WORKERS_CI_BRANCH on every build. Any branch other than
// `main` is a per-branch Cloudflare Preview, served from a workers.dev host we
// don't know at build time. NEXT_PUBLIC_* values are inlined at build, so blank
// the absolute site URLs: the proxy's portal-subdomain redirect switches off and
// links fall back to the current origin instead of production. Previews always
// enable the portal so it can be tested without a dashboard build variable.
const isPreviewBuild =
  Boolean(process.env.WORKERS_CI_BRANCH) &&
  process.env.WORKERS_CI_BRANCH !== 'main';

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(isPreviewBuild && {
    env: {
      NEXT_PUBLIC_APP_URL: '',
      NEXT_PUBLIC_SITE_URL: '',
      NEXT_PUBLIC_PORTAL_URL: '',
      NEXT_PUBLIC_PORTAL_ENABLED: 'true',
      // Preview builds don't receive the dashboard's build variables. Previews
      // share the production Supabase project; both values are public (they
      // ship in every browser bundle), so they're safe to commit.
      NEXT_PUBLIC_SUPABASE_URL:
        process.env.NEXT_PUBLIC_SUPABASE_URL ||
        'https://mgdwgpjqtzfzirfxaoun.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        'sb_publishable_LJPO8xyKYcZfUS-wCh9Pug_YJHR-0MB',
    },
  }),
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has TypeScript errors.
    ignoreBuildErrors: true,
  },
  // Enable package tree-shaking for large dependencies
  // Framer Motion has many features; this removes unused code (-30-40KB)
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },
  // compiler.removeConsole is only included in production — Turbopack (dev) doesn't support it
  ...(process.env.NODE_ENV === 'production' && {
    compiler: {
      removeConsole: { exclude: ['error', 'warn'] },
    },
  }),
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 60,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    unoptimized: process.env.NODE_ENV === 'development',
  },
  allowedDevOrigins: ['portal.127.0.0.1.sslip.io'],
  // AGENTS.md is maintained by hand; stop `next dev` from appending its rules block.
  agentRules: false,
};

export default nextConfig;
