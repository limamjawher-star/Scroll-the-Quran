import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import nextConfig from '../../next.config';
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  PERMISSIONS_POLICY,
  PREVIEW_FRAME_ANCESTORS,
  RECITATION_CDN_ORIGIN,
} from '../../lib/security/headers';

function headerMap(entries: Array<{ key: string; value: string }>) {
  return new Map(entries.map((entry) => [entry.key.toLowerCase(), entry.value]));
}

test('default production-preview security headers enforce strict core directives without breaking AI Studio framing or HTTP testing', () => {
  const headers = headerMap(
    buildSecurityHeaders({
      nodeEnv: 'production',
      env: {
        NEXT_PUBLIC_RECITATION_PREVIEW: 'false',
        NEXT_PUBLIC_AYATI_CLOUD_PREVIEW: 'false',
        AYATI_PUBLIC_SITE_URL: '',
      },
    }),
  );

  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.get('permissions-policy'), PERMISSIONS_POLICY);
  assert.equal(headers.has('x-frame-options'), false);
  assert.equal(headers.has('strict-transport-security'), false);

  const csp = headers.get('content-security-policy') ?? '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self' 'unsafe-inline'(?!.*'unsafe-eval')/);
  assert.equal(csp.includes("'unsafe-eval'"), false);
  assert.match(csp, /connect-src 'self';/);
  assert.match(csp, /media-src 'none';/);
  assert.match(csp, /worker-src 'self';/);
  assert.match(csp, /object-src 'none';/);
  assert.match(csp, /base-uri 'self';/);
  assert.match(csp, /form-action 'self';/);
  assert.match(csp, /frame-src 'none';/);
  assert.equal(csp.includes('upgrade-insecure-requests'), false);
  for (const ancestor of PREVIEW_FRAME_ANCESTORS) {
    assert.equal(csp.includes(ancestor), true);
  }
});

test('standalone HTTPS production enables HSTS, X-Frame-Options DENY, frame-ancestors none, and upgrade-insecure-requests', () => {
  const headers = headerMap(
    buildSecurityHeaders({
      nodeEnv: 'production',
      env: {
        AYATI_PUBLIC_SITE_URL: 'https://ayati.app',
      },
    }),
  );

  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(
    headers.get('strict-transport-security'),
    'max-age=31536000; includeSubDomains',
  );

  const csp = headers.get('content-security-policy') ?? '';
  assert.equal(csp.includes("frame-ancestors 'none'"), true);
  assert.equal(csp.includes('upgrade-insecure-requests'), true);
  assert.equal(csp.includes("'unsafe-eval'"), false);
});

test('development allows unsafe-eval and local dev HMR websockets while never setting HSTS', () => {
  const headers = headerMap(
    buildSecurityHeaders({
      nodeEnv: 'development',
      env: {
        DISABLE_HMR: 'false',
        AYATI_PUBLIC_SITE_URL: 'https://ayati.app',
      },
    }),
  );

  assert.equal(headers.has('strict-transport-security'), false);
  assert.equal(headers.has('x-frame-options'), false);

  const csp = headers.get('content-security-policy') ?? '';
  assert.equal(csp.includes("'unsafe-eval'"), true);
  assert.equal(csp.includes('ws://localhost:*'), true);
  assert.equal(csp.includes('upgrade-insecure-requests'), false);
});

test('CSP only widens media-src and connect-src when gated features have valid configuration', () => {
  const cspEnabled = buildContentSecurityPolicy({
    nodeEnv: 'production',
    env: {
      NEXT_PUBLIC_RECITATION_PREVIEW: 'true',
      NEXT_PUBLIC_AYATI_CLOUD_PREVIEW: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefghijklmnop.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_test_key_123',
    },
  });

  assert.equal(cspEnabled.includes(`media-src 'self' ${RECITATION_CDN_ORIGIN}`), true);
  assert.equal(
    cspEnabled.includes("connect-src 'self' https://abcdefghijklmnop.supabase.co"),
    true,
  );

  const cspRejected = buildContentSecurityPolicy({
    nodeEnv: 'production',
    env: {
      NEXT_PUBLIC_RECITATION_PREVIEW: 'false',
      NEXT_PUBLIC_AYATI_CLOUD_PREVIEW: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://evil.example.com',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'not-publishable',
    },
  });

  assert.equal(cspRejected.includes('evil.example.com'), false);
  assert.equal(cspRejected.includes(RECITATION_CDN_ORIGIN), false);
  assert.equal(cspRejected.includes("media-src 'none'"), true);
});

test('next.config disables X-Powered-By, drops unused remote image patterns, and configures route headers', async () => {
  assert.equal(nextConfig.poweredByHeader, false);
  assert.equal(nextConfig.images, undefined);
  assert.equal(typeof nextConfig.headers, 'function');

  const rules = await nextConfig.headers!();
  assert.equal(rules.some((r) => r.source === '/(.*)'), true);
  assert.equal(rules.some((r) => r.source === '/data/reader/:pack'), true);
  assert.equal(rules.some((r) => r.source === '/sw.js'), true);
});

test('service worker enforces strict allowlist, rejects traversal, and confines cache cleanup', () => {
  const swSource = readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8');

  assert.equal(swSource.includes("response.type!=='basic'"), true);
  assert.equal(swSource.includes('response.redirected'), true);
  assert.equal(swSource.includes('event.origin!==self.location.origin'), true);
  assert.equal(
    swSource.includes("key==='ayati-shell-v1'||key.startsWith('ayati-offline-v2-')"),
    true,
  );
  // Ensure fetch handler never writes runtime responses back into cache.
  const fetchBlock = swSource.slice(swSource.indexOf("addEventListener('fetch'"));
  assert.equal(fetchBlock.includes('cache.put'), false);

  // Path traversal or unauthorized routes must throw during SW initialization.
  assert.throws(() => {
    const self = {
      AYATI_OFFLINE_BUILD: {
        version: '0123456789abcdef0123456789abcdef',
        assets: ['/', '/_next/static/../api/private.js'],
      },
      addEventListener() {},
    };
    runInNewContext(swSource, { self, importScripts() {} });
  }, /Invalid offline asset allowlist/);

  assert.throws(() => {
    const self = {
      AYATI_OFFLINE_BUILD: {
        version: '0123456789abcdef0123456789abcdef',
        assets: ['/', '/quran/2/255'],
      },
      addEventListener() {},
    };
    runInNewContext(swSource, { self, importScripts() {} });
  }, /Invalid offline asset allowlist/);
});
