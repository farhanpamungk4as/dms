import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  
  // Production optimizations
  output: 'standalone',
  
  // Untuk development di container
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3003']
    }
  },
  
  // Environment-based configuration
  env: {
    NEXT_PUBLIC_GOLANG_API: process.env.NEXT_PUBLIC_GOLANG_API || 'http://localhost:8080',
    NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV || 'development',
  },
  
  // Allow external connections dalam container
  async rewrites() {
    return [
      // Redirect backend API calls jika diperlukan
      {
        source: '/api/backend/:path*',
        destination: `${process.env.NEXT_PUBLIC_GOLANG_API || 'http://backend:8080'}/api/:path*`
      }
    ];
  },
  
  // Security headers untuk production
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
  
  // Image optimization untuk production
  images: {
    unoptimized: false,
    domains: ['localhost'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};

export default nextConfig;
