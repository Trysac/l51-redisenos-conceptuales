import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

async function axe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const ROUTES = [
  '/es/',
  '/en/',
  '/es/casos/contable/',
  '/en/casos/trekking/',
  '/es/casos/cafe/',
  '/es/metodologia/',
  '/en/licencias/',
  '/es/accesibilidad/',
  '/demos/contable/despues/es/',
  '/demos/contable/despues/en/servicios/',
  '/demos/contable/despues/es/preguntas/',
  '/demos/contable/despues/es/contacto/',
  '/demos/trekking/despues/en/',
  '/demos/trekking/despues/es/tours/salkantay/',
  '/demos/trekking/despues/en/galeria/',
  '/demos/trekking/despues/es/reservas/',
  '/demos/cafe/despues/es/',
  '/no-existe/',
];

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const route of ROUTES) {
      test(route, async ({ page, browserName }) => {
        test.skip(
          browserName === 'firefox',
          'axe injection crashes Playwright Firefox on Windows (see L55 devlog E015)',
        );
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        expect(await axe(page)).toEqual([]);
      });
    }
  });
}

test('the before sites are reachable and carry the fictitious band @flow', async ({ page }) => {
  for (const slug of ['contable', 'trekking', 'cafe']) {
    await page.goto(`/demos/${slug}/antes/`);
    await expect(page.getByText('Reconstrucción ficticia para el caso de estudio')).toBeVisible();
  }
});

test('index shows before → after composite scores read from the audits @flow @mobile', async ({
  page,
}) => {
  await page.goto('/es/');
  for (const slug of ['contable', 'trekking', 'cafe']) {
    const pair = page.getByTestId(`score-${slug}`);
    await expect(pair).toBeVisible();
    const before = Number(await pair.getAttribute('data-before'));
    const after = Number(await pair.getAttribute('data-after'));
    expect(after).toBeGreaterThan(before);
  }
  await expect(page.getByTestId('largest-jump')).toBeVisible();
});

test('before/after slider is a keyboard-operable slider @flow @mobile', async ({ page }) => {
  await page.goto('/en/casos/trekking/');
  const slider = page.getByRole('slider', { name: 'Compare before and after' }).first();
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '55');
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuenow', '100');
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  await expect(slider).toHaveAttribute('aria-valuetext', /0% Before, 100% After/);
});

test('case page links to both demos and the PDF report @flow', async ({ page, request }) => {
  await page.goto('/es/casos/contable/');
  await expect(page.getByRole('link', { name: 'Visitar el sitio «antes»' })).toHaveAttribute(
    'href',
    '/demos/contable/antes/',
  );
  await expect(page.getByRole('link', { name: 'Visitar el sitio «después»' })).toHaveAttribute(
    'href',
    '/demos/contable/despues/es/',
  );
  const pdf = await request.get('/audits/contable/report.pdf');
  expect(pdf.status()).toBe(200);
  expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');
  await expect(page.getByTestId('metrics-contable-mobile')).toBeVisible();
});

test('contact form opens WhatsApp with a prepared message, without a server @flow @mobile', async ({
  page,
}) => {
  const opened: string[] = [];
  await page.route(/^https:\/\/wa\.me\//, async (route) => {
    opened.push(route.request().url());
    await route.fulfill({ status: 200, body: 'stub' });
  });
  await page.goto('/demos/contable/despues/es/contacto/');
  await page.getByLabel('Nombre', { exact: true }).fill('Ana Torres');
  await page.getByLabel('Servicio').selectOption({ index: 2 });
  await page.getByRole('button', { name: 'Preparar mensaje de WhatsApp' }).click();
  await expect.poll(() => opened.length).toBeGreaterThan(0);
  expect(decodeURIComponent(opened[0] ?? '')).toContain('Nombre: Ana Torres');
});

test('booking form validates and prepares a mailto without passport data @flow', async ({
  page,
}) => {
  await page.goto('/demos/trekking/despues/en/reservas/');
  await page.getByRole('button', { name: 'Prepare request email' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();
  await expect(page.getByLabel(/passport/i)).toHaveCount(0);
});

test('the coffee exporter (case 3) runs on the L55 template with Incoterm variants @flow', async ({
  page,
}) => {
  await page.goto('/demos/cafe/despues/en/p/LOTE-AMZ-SHB/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Amazonas SHB washed, 84 points',
  );
  await expect(page.getByRole('radio', { name: /CIF Hamburgo/ })).toBeVisible();
});
