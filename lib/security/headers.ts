import { publicSiteOrigin } from '../quran/public-links';
import { resolveCloudConfig } from '../supabase/cloud-config';

export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export interface SecurityHeaderOptions {
  nodeEnv?: string;
  env?: Record<string, string | undefined>;
}

export const PREVIEW_FRAME_ANCESTORS = [
  "'self'",
  'https://aistudio.google.com',
  'https://*.google.com',
  'https://*.googleusercontent.com',
  'https://*.usercontent.goog',
] as const;

export const RECITATION_CDN_ORIGIN = 'https://cdn.islamic.network';

// Keep policy strict while staying compatible with Next.js 15 App Router RSC scripts
// on static/SW-cached routes and Motion/progress inline styles.
export function buildSecurityPolicyContext(options: SecurityHeaderOptions = {}) {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV ?? 'development';
  const env = options.env ?? process.env;
  const isProduction = nodeEnv === 'production';
  const publicOrigin = publicSiteOrigin(env.AYATI_PUBLIC_SITE_URL);
  const isStandaloneHttpsProduction = isProduction && Boolean(publicOrigin);
  const cloud = resolveCloudConfig(
    env.NEXT_PUBLIC_AYATI_CLOUD_PREVIEW,
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const recitationEnabled = env.NEXT_PUBLIC_RECITATION_PREVIEW === 'true';

  return {
    nodeEnv,
    isProduction,
    publicOrigin,
    isStandaloneHttpsProduction,
    cloud,
    recitationEnabled,
    disableHmr: env.DISABLE_HMR === 'true',
  };
}

export function buildContentSecurityPolicy(options: SecurityHeaderOptions = {}): string {
  const ctx = buildSecurityPolicyContext(options);

  const scriptSrc = ctx.isProduction
    ? ["'self'", "'unsafe-inline'"]
    : ["'self'", "'unsafe-inline'", "'unsafe-eval'"];

  const connectSrc = ["'self'"];
  if (!ctx.isProduction && !ctx.disableHmr) {
    connectSrc.push('ws://localhost:*', 'ws://127.0.0.1:*', 'wss://localhost:*');
  }
  if (ctx.cloud) {
    connectSrc.push(ctx.cloud.url);
  }

  const mediaSrc = ctx.recitationEnabled
    ? ["'self'", RECITATION_CDN_ORIGIN]
    : ["'none'"];

  const frameAncestors = ctx.isStandaloneHttpsProduction
    ? ["'none'"]
    : [...PREVIEW_FRAME_ANCESTORS];

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    `media-src ${mediaSrc.join(' ')}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
    `frame-ancestors ${frameAncestors.join(' ')}`,
  ];

  if (ctx.isStandaloneHttpsProduction) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

export const PERMISSIONS_POLICY = [
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'magnetometer=()',
  'gyroscope=()',
  'accelerometer=()',
  'browsing-topics=()',
].join(', ');

export function buildSecurityHeaders(
  options: SecurityHeaderOptions = {},
): SecurityHeaderEntry[] {
  const ctx = buildSecurityPolicyContext(options);
  const headers: SecurityHeaderEntry[] = [
    {
      key: 'Content-Security-Policy',
      value: buildContentSecurityPolicy(options),
    },
    {
      key: 'X-Content-Type-Options',
      value: 'nosniff',
    },
    {
      key: 'Referrer-Policy',
      value: 'strict-origin-when-cross-origin',
    },
    {
      key: 'Permissions-Policy',
      value: PERMISSIONS_POLICY,
    },
  ];

  if (ctx.isStandaloneHttpsProduction) {
    headers.push(
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
      },
    );
  }

  return headers;
}
