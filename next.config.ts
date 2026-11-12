import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Fully static site: deployable on Netlify / any static host. All data comes from the API at runtime.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
}

export default nextConfig
