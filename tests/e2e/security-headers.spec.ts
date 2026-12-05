import { test, expect } from '@playwright/test';

const REPRESENTATIVE_ROUTES = [
  '/',
  '/about',
  '/pricing',
  '/quran',
  '/quran/2/255',
  '/social-card',
  '/sw.js',
];

test('representative routes emit enforced HTTP security headers without breaking assets', async ({
  request,
}) => {
  for (const route of REPRESENTATIVE_ROUTES) {
    const response = await request.get(route);
    expect(response.status(), `status on ${route}`).toBe(200);

    const headers = response.headers();
    expect(headers['x-powered-by'], `x-powered-by on ${route}`).toBeUndefined();
    expect(headers['x-content-type-options'], `nosniff on ${route}`).toBe('nosniff');
    expect(headers['referrer-policy'], `referrer-policy on ${route}`).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(headers['permissions-policy'], `permissions-policy on ${route}`).toContain(
      'camera=()',
    );
    expect(
      headers['strict-transport-security'],
      `no HSTS on local HTTP ${route}`,
    ).toBeUndefined();

    const csp = headers['content-security-policy'];
    expect(csp, `CSP header on ${route}`).toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
    const media = csp.split(';').map(s=>s.trim()).find(s=>s.startsWith('media-src '));
    expect(media).toBe(process.env.NEXT_PUBLIC_RECITATION_PREVIEW==='true' ? "media-src 'self' https://cdn.islamic.network" : "media-src 'none'");
    expect(csp).toContain("connect-src 'self';");
  }

  const sw = await request.get('/sw.js');
  expect(sw.headers()['cache-control']).toContain('must-revalidate');
});

test('reader, deep study, discover, settings, and public verse render with zero CSP or console errors', async ({
  page,
}) => {
  const errors: string[] = [];
  await page.addInitScript(() => {
    const list: string[] = [];
    (window as unknown as { __cspViolations?: string[] }).__cspViolations = list;
    document.addEventListener('securitypolicyviolation', (event) => {
      list.push(`${event.violatedDirective}:${event.blockedURI}`);
    });
  });

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?autostart=1');
  const card = page.locator('article[data-ayah-id="1:1"]');
  await expect(card).toBeVisible();

  await card
    .getByRole('button', { name: 'Reflect 1:1', exact: true })
    .filter({ visible: true })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Tafsir', exact: true }).click();
  await expect(dialog.getByTestId('embedded-tafsir')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Discover', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Discover', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await expect(page.getByTestId('cloud-backup-disabled')).toBeVisible();

  const readerViolations = await page.evaluate(
    () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
  );
  expect(readerViolations).toEqual([]);

  await page.goto('/quran/2/255');
  await expect(page.locator('[data-print-verse]')).toBeVisible();
  const publicViolations = await page.evaluate(
    () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
  );
  expect(publicViolations).toEqual([]);
  expect(errors).toEqual([]);
});
