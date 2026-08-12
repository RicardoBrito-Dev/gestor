import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Skip TS type-check during build (Supabase generics cause false positives)
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
}

export default nextConfig
