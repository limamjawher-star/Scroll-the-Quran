import type {NextConfig} from 'next';
import {resolveNextDistDir} from './lib/build/next-dist-dir.mjs';
import {buildSecurityHeaders} from './lib/security/headers';

const distDir = resolveNextDistDir();

const nextConfig: NextConfig = {
  ...(distDir !== '.next' ? {distDir} : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: buildSecurityHeaders(),
      },
      {
        source: '/data/reader/:pack',
        headers: [
          {key: 'Cache-Control', value: 'public, max-age=31536000, immutable'},
        ],
      },
      {
        source: '/data/reader/chapters/:language/:pack',
        headers: [{key: 'Cache-Control', value: 'public, max-age=31536000, immutable'}],
      },
      {
        source: '/sw.js',
        headers: [
          {key: 'Cache-Control', value: 'public, max-age=0, must-revalidate'},
        ],
      },
    ];
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
