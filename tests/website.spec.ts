import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import {
  DOCS,
  FORUM,
  GITHUB_CONTRIBUTING,
  GITHUB_ISSUES,
  GITHUB_WEBSITE_ISSUES,
  PUBLIC_SITE_URL,
} from '../src/site';

const screenshotDirectory = '.preview';

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  for (const activation of ['pointer', 'keyboard'] as const) {
    test(`Back to top respects ${reducedMotion} with ${activation} activation`, async ({
      page,
    }) => {
      if (activation === 'keyboard') {
        await page.setViewportSize({ width: 390, height: 844 });
      }
      // Change the preference after hydration to verify it is read on activation.
      await page.emulateMedia({
        reducedMotion: reducedMotion === 'reduce' ? 'no-preference' : 'reduce',
      });
      await page.goto('/');
      const button = page.getByRole('button', { name: 'Back to top' });
      await expect(button).toBeHidden();
      await page.emulateMedia({ reducedMotion });
      await page.evaluate(() =>
        window.scrollTo({ top: 1200, behavior: 'instant' }),
      );
      await expect(button).toBeVisible();

      await page.evaluate(() => {
        const scrolls: number[] = [];
        const originalScrollTo = window.scrollTo.bind(window);
        // Observe real scroll requests without replacing browser scrolling.
        window.scrollTo = (
          optionsOrX?: ScrollToOptions | number,
          y?: number,
        ) => {
          if (typeof optionsOrX === 'number') {
            scrolls.push(y ?? 0);
            originalScrollTo(optionsOrX, y ?? 0);
          } else {
            scrolls.push(optionsOrX?.top ?? window.scrollY);
            originalScrollTo(optionsOrX);
          }
        };
        (window as Window & { backToTopScrolls?: number[] }).backToTopScrolls =
          scrolls;
      });

      if (activation === 'keyboard') {
        await button.focus();
        await expect(button).toBeFocused();
        await button.press('Enter');
      } else {
        await button.click();
      }

      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await expect(button).toBeHidden();
      const scrolls = await page.evaluate(
        () =>
          (window as Window & { backToTopScrolls?: number[] })
            .backToTopScrolls ?? [],
      );
      if (reducedMotion === 'reduce') {
        expect(scrolls).toEqual([0]);
      } else {
        expect(scrolls.length).toBeGreaterThan(1);
        expect(scrolls.some((top) => top > 0 && top < 1200)).toBe(true);
        expect(scrolls.at(-1)).toBe(0);
      }
    });
  }
}

function at(path: string) {
  return new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/?$`);
}

test('loads the landing page without browser errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('ODE · Open Data Ensemble');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Open source tools for building your own data collection apps.',
  );
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(screenshotDirectory, { recursive: true });
  await page.screenshot({
    path: `${screenshotDirectory}/desktop.png`,
    fullPage: true,
  });
  await page.screenshot({ path: `${screenshotDirectory}/hero.png` });
  expect(errors).toEqual([]);
});

for (const width of [375, 1440]) {
  test(`footer documentation sections remain accessible at ${width}px`, async ({
    page,
    context,
  }) => {
    // Live section headings are verified separately; CI only exercises navigation.
    await context.route('https://docs.opendataensemble.org/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<title>Documentation test destination</title>',
      }),
    );
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    const column = footer
      .getByRole('heading', { name: 'DOCS', exact: true })
      .locator('..');
    const destinations = [
      ['Overview', 'https://docs.opendataensemble.org/docs'],
      ['Tutorials', 'https://docs.opendataensemble.org/docs/tutorials'],
      ['How-to guides', 'https://docs.opendataensemble.org/docs/how-to'],
      ['Reference', 'https://docs.opendataensemble.org/docs/reference'],
      ['Explanation', 'https://docs.opendataensemble.org/docs/explanation'],
      ['Downloads', 'https://docs.opendataensemble.org/downloads'],
    ] as const;
    await expect(column.getByRole('link')).toHaveText(
      destinations.map(([label]) => label),
    );
    await column.getByRole('link', { name: 'Overview', exact: true }).focus();
    for (const [index, [label, href]] of destinations.entries()) {
      const link = column.getByRole('link', { name: label, exact: true });
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noreferrer');
      const bounds = await link.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      if (index < destinations.length - 1) await page.keyboard.press('Tab');
    }
    await page.evaluate(() => document.fonts.ready);
    mkdirSync(screenshotDirectory, { recursive: true });
    await footer.screenshot({
      path: `${screenshotDirectory}/docs-footer-${width}.png`,
    });
    for (const [label, href] of destinations) {
      const link = column.getByRole('link', { name: label, exact: true });
      await link.focus();
      const popupPromise = page.waitForEvent('popup');
      await link.press('Enter');
      const popup = await popupPromise;
      await expect(popup).toHaveURL(href);
      await popup.close();
    }
  });
}

test('product tabs work with pointer and keyboard', async ({ page }) => {
  await page.goto('/#platform');

  const tabNames = ['01 Collect', '02 Synchronize', '03 Explore'];
  const titles = [
    'Out there is where it starts.',
    'Get everyone on the same page.',
    'Make something of what you find.',
  ];

  async function expectSelection(selectedIndex: number) {
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await expect(
      page.getByRole('tabpanel', { includeHidden: true }),
    ).toHaveCount(tabNames.length);

    for (const [index, name] of tabNames.entries()) {
      const tab = page.getByRole('tab', { name });
      const tabId = await tab.getAttribute('id');
      const panelId = await tab.getAttribute('aria-controls');
      expect(tabId).toBeTruthy();
      expect(panelId).toBeTruthy();

      const panel = page.locator(`[id="${panelId}"][role="tabpanel"]`);
      const selected = index === selectedIndex;
      await expect(panel).toHaveCount(1);
      await expect(panel).toHaveAttribute('aria-labelledby', tabId!);
      await expect(tab).toHaveAttribute('aria-selected', String(selected));
      if (selected) {
        await expect(panel).toBeVisible();
        await expect(panel).toHaveAccessibleName(name);
        await expect(panel).toContainText(titles[index]);
      } else {
        await expect(panel).toBeHidden();
      }
    }
  }

  await expectSelection(0);

  await page.getByRole('tab', { name: tabNames[1] }).click();
  await expectSelection(1);
  await page.keyboard.press('ArrowRight');
  await expectSelection(2);
  await expect(page.getByRole('tab', { name: tabNames[2] })).toBeFocused();
  await page.keyboard.press('Home');
  await expectSelection(0);
  await expect(page.getByRole('tab', { name: tabNames[0] })).toBeFocused();
  await page.keyboard.press('Tab');
  const panel = page.getByRole('tabpanel', { name: tabNames[0] });
  await expect(panel).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    panel.getByRole('link', { name: 'Explore Formulus' }),
  ).toBeFocused();
});

test('FAQ answers expand and collapse', async ({ page }) => {
  await page.goto('/about');
  const question = page
    .locator('summary')
    .filter({ hasText: 'Does it really work without internet?' });
  await question.click();
  const answer = page.getByText('Yes. Formulus is offline-first:', {
    exact: false,
  });
  await expect(answer).toBeVisible();
  await question.click();
  await expect(answer).not.toBeVisible();
});

test('FAQ answers offer relevant guides and support keyboard navigation', async ({
  page,
}) => {
  await page.goto('/about');

  const origin = 'https://docs.opendataensemble.org/docs';
  const items = page.locator('.faq-list details');

  const introductory = items.filter({
    hasText: 'What is Open Data Ensemble?',
  });

  await introductory.locator('summary').click();
  await expect(introductory.locator('p')).toBeVisible();
  await expect(introductory.getByRole('link')).toHaveCount(0);
  await introductory.locator('summary').click();

  const guides = [
    {
      question: 'Does it really work without internet?',
      label: 'Read the Working Offline guide',
      href: `${origin}/using/working-offline`,
    },
    {
      question: 'Can I host it myself?',
      label: 'Read the deployment guide',
      href: `${origin}/guides/deployment`,
    },
    {
      question: 'Can I build my own forms and apps?',
      label: 'Read the Form Design guide',
      href: `${origin}/guides/form-design`,
    },
  ];

  for (const guide of guides) {
    const item = items.filter({ hasText: guide.question });
    const summary = item.locator('summary');

    await expect(item.locator('a')).toBeHidden();

    await summary.focus();
    await page.keyboard.press('Enter');

    const link = item.getByRole('link', {
      name: guide.label,
      exact: true,
    });

    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', guide.href);

    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();

    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(item.locator('a')).toBeHidden();
  }

  // Keep browser tests independent of external documentation availability.
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<html><title>Documentation destination</title></html>',
    }),
  );

  const offline = items.filter({
    hasText: guides[0].question,
  });

  await offline.locator('summary').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');

  await expect(
    offline.getByRole('link', { name: guides[0].label }),
  ).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(guides[0].href);
});

test('all internal navigation links have real targets', async ({ page }) => {
  await page.goto('/');
  const broken = await page
    .locator('a[href^="#"], a[href^="/#"]')
    .evaluateAll((anchors) =>
      anchors
        .map((anchor) => anchor.getAttribute('href')!)
        .filter((href) => {
          const id = href.split('#')[1];
          return id !== '' && !document.getElementById(id);
        }),
    );
  expect(broken).toEqual([]);
  await expect(
    page.getByRole('link', { name: 'Read the documentation' }).first(),
  ).toHaveAttribute('href', 'https://docs.opendataensemble.org/docs');
  await expect(
    page.getByRole('link', { name: 'Download the app' }).first(),
  ).toHaveAttribute('href', 'https://docs.opendataensemble.org/downloads');
});

test('header, footer, and product links match the docs site', async ({
  page,
}) => {
  const origin = 'https://docs.opendataensemble.org';
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(
    navigation.getByRole('link', { name: 'Documentation' }),
  ).toHaveAttribute('href', `${origin}/docs`);
  await navigation
    .getByRole('link', { name: 'Community', exact: true })
    .hover();
  await expect(navigation.getByRole('link', { name: 'Forum' })).toHaveAttribute(
    'href',
    'https://forum.opendataensemble.org',
  );
  await expect(
    navigation.getByRole('link', { name: 'Events' }),
  ).toHaveAttribute('href', '/community/#events');
  await page.mouse.move(0, 400);
  await expect(
    page.getByRole('link', { name: 'Download', exact: true }),
  ).toHaveAttribute('href', `${origin}/downloads`);
  await expect(
    page.getByRole('link', { name: 'Explore Formulus' }),
  ).toHaveAttribute('href', `${origin}/docs/reference/formulus`);
  await page.getByRole('tab', { name: '02 Synchronize' }).click();
  await expect(
    page.getByRole('link', { name: 'Explore Synkronus' }),
  ).toHaveAttribute('href', `${origin}/docs/reference/synkronus-server`);
  await page.getByRole('tab', { name: '03 Explore' }).click();
  await expect(
    page.getByRole('link', { name: 'Explore ODE Desktop' }),
  ).toHaveAttribute('href', `${origin}/docs/reference/ode-desktop`);

  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Overview' })).toHaveAttribute(
    'href',
    `${origin}/docs`,
  );
  await expect(footer.getByRole('link', { name: 'Tutorials' })).toHaveAttribute(
    'href',
    `${origin}/docs/tutorials`,
  );
  await expect(footer.getByRole('link', { name: 'Downloads' })).toHaveAttribute(
    'href',
    `${origin}/downloads`,
  );
  await expect(
    footer.getByRole('link', { name: 'How-to guides' }),
  ).toHaveAttribute('href', `${origin}/docs/how-to`);
  await expect(footer.getByRole('link', { name: 'Reference' })).toHaveAttribute(
    'href',
    `${origin}/docs/reference`,
  );
  await expect(
    footer.getByRole('link', { name: 'Explanation' }),
  ).toHaveAttribute('href', `${origin}/docs/explanation`);
  await expect(footer.getByRole('link', { name: 'Forum' })).toHaveAttribute(
    'href',
    'https://forum.opendataensemble.org',
  );
  await expect(
    footer.getByRole('link', { name: 'Contribute' }),
  ).toHaveAttribute('href', GITHUB_CONTRIBUTING);
  await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/company/opendataensemble',
  );
  await expect(footer.getByRole('link', { name: 'TikTok' })).toHaveAttribute(
    'href',
    'https://www.tiktok.com/@opendataensemble',
  );
  const legal = footer.getByRole('navigation', { name: 'Legal' });
  await expect(legal.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
    'href',
    `${origin}/docs/legal/formulus-privacy-policy`,
  );
  await expect(legal.getByRole('link', { name: 'Terms' })).toHaveAttribute(
    'href',
    `${origin}/docs/legal/formulus-terms`,
  );
  await expect(
    legal.getByRole('link', { name: 'Account deletion' }),
  ).toHaveAttribute('href', `${origin}/docs/legal/formulus-account-deletion`);
  await expect(legal.getByRole('link', { name: 'License' })).toHaveAttribute(
    'href',
    `${origin}/docs/legal/open-source-license`,
  );

  await page.goto('/about');
  await expect(
    page.getByRole('link', { name: /Formulus reference/ }),
  ).toHaveAttribute('href', `${origin}/docs/reference/formulus`);
  await expect(
    page.getByRole('link', { name: /Formplayer reference/ }),
  ).toHaveAttribute('href', `${origin}/docs/reference/formplayer`);
  await expect(
    page.getByRole('link', { name: /CLI reference/ }),
  ).toHaveAttribute('href', `${origin}/docs/reference/synkronus-cli`);
  await expect(
    page.getByRole('link', { name: /Portal reference/ }),
  ).toHaveAttribute('href', `${origin}/docs/reference/synkronus-portal`);
  await page.goto('/contact');
  await expect(
    page.getByRole('link', { name: /Ask on the forum/ }),
  ).toHaveAttribute('href', 'https://forum.opendataensemble.org');
  await expect(
    page.getByRole('link', {
      name: 'Report an application or server issue',
    }),
  ).toHaveAttribute('href', GITHUB_ISSUES);
  await expect(
    page.getByRole('link', { name: 'Report a website issue' }),
  ).toHaveAttribute(
    'href',
    'https://github.com/OpenDataEnsemble/website/issues',
  );
  await expect(
    page.getByRole('link', { name: /Help resources/ }),
  ).toHaveAttribute('href', `${origin}/docs/community/getting-help`);

  await page.goto('/community');
  await expect(
    page.getByRole('link', { name: /Website good first issues/ }),
  ).toHaveAttribute(
    'href',
    `${GITHUB_WEBSITE_ISSUES}?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`,
  );
  await expect(
    page.getByRole('link', { name: /Application good first issues/ }),
  ).toHaveAttribute(
    'href',
    `${GITHUB_ISSUES}?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`,
  );
  await expect(
    page.getByRole('link', { name: /Find a testing round/ }),
  ).toHaveAttribute('href', '/community/testing/');
  await expect(
    page.getByRole('link', { name: /Read the contributing guide/ }),
  ).toHaveAttribute('href', GITHUB_CONTRIBUTING);
  await expect(
    page.getByRole('link', { name: /Browse examples/ }),
  ).toHaveAttribute('href', `${origin}/docs/community/examples`);
  await expect(
    page.getByRole('link', { name: /Development setup/ }),
  ).toHaveAttribute('href', `${origin}/docs/development/setup`);
});

for (const width of [320, 390, 1440]) {
  test(`community code contribution links distinguish repositories and work by keyboard at ${width}px`, async ({
    page,
    context,
  }) => {
    // Keep external navigation deterministic while exercising real link activation.
    await context.route('https://github.com/OpenDataEnsemble/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<title>GitHub test destination</title>',
      }),
    );
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/community#get-involved');
    const contributions = page.getByRole('region', {
      name: /More than one way/,
    });
    const website = contributions.getByRole('link', {
      name: /Website good first issues/,
    });
    const application = contributions.getByRole('link', {
      name: /Application good first issues/,
    });
    const documentation = contributions.getByRole('link', {
      name: /Make the docs clearer/,
    });

    await expect(website).toContainText('Improve the website');
    await expect(application).toContainText(
      'Formulus, Synkronus or ODE Desktop',
    );
    const documentationItem = contributions.getByRole('listitem').filter({
      has: page.getByRole('link', { name: /Make the docs clearer/ }),
    });
    await expect(documentationItem.getByRole('link')).toHaveCount(1);
    await expect(documentationItem).not.toContainText(
      'Website good first issues',
    );
    await expect(documentationItem).not.toContainText(
      'Application good first issues',
    );
    await website.focus();
    await page.keyboard.press('Tab');
    await expect(application).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(documentation).toBeFocused();

    for (const [link, path] of [
      [website, '/OpenDataEnsemble/website/issues'],
      [application, '/OpenDataEnsemble/ode/issues'],
    ] as const) {
      const href = (await link.getAttribute('href'))!;
      const destination = new URL(href);
      expect(destination.origin).toBe('https://github.com');
      expect(destination.pathname).toBe(path);
      expect(destination.searchParams.get('q')).toBe(
        'is:issue is:open label:"good first issue"',
      );
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noreferrer');
      await link.scrollIntoViewIfNeeded();
      const bounds = await link.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      await link.focus();
      const popupPromise = page.waitForEvent('popup');
      await link.press('Enter');
      const popup = await popupPromise;
      await expect(popup).toHaveURL(href);
      await popup.close();
    }
  });
}

for (const width of [1440, 375]) {
  test(`contact distinguishes website and application reporting at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');

    const website = page.getByRole('link', {
      name: /Report a website issue/,
    });
    const application = page.getByRole('link', {
      name: /Report an application or server issue/,
    });

    await expect(website).toBeVisible();
    await expect(application).toBeVisible();

    await expect(website).toHaveAttribute(
      'href',
      'https://github.com/OpenDataEnsemble/website/issues',
    );
    await expect(application).toHaveAttribute(
      'href',
      'https://github.com/OpenDataEnsemble/ode/issues',
    );

    await expect(
      page.getByText(/a broken page or incorrect link/),
    ).toBeVisible();
    await expect(
      page.getByText(/a Formulus crash or a Synkronus sync error/),
    ).toBeVisible();
    await expect(
      page.getByText('Search existing issues before opening a new one.'),
    ).toBeVisible();

    await website.focus();
    await expect(website).toBeFocused();
    await application.focus();
    await expect(application).toBeFocused();

    await page.getByRole('radio', { name: 'Security' }).click();
    await expect(
      page.getByRole('link', { name: 'Email security' }),
    ).toHaveAttribute('href', /^mailto:security@opendataensemble\.org/);
  });
}

test('contact form fills a mailto for general or security', async ({
  page,
}) => {
  await page.goto('/contact');
  const send = page.getByRole('link', { name: 'Send email' });
  await send.click();
  await expect(page.getByText('Add your name.')).toBeVisible();
  await expect(send).toHaveAttribute(
    'href',
    /^mailto:hello@opendataensemble\.org/,
  );

  await page.getByLabel('Name', { exact: true }).fill('Ada Okello');
  await page.getByLabel('Email', { exact: true }).fill('ada@example.org');
  await page.getByLabel('Organization').fill('Groundbreaker');
  await page
    .getByLabel('Message')
    .fill('I would like to try ODE in the field.');
  await expect(send).toHaveAttribute(
    'href',
    /mailto:hello@opendataensemble\.org\?subject=.*Ada%20Okello/,
  );
  await expect(send).toHaveAttribute('href', /ada%40example\.org/);
  await expect(send).toHaveAttribute('href', /Groundbreaker/);

  await page.getByRole('radio', { name: 'Security' }).click();
  const security = page.getByRole('link', { name: 'Email security' });
  await expect(security).toHaveAttribute(
    'href',
    /^mailto:security@opendataensemble\.org/,
  );
  await expect(security).toHaveAttribute('href', /Security%20report/);
  await expect(
    page.getByText('Opens a message to security@opendataensemble.org'),
  ).toBeVisible();

  await page.getByRole('radio', { name: 'General' }).click();
  await expect(page.getByRole('link', { name: 'Send email' })).toHaveAttribute(
    'href',
    /^mailto:hello@opendataensemble\.org/,
  );
});

test('contact copies only the selected address', async ({ page }) => {
  await page.addInitScript(() => {
    const copied: string[] = [];
    Object.defineProperty(window, '__copied', { value: copied });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
      },
    });
  });
  await page.goto('/contact');
  await page.getByLabel('Message').fill('This message must not be copied.');
  const copy = page.getByRole('button', { name: 'Copy email address' });
  const status = page.getByRole('status');

  await copy.click();
  await expect(status).toHaveText(
    'Copied hello@opendataensemble.org to your clipboard.',
  );
  await expect(page).toHaveURL(at('/contact'));

  await page.getByRole('radio', { name: 'Security' }).click();
  await expect(status).toHaveText('');
  await copy.click();
  await expect(status).toHaveText(
    'Copied security@opendataensemble.org to your clipboard.',
  );

  expect(
    await page.evaluate(
      () => (window as unknown as { __copied: string[] }).__copied,
    ),
  ).toEqual(['hello@opendataensemble.org', 'security@opendataensemble.org']);
  await expect(
    page.getByRole('link', { name: 'Email security' }),
  ).toHaveAttribute('href', /^mailto:security@opendataensemble\.org/);
});

test('contact ignores a copy that finishes after the inquiry type changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const pending: (() => void)[] = [];
    Object.defineProperty(window, '__finishCopy', {
      value: () => pending.shift()?.(),
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => new Promise<void>((done) => pending.push(done)),
      },
    });
  });
  await page.goto('/contact');
  const copy = page.getByRole('button', { name: 'Copy email address' });
  const status = page.getByRole('status');
  // Settle the pending clipboard write, then give React time to render the
  // result before checking the status line.
  const finishCopy = () =>
    page.evaluate(async () => {
      (window as unknown as { __finishCopy: () => void }).__finishCopy();
      await new Promise((settled) => setTimeout(settled, 100));
    });

  await copy.click();
  await page.getByRole('radio', { name: 'Security' }).click();
  await finishCopy();
  expect(await status.textContent()).toBe('');

  await copy.click();
  await finishCopy();
  await expect(status).toHaveText(
    'Copied security@opendataensemble.org to your clipboard.',
  );
});

test('contact keeps the address selectable when copying fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error('Permission denied')),
      },
    });
  });
  await page.goto('/contact');
  const copy = page.getByRole('button', { name: 'Copy email address' });
  const status = page.getByRole('status');

  await copy.click();
  await expect(status).toHaveText(
    'Couldn’t copy. Select hello@opendataensemble.org above to copy it yourself.',
  );
  await expect(
    page.getByText('Opens a message to hello@opendataensemble.org'),
  ).toBeVisible();

  await page.getByRole('radio', { name: 'Security' }).click();
  await copy.click();
  await expect(status).toHaveText(
    'Couldn’t copy. Select security@opendataensemble.org above to copy it yourself.',
  );
  await expect(
    page.getByText('Opens a message to security@opendataensemble.org'),
  ).toBeVisible();
});

const pages = [
  { name: 'About', path: '/about', heading: /Open tools for data/ },
  { name: 'Community', path: '/community', heading: /Good things happen/ },
  { name: 'Contact', path: '/contact', heading: /How to\s*reach us\./ },
  { name: 'Field stories', path: '/stories', heading: /Field\s*stories\./ },
];

test('404 page offers helpful recovery links', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole('heading', { level: 1, name: 'This page is not here.' }),
  ).toBeVisible();

  const main = page.getByRole('main');

  await expect(
    main.getByRole('link', { name: 'Back to the home page' }),
  ).toHaveAttribute('href', '/');

  await expect(
    main.getByRole('link', { name: 'Documentation' }),
  ).toHaveAttribute('href', 'https://docs.opendataensemble.org/docs');
  await expect(
    main.getByRole('link', { name: 'Documentation' }),
  ).toHaveAttribute('target', '_blank');
  await expect(
    main.getByRole('link', { name: 'Documentation' }),
  ).toHaveAttribute('rel', 'noreferrer');

  await expect(main.getByRole('link', { name: 'Downloads' })).toHaveAttribute(
    'href',
    'https://docs.opendataensemble.org/downloads',
  );
  await expect(main.getByRole('link', { name: 'Downloads' })).toHaveAttribute(
    'target',
    '_blank',
  );
  await expect(main.getByRole('link', { name: 'Downloads' })).toHaveAttribute(
    'rel',
    'noreferrer',
  );

  await expect(main.getByRole('link', { name: 'Community' })).toHaveAttribute(
    'href',
    '/community/',
  );
  const forum = main.getByRole('link', { name: 'Forum', exact: true });
  await expect(forum).toHaveAttribute('href', FORUM);
  await expect(forum).toHaveAttribute('target', '_blank');
  await expect(forum).toHaveAttribute('rel', 'noreferrer');
  await expect(main.getByRole('link', { name: 'Contact' })).toHaveAttribute(
    'href',
    '/contact/',
  );
});

test('each page has its own title and heading', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const { name, path, heading } of pages) {
    await page.goto(path);
    await expect(page).toHaveTitle(`${name} · ODE`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  }
  expect(errors).toEqual([]);
});

test('top navigation and footer reach every page', async ({ page }) => {
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const footer = page.getByRole('contentinfo');
  await page.goto('/');
  await navigation
    .getByRole('link', { name: 'Community', exact: true })
    .click();
  await expect(page).toHaveURL(at('/community'));
  await expect(
    navigation.getByRole('link', { name: 'Community', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  for (const { name, path } of pages) {
    await page.goto('/');
    await footer.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(at(path));
  }
});

for (const width of [1440, 390]) {
  test(`field story is clearly illustrative and reachable by keyboard at ${width}px`, async ({
    page,
  }) => {
    const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`${basePath}/`);
    const teaser = page.getByRole('region', {
      name: 'Touch grass. Capture what you find.',
    });
    await expect(teaser).toContainText('Conservation · Illustrative scenario');
    await expect(teaser).toContainText('A trail beyond the signal');
    const illustration = teaser.locator('img');
    await illustration.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        illustration.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
    await expect(illustration).toHaveAttribute('alt', '');
    await page.evaluate(() => document.fonts.ready);
    mkdirSync(screenshotDirectory, { recursive: true });
    await teaser.screenshot({
      path: `${screenshotDirectory}/field-story-teaser-${width}.png`,
    });

    const read = teaser.getByRole('link', { name: 'Read the field story' });
    await expect(read).toHaveAttribute('href', `${basePath}/stories/`);
    await read.focus();
    await read.press('Enter');
    await expect(page).toHaveURL(at(`${basePath}/stories`));
    const story = page.getByRole('article', {
      name: 'A trail beyond the signal',
    });
    await expect(story).toContainText('Conservation · Illustrative scenario');
    await expect(story).toContainText(
      'This is an illustrative workflow, not a report from an actual deployment.',
    );
    for (const heading of [
      'Before heading out',
      'Collect where the work happens',
      'Reconnect when you can',
    ]) {
      await expect(story.getByRole('heading', { name: heading })).toBeVisible();
    }
    const offline = story.getByRole('link', {
      name: 'Read the Working Offline guide',
    });
    const design = story.getByRole('link', {
      name: 'Read the Form Design guide',
    });
    for (const [link, path] of [
      [offline, '/using/working-offline'],
      [design, '/guides/form-design'],
    ] as const) {
      await expect(link).toHaveAttribute('href', `${DOCS}${path}`);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noreferrer');
    }
    await offline.focus();
    await page.keyboard.press('Tab');
    await expect(design).toBeFocused();
    await page.evaluate(() => document.fonts.ready);
    await design.evaluate((link) => link.blur());
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({
      path: `${screenshotDirectory}/field-story-page-${width}.png`,
      fullPage: true,
    });
  });
}

for (const width of [1440, 390]) {
  test(`home fieldwork categories, workflow tabs and Kampala teaser remain available at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    const purpose = page.getByRole('region', {
      name: 'Made for many kinds of fieldwork',
    });
    for (const category of [
      'Conservation',
      'Public health',
      'Communities',
      'Research',
    ]) {
      await expect(purpose).toContainText(category);
    }
    for (const tab of [/Collect$/, /Synchronize$/, /Explore$/]) {
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.getByRole('tab', { name: tab })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    }
    await page.getByRole('link', { name: 'See how the day went' }).click();
    await expect(page).toHaveURL(at('/community/kampala-2026'));
  });
}

test('community page links to the Kampala 2026 event story', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/community');
  const events = page.getByRole('region', { name: /Where the ensemble/ });
  await expect(events).toContainText('ODE Community Days');
  await expect(events).toContainText('Groundbreaker Talents');
  await events.getByRole('link', { name: 'Read the event story' }).click();
  await expect(page).toHaveURL(at('/community/kampala-2026'));
  await expect(page).toHaveTitle('ODE Community Days, Kampala 2026 · ODE');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /ODE Community Days\s*Kampala 2026\./,
  );
  await expect(
    page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Community', exact: true }),
  ).toHaveAttribute('aria-current', 'true');
  await expect(
    page.getByRole('link', { name: /Visit Groundbreaker Talents/ }),
  ).toHaveAttribute('href', 'https://groundbreaker.org/');

  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 30));
    }
  });
  await page.waitForLoadState('networkidle');
  const broken = await page.locator('main img').evaluateAll((images) =>
    images
      .filter((image) => {
        const img = image as HTMLImageElement;
        return !img.complete || img.naturalWidth === 0 || !img.alt;
      })
      .map((image) => (image as HTMLImageElement).currentSrc),
  );
  expect(broken).toEqual([]);
  expect(errors).toEqual([]);
});

test('community photo wall filters, switches layout, and opens the viewer', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/community#photo-wall');
  const wall = page.getByRole('region', { name: /The whole day/ });
  const prints = wall.locator('.wall-prints > li');

  await expect(prints).toHaveCount(12);
  await wall.getByRole('button', { name: /Show all 55 photos/ }).click();
  await expect(prints).toHaveCount(55);

  await wall.getByRole('button', { name: /The ODE Lab/ }).click();
  await expect(prints).toHaveCount(12);
  await expect(
    wall.getByRole('button', { name: /The ODE Lab/ }),
  ).toHaveAttribute('aria-pressed', 'true');

  await wall.getByRole('button', { name: 'Contact sheet' }).click();
  await expect(wall.getByRole('button', { name: 'Shuffle' })).toBeDisabled();
  await expect(prints.first()).toContainText('07');

  const opener = wall.getByRole('button', { name: /^Open photo 1 of 12/ });
  await opener.click();
  const viewer = page.getByRole('dialog', { name: /ODE Community Days/ });
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('.viewer-count')).toHaveText('01 / 12');
  await page.keyboard.press('ArrowRight');
  await expect(viewer.locator('.viewer-count')).toHaveText('02 / 12');
  await page.keyboard.press('End');
  await expect(viewer.locator('.viewer-count')).toHaveText('12 / 12');
  await page.keyboard.press('ArrowRight');
  await expect(viewer.locator('.viewer-count')).toHaveText('01 / 12');
  await viewer.getByRole('button', { name: /^Photo 5:/ }).click();
  await expect(viewer.locator('.viewer-count')).toHaveText('05 / 12');
  await viewer.getByRole('button', { name: 'Zoom' }).click();
  await expect(viewer.locator('.viewer-stage')).toHaveClass(/is-zoomed/);
  await expect
    .poll(() =>
      viewer
        .locator('.viewer-image')
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await expect(viewer).not.toBeVisible();
  await expect(opener).toBeFocused();
  expect(errors).toEqual([]);
});

test('community photo wall announces displayed and filtered counts', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/community#photo-wall');

  const wall = page.getByRole('region', { name: /The whole day/ });
  const prints = wall.locator('.wall-prints > li');
  const status = wall.locator('[aria-live="polite"]');
  const filters = wall
    .getByRole('group', { name: 'Moments of the day' })
    .getByRole('button');

  const all = filters.first();

  const readCount = async (filter: typeof all) => {
    const count = Number(await filter.locator('em').textContent());
    expect(Number.isInteger(count)).toBe(true);
    expect(count).toBeGreaterThan(0);
    return count;
  };

  const expectAnnouncement = async (
    total: number,
    displayed: number,
    context = '',
    layout = 'scattered',
  ) => {
    await expect(prints).toHaveCount(displayed);

    const count =
      displayed < total ? `${displayed} of ${total}` : `${displayed}`;
    const noun = total === 1 ? 'photo' : 'photos';

    await expect(status).toHaveText(
      `Showing ${count} ${noun}${context}, ${layout}.`,
    );
  };

  const total = await readCount(all);

  await expect(status).toHaveCount(1);
  await expectAnnouncement(total, Math.min(total, 12));

  const filterCount = await filters.count();
  expect(filterCount).toBeGreaterThan(1);

  for (let index = 1; index < filterCount; index += 1) {
    const filter = filters.nth(index);
    const count = await readCount(filter);
    const label = (await filter.locator('span').innerText())
      .replace(/\s*\d+\s*$/, '')
      .trim();

    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await expectAnnouncement(count, Math.min(count, 12), ` from ${label}`);
  }

  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expectAnnouncement(total, Math.min(total, 12));

  await wall.getByRole('button', { name: 'Contact sheet' }).click();
  await expectAnnouncement(
    total,
    Math.min(total, 12),
    '',
    'as a contact sheet',
  );

  await wall.getByRole('button', { name: /^Show all/ }).click();
  await expectAnnouncement(total, total, '', 'as a contact sheet');

  await wall.getByRole('button', { name: 'Scatter', exact: true }).click();
  await expectAnnouncement(total, total);
});

for (const width of [1440, 375]) {
  test(`Kampala Community Voices video is accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });

    // Verify the integration without depending on external video playback.
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<html><body><button>Play video</button></body></html>',
      }),
    );

    await page.goto('/community/kampala-2026');

    const section = page.getByRole('region', {
      name: /Hear from the community/,
    });

    await expect(section).toBeVisible();

    const player = section.locator(
      'iframe[title="ODE Community Days Kampala 2026 - Community Voices"]',
    );

    await expect(player).toHaveCount(1);
    await expect(player).toBeVisible();
    await expect(player).toHaveAttribute('loading', 'lazy');
    await expect(player).toHaveAttribute('allowfullscreen', '');

    const src = await player.getAttribute('src');
    expect(src).not.toBeNull();

    const videoUrl = new URL(src!);

    expect(videoUrl.origin).toBe('https://www.youtube-nocookie.com');
    expect(videoUrl.pathname).toBe('/embed/MUEUKIXG1KY');
    expect(videoUrl.searchParams.get('autoplay')).toBe('0');

    await player.scrollIntoViewIfNeeded();

    const bounds = await player.boundingBox();
    expect(bounds).not.toBeNull();

    if (!bounds) {
      throw new Error('Video player has no visible bounds');
    }

    expect(bounds.width).toBeGreaterThan(0);
    expect(bounds.height).toBeGreaterThan(0);
    expect(bounds.x).toBeGreaterThanOrEqual(-1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    expect(bounds.width / bounds.height).toBeCloseTo(16 / 9, 1);

    const fallback = section.getByRole('link', {
      name: /Watch the Kampala 2026 video on YouTube/,
    });

    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=MUEUKIXG1KY',
    );

    await fallback.focus();
    await expect(fallback).toBeFocused();

    const playButton = player.contentFrame().getByRole('button', {
      name: 'Play video',
    });

    await playButton.focus();
    await expect(playButton).toBeFocused();

    // Preserve the existing gallery and its photo-wall navigation.
    const gallery = page.getByRole('region', { name: /Moments/ });

    await expect(
      gallery.getByRole('button', { name: /^Open photo/ }),
    ).toHaveCount(11);

    await expect(
      gallery.getByRole('link', { name: /See all 55 photos/ }),
    ).toHaveAttribute('href', '/community/#photo-wall');
  });
}

test('event gallery photos open in the viewer', async ({ page }) => {
  await page.goto('/community/kampala-2026');
  const gallery = page.getByRole('region', { name: /Moments/ });
  await gallery.getByRole('button', { name: /^Open photo 3 of 11/ }).click();
  const viewer = page.getByRole('dialog');
  await expect(viewer.locator('.viewer-count')).toHaveText('03 / 11');
  await viewer.getByRole('button', { name: 'Close photo viewer' }).click();
  await expect(viewer).not.toBeVisible();
  await expect(
    gallery.getByRole('link', { name: /See all 55 photos/ }),
  ).toHaveAttribute('href', '/community/#photo-wall');
});

test('mobile navigation is usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation).not.toBeVisible();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(navigation).toBeVisible();
  await navigation
    .getByRole('link', { name: 'Community', exact: true })
    .click();
  await expect(navigation).not.toBeVisible();
  await expect(page).toHaveURL(/\/community\/?$/);
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(screenshotDirectory, { recursive: true });
  await page.screenshot({
    path: `${screenshotDirectory}/mobile.png`,
    fullPage: true,
  });
});

test('mobile navigation supports keyboard opening and dismissal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const toggle = page.locator('#menu-toggle');
  const navigation = page.locator('#main-navigation');
  const community = navigation.getByRole('link', {
    name: 'Community',
    exact: true,
  });

  async function expectMenu(open: boolean) {
    await expect(toggle).toHaveAttribute('aria-expanded', String(open));
    await expect(toggle).toHaveAccessibleName(
      open ? 'Close menu' : 'Open menu',
    );

    if (open) {
      await expect(navigation).toBeVisible();
    } else {
      await expect(navigation).toBeHidden();
    }
  }

  async function tabToToggle() {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      await page.keyboard.press('Tab');

      if (
        await toggle.evaluate((element) => document.activeElement === element)
      ) {
        break;
      }
    }

    await expect(toggle).toBeFocused();
  }

  await expectMenu(false);
  await expect(toggle).toHaveAttribute('aria-controls', 'main-navigation');

  // Open with the keyboard and move directly to the first menu link.
  await tabToToggle();
  await page.keyboard.press('Enter');
  await expectMenu(true);
  await expect(community).toBeFocused();

  // Tab continues through the visible menu links.
  await page.keyboard.press('Tab');
  await expect(
    navigation.getByRole('link', { name: 'Overview', exact: true }),
  ).toBeFocused();

  // Escape from a link dismisses the menu and restores focus.
  await page.keyboard.press('Escape');
  await expectMenu(false);
  await expect(toggle).toBeFocused();

  // Space also opens the native button.
  await page.keyboard.press('Space');
  await expectMenu(true);
  await expect(community).toBeFocused();

  // Escape must work while focus is on the toggle itself.
  await tabToToggle();
  await page.keyboard.press('Escape');
  await expectMenu(false);
  await expect(toggle).toBeFocused();

  // Following an internal link retains normal navigation behaviour.
  await page.keyboard.press('Enter');
  await expectMenu(true);
  await expect(community).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(at('/community'));
  await expectMenu(false);

  // Desktop navigation remains available without the mobile toggle.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(navigation).toBeVisible();
  await expect(toggle).toBeHidden();

  await community.focus();
  await page.keyboard.press('Escape');
  await expect(community).toBeFocused();
  await expect(navigation).toBeVisible();
});

test('layouts do not overflow at phone, tablet, or desktop widths', async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const path of [
    '/',
    ...pages.map((entry) => entry.path),
    '/community/kampala-2026',
    '/this-page-does-not-exist',
  ]) {
    for (const width of [320, 375, 390, 680, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.content,
        `Horizontal overflow on ${path} at ${width}px`,
      ).toBeLessThanOrEqual(dimensions.width);
    }
  }
});

test('robots and sitemap expose the public site routes', async ({
  request,
}) => {
  const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, '');

  const robotsResponse = await request.get(`${basePath}/robots.txt`);
  expect(robotsResponse.ok()).toBeTruthy();

  const robots = await robotsResponse.text();
  expect(robots).toContain('User-Agent: *');
  expect(robots).toContain('Allow: /');
  expect(robots).toContain(`Sitemap: ${PUBLIC_SITE_URL}/sitemap.xml`);

  const sitemapResponse = await request.get(`${basePath}/sitemap.xml`);
  expect(sitemapResponse.ok()).toBeTruthy();

  const sitemap = await sitemapResponse.text();
  const expectedUrls = [
    `${PUBLIC_SITE_URL}/`,
    `${PUBLIC_SITE_URL}/about/`,
    `${PUBLIC_SITE_URL}/community/`,
    `${PUBLIC_SITE_URL}/community/testing/`,
    `${PUBLIC_SITE_URL}/community/kampala-2026/`,
    `${PUBLIC_SITE_URL}/stories/`,
    `${PUBLIC_SITE_URL}/contact/`,
  ];

  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  expect(urls).toEqual(expectedUrls);
});

const socialPreviewPages = [
  {
    path: '/stories/',
    title: 'Field stories',
    description:
      'An illustrative conservation story showing how Formulus and Synkronus support offline field data collection.',
  },
  {
    path: '/',
    title: 'ODE · Open Data Ensemble',
    description:
      'Collect observations offline, sync them when a connection returns, and keep the data on infrastructure you control.',
  },
  {
    path: '/about/',
    title: 'About · ODE',
    description:
      'Open Data Ensemble is a collection of open-source and offline-first tools for collecting, syncing and working with field data.',
  },
  {
    path: '/community/',
    title: 'Community · ODE',
    description:
      'Write code, improve the docs, test the apps, or help on the forum.',
  },
  {
    path: '/contact/',
    title: 'Contact · ODE',
    description:
      'Ask questions on the ODE community forum, report bugs on GitHub, or write to us for a general inquiry or a private security report.',
  },
  {
    path: '/community/kampala-2026/',
    title: 'ODE Community Days, Kampala 2026',
    description:
      'On 16 September 2026, ODE and Groundbreaker Talents spent a day at the National ICT Innovation Hub in Kampala learning the ODE tools, building in groups, and sharing the results.',
  },
];

for (const preview of socialPreviewPages) {
  test(`social preview metadata matches ${preview.path}`, async ({ page }) => {
    await page.goto(preview.path);

    const og = (property: string) =>
      page.locator(`meta[property="og:${property}"]`);
    const twitter = (name: string) =>
      page.locator(`meta[name="twitter:${name}"]`);

    const imageUrl = `${PUBLIC_SITE_URL}/brand/og.png`;
    const imageAlt =
      'Open Data Ensemble — Open-source field data tools. Good data. From the field. Offline.';

    for (const meta of [og, twitter]) {
      await expect(meta('title')).toHaveAttribute('content', preview.title);
      await expect(meta('description')).toHaveAttribute(
        'content',
        preview.description,
      );
      await expect(meta('image')).toHaveAttribute('content', imageUrl);
      await expect(meta('image:alt')).toHaveAttribute('content', imageAlt);
      await expect(meta('image:width')).toHaveAttribute('content', '1200');
      await expect(meta('image:height')).toHaveAttribute('content', '630');
    }

    await expect(og('type')).toHaveAttribute('content', 'website');
    await expect(twitter('card')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
  });
}

test('social previews share the static branded image', async ({ request }) => {
  const response = await request.get('/brand/og.png');
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('image/png');
  const image = await response.body();
  expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(image.readUInt32BE(16)).toBe(1200);
  expect(image.readUInt32BE(20)).toBe(630);
  expect(image.length).toBeLessThan(300_000);
});

test('favicon and touch icons export at their advertised URLs', async ({
  page,
  request,
}) => {
  const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
  const icons = [
    {
      rel: 'icon',
      file: 'favicon.ico',
      type: 'image/x-icon',
      sizes: '16x16 32x32 48x48',
    },
    {
      rel: 'apple-touch-icon',
      file: 'apple-touch-icon.png',
      type: 'image/png',
      sizes: '180x180',
    },
  ];

  for (const path of ['/', '/about/']) {
    await page.goto(`${basePath}${path}`);
    for (const icon of icons) {
      const link = page.locator(`link[rel="${icon.rel}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute('type', icon.type);
      await expect(link).toHaveAttribute('sizes', icon.sizes);
      const url = new URL((await link.getAttribute('href'))!, page.url());
      expect(url.origin).toBe(new URL(page.url()).origin);
      expect(url.pathname).toBe(`${basePath}/${icon.file}`);

      const response = await request.get(url.toString());
      expect(response.ok()).toBeTruthy();
      const body = await response.body();
      expect(body.length).toBeLessThan(32_000);
      if (icon.rel === 'icon') {
        expect(body.subarray(0, 4).toString('hex')).toBe('00000100');
        const count = body.readUInt16LE(4);
        expect(count).toBe(3);
        const sizes = Array.from({ length: count }, (_, index) => {
          const offset = 6 + index * 16;
          const width = body[offset] || 256;
          const height = body[offset + 1] || 256;
          expect(
            body.readUInt32LE(offset + 12) + body.readUInt32LE(offset + 8),
          ).toBeLessThanOrEqual(body.length);
          return `${width}x${height}`;
        });
        expect(sizes).toEqual(['16x16', '32x32', '48x48']);
      } else {
        expect(response.headers()['content-type']).toContain('image/png');
        expect(body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        expect(body.readUInt32BE(16)).toBe(180);
        expect(body.readUInt32BE(20)).toBe(180);
      }

      const decoded = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return { width: image.naturalWidth, height: image.naturalHeight };
      }, url.toString());
      expect(decoded).toEqual(
        icon.rel === 'icon'
          ? { width: 48, height: 48 }
          : { width: 180, height: 180 },
      );
    }
  }
});

test('testimonial dialog traps focus, locks scrolling, and restores its opener', async ({
  page,
}) => {
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Share Your Experience' });
  const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
  await opener.click();
  await expect(dialog).toBeVisible();
  expect(
    await dialog.evaluate(
      (element) =>
        element instanceof HTMLDialogElement &&
        element.open &&
        element.matches(':modal'),
    ),
  ).toBe(true);
  const close = dialog.getByRole('button', { name: 'Close form' });
  const submit = dialog.getByRole('button', { name: 'Submit Testimonial' });
  await expect(close).toBeFocused();
  // Chromium may visit browser chrome at a boundary (activeElement is body).
  // No background page control may receive focus, and traversal returns inside.
  const traverse = async (key: string) => {
    await page.keyboard.press(key);
    if (await page.evaluate(() => document.activeElement === document.body)) {
      await page.keyboard.press(key);
    }
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  };
  await traverse('Shift+Tab');
  await expect(submit).toBeFocused();
  await traverse('Tab');
  await expect(close).toBeFocused();
  for (let index = 0; index < 12; index++) {
    await traverse('Tab');
  }
  await opener.evaluate((element) => element.focus());
  expect(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement),
    ),
  ).toBe(true);
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.mouse.move(5, 5);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  for (const name of ['Close form', 'Cancel']) {
    await opener.click();
    await dialog.getByRole('button', { name, exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
  }
  await opener.click();
  await dialog.getByRole('heading').click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test('testimonial dialog preserves validation, submission, and persistence', async ({
  page,
}) => {
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Share Your Experience' });
  const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
  await opener.click();
  await dialog.getByRole('button', { name: 'Submit Testimonial' }).click();
  for (const message of [
    'Name is required',
    'Email is required',
    'Quote is required',
  ]) {
    await expect(dialog.getByText(message, { exact: true })).toBeVisible();
  }
  await dialog.getByLabel('Name', { exact: false }).fill(' Ada Okello ');
  await dialog.getByLabel('Email').fill('ada@example.org');
  const quote = dialog.getByLabel('Your Experience');
  await quote.fill('x'.repeat(501));
  await expect(quote).toHaveValue('x'.repeat(500));
  await quote.fill(' Reliable observations from our field team. ');
  await dialog.getByRole('button', { name: 'Submit Testimonial' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  const card = page
    .locator('.testimonial-card')
    .filter({ hasText: 'Ada Okello' })
    .first();
  await expect(card).toContainText(
    'Reliable observations from our field team.',
  );
  await expect(card).toContainText('Team Member');
  await expect(card).toContainText('Community');
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('ode-testimonials') || '[]').at(-1),
      ),
    )
    .toMatchObject({
      name: 'Ada Okello',
      role: 'Team Member',
      company: 'Community',
      quote: 'Reliable observations from our field team.',
      avatarUrl: '/brand/avatar.png',
    });
  await page.reload();
  await expect(card).toContainText(
    'Reliable observations from our field team.',
  );
});

for (const width of [1440, 390]) {
  test(`testimonial validation associates errors and supports keyboard correction at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    const opener = page.getByRole('button', { name: 'Share Your Experience' });
    await opener.focus();
    await opener.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
    const name = dialog.getByLabel('Name', { exact: false });
    const email = dialog.getByLabel('Email');
    const quote = dialog.getByLabel('Your Experience');
    const submit = dialog.getByRole('button', { name: 'Submit Testimonial' });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });

    await expect(
      dialog.getByRole('button', { name: 'Close form' }),
    ).toBeFocused();
    for (const field of [
      dialog.locator('input[type="file"]'),
      name,
      email,
      dialog.getByLabel('Role', { exact: true }),
      dialog.getByLabel('Organization'),
      quote,
      cancel,
      submit,
    ]) {
      await page.keyboard.press('Tab');
      await expect(field).toBeFocused();
    }
    await submit.press('Enter');
    await expect(name).toBeFocused();

    for (const [field, id, message] of [
      [name, 'testimonial-name-error', 'Name is required'],
      [email, 'testimonial-email-error', 'Email is required'],
      [quote, 'testimonial-quote-error', 'Quote is required'],
    ] as const) {
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toHaveAttribute('aria-describedby', id);
      await expect(field).toHaveAccessibleDescription(message);
      await expect(dialog.locator(`#${id}`)).toHaveAttribute('role', 'alert');
      await expect(dialog.locator(`#${id}`)).toHaveText(message);
    }

    await name.fill(' ');
    await expect(name).toHaveAccessibleDescription('Name is required');
    await name.fill('Test contributor');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await expect(name).not.toHaveAttribute('aria-describedby', /.+/);
    await expect(name).toHaveAccessibleDescription('');
    await expect(name).toBeFocused();
    await expect(email).toHaveAccessibleDescription('Email is required');
    await expect(quote).toHaveAccessibleDescription('Quote is required');

    await page.keyboard.press('Tab');
    await expect(email).toBeFocused();
    await email.fill('invalid-email');
    await email.press('Enter');
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription('Invalid email format');
    await expect(email).toHaveAttribute(
      'aria-describedby',
      'testimonial-email-error',
    );
    await email.fill('contributor@example.org');
    await expect(email).toHaveAttribute('aria-invalid', 'false');
    await expect(email).not.toHaveAttribute('aria-describedby', /.+/);
    await expect(quote).toHaveAccessibleDescription('Quote is required');

    for (const field of [
      dialog.getByLabel('Role', { exact: true }),
      dialog.getByLabel('Organization'),
      quote,
      cancel,
      submit,
    ]) {
      await page.keyboard.press('Tab');
      await expect(field).toBeFocused();
    }
    await submit.press('Enter');
    await expect(quote).toBeFocused();
    await quote.fill(
      'A fictional submission for accessibility regression testing.',
    );
    await expect(quote).toHaveAttribute('aria-invalid', 'false');
    await expect(quote).not.toHaveAttribute('aria-describedby', /.+/);
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(submit).toBeFocused();
    await submit.press('Enter');
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
    await expect(page.locator('.testimonial-card').first()).toContainText(
      'Test contributor',
    );
  });
}

test('testimonial form rejects unsupported image formats', async ({ page }) => {
  await page.goto('/');

  await page
    .getByRole('button', {
      name: 'Share Your Experience',
    })
    .click();

  const dialog = page.getByRole('dialog', {
    name: 'Share Your Experience',
  });

  // Create a small GIF image
  const gif = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    'base64',
  );

  // Simulate uploading a GIF
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'avatar.gif',
    mimeType: 'image/gif',
    buffer: gif,
  });

  // Verify that the validation error appears
  await expect(
    dialog.getByText('Only PNG and JPG images are allowed'),
  ).toBeVisible();

  // Verify that no image preview appears
  await expect(
    dialog.getByRole('img', { name: 'Profile preview' }),
  ).not.toBeVisible();
});

test('testimonial form rejects images larger than 5 MB', async ({ page }) => {
  await page.goto('/');

  await page
    .getByRole('button', {
      name: 'Share Your Experience',
    })
    .click();

  const dialog = page.getByRole('dialog', {
    name: 'Share Your Experience',
  });

  // Create a file exceeding the limit by one byte
  const oversizedPhoto = Buffer.alloc(5 * 1024 * 1024 + 1);

  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: oversizedPhoto,
  });

  await expect(dialog.getByText('File size must be 5MB or less')).toBeVisible();
  await expect(dialog.locator('input[type="file"]')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(
    dialog.locator('input[type="file"]'),
  ).toHaveAccessibleDescription('File size must be 5MB or less');

  await expect(
    dialog.getByRole('img', { name: 'Profile preview' }),
  ).not.toBeVisible();
});

test('testimonial form clears photo errors after selecting a valid JPEG', async ({
  page,
}) => {
  await page.goto('/');

  await page
    .getByRole('button', {
      name: 'Share Your Experience',
    })
    .click();

  const dialog = page.getByRole('dialog', {
    name: 'Share Your Experience',
  });

  const input = dialog.locator('input[type="file"]');

  // Upload an unsupported GIF
  const gif = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    'base64',
  );

  await input.setInputFiles({
    name: 'avatar.gif',
    mimeType: 'image/gif',
    buffer: gif,
  });

  const error = dialog.getByText('Only PNG and JPG images are allowed');

  await expect(error).toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAttribute(
    'aria-describedby',
    'testimonial-photo-error',
  );
  await expect(input).toHaveAccessibleDescription(
    'Only PNG and JPG images are allowed',
  );
  await expect(error).toHaveAttribute('role', 'alert');
  await dialog.getByRole('button', { name: 'Submit Testimonial' }).click();
  await expect(input).toHaveAccessibleDescription(
    'Only PNG and JPG images are allowed',
  );
  const name = dialog.getByLabel('Name', { exact: false });
  await expect(input).toBeFocused();

  // Generate a small valid JPEG
  const jpeg = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;

    return canvas.toDataURL('image/jpeg').split(',')[1];
  });

  // Replace the invalid file with a valid JPEG
  await input.setInputFiles({
    name: 'avatar.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(jpeg, 'base64'),
  });

  // Verify that the error disappears
  await expect(error).not.toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await expect(input).not.toHaveAttribute('aria-describedby', /.+/);
  await expect(input).toHaveAccessibleDescription('');
  await expect(name).toHaveAccessibleDescription('Name is required');
  await expect(input).toBeFocused();

  // Verify that the JPEG preview appears
  await expect(
    dialog.getByRole('img', { name: 'Profile preview' }),
  ).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
});

test('an invalid replacement clears the previous testimonial photo', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Share Your Experience' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
  const input = dialog.locator('input[type="file"]');
  const preview = dialog.getByRole('img', { name: 'Profile preview' });
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFOsAAAAASUVORK5CYII=',
    'base64',
  );

  await input.setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(preview).toBeVisible();

  await input.setInputFiles({
    name: 'avatar.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
      'base64',
    ),
  });
  await expect(
    dialog.getByText('Only PNG and JPG images are allowed'),
  ).toBeVisible();
  await expect(preview).not.toBeVisible();
  await expect(input).toHaveValue('');
});

test('testimonial form accepts a PNG exactly 5 MB in size', async ({
  page,
}) => {
  await page.goto('/');

  await page
    .getByRole('button', {
      name: 'Share Your Experience',
    })
    .click();

  const dialog = page.getByRole('dialog', {
    name: 'Share Your Experience',
  });

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFOsAAAAASUVORK5CYII=',
    'base64',
  );

  const photo = Buffer.alloc(5 * 1024 * 1024);
  png.copy(photo);

  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: photo,
  });

  await expect(
    dialog.getByText('File size must be 5MB or less'),
  ).not.toBeVisible();

  await expect(
    dialog.getByRole('img', { name: 'Profile preview' }),
  ).toHaveAttribute('src', /^data:image\/png;base64,/);
});

test('testimonial dialog keeps optional details and uploaded photo', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Share Your Experience' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
  await dialog.getByLabel('Name', { exact: false }).fill('Grace Nakiyemba');
  await dialog.getByLabel('Email').fill('grace@example.org');
  await dialog.getByLabel('Role', { exact: true }).fill('Field Researcher');
  await dialog.getByLabel('Organization').fill('Field Team');
  await dialog
    .getByLabel('Your Experience')
    .fill('Collecting observations offline.');
  const photo = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFOsAAAAASUVORK5CYII=',
    'base64',
  );
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: photo,
  });
  await expect(
    dialog.getByRole('img', { name: 'Profile preview' }),
  ).toHaveAttribute('src', /^data:image\/png;base64,/);
  await dialog.getByRole('button', { name: 'Submit Testimonial' }).click();
  await expect(dialog).not.toBeVisible();
  const card = page
    .locator('.testimonial-card')
    .filter({ hasText: 'Grace Nakiyemba' })
    .first();
  await expect(card).toContainText('Field Researcher');
  await expect(card).toContainText('Field Team');
  await expect(card).toContainText('Collecting observations offline.');
  await expect(card.locator('img')).toHaveAttribute(
    'src',
    `data:image/png;base64,${photo.toString('base64')}`,
  );
});

test('old documentation links forward to the docs subdomain', async ({
  page,
}) => {
  await page.route('https://docs.opendataensemble.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: 'docs' }),
  );

  for (const [path, target] of [
    [
      '/docs/legal/formulus-privacy-policy/',
      'https://docs.opendataensemble.org/docs/legal/formulus-privacy-policy/',
    ],
    [
      '/docs/getting-started/architecture-overview/?a=1#top',
      'https://docs.opendataensemble.org/docs/getting-started/architecture-overview/?a=1#top',
    ],
    ['/downloads/', 'https://docs.opendataensemble.org/downloads/'],
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(target);
  }
});

const releaseApi =
  'https://api.github.com/repos/OpenDataEnsemble/ode/releases/latest';
const microsoftInstaller =
  'https://get.microsoft.com/installer/download/9NJW9HTGLJHX?referrer=appbadge';

test('Desktop downloads use official Windows and notarized Mac installers', async ({
  page,
}) => {
  const name = 'ode-desktop-darwin-universal-1.5.0-notarized.dmg';
  const macUrl = `https://github.com/OpenDataEnsemble/ode/releases/download/v1.5.0/${name}`;
  await page.route(releaseApi, (route) =>
    route.fulfill({
      json: {
        tag_name: 'v1.5.0',
        draft: false,
        prerelease: false,
        assets: [{ name, browser_download_url: macUrl }],
      },
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.goto('/#desktop-downloads');
  const section = page.getByRole('region', { name: 'Download ODE Desktop' });
  await expect(
    section.getByRole('link', { name: 'Download for Windows' }),
  ).toHaveAttribute('href', microsoftInstaller);
  await expect(
    section.getByRole('link', { name: 'Download for Mac' }),
  ).toHaveAttribute('href', macUrl);
});

test('an ad-hoc Mac DMG is never promoted as a trusted download', async ({
  page,
}) => {
  const name = 'ode-desktop-darwin-universal-1.5.0.dmg';
  await page.route(releaseApi, (route) =>
    route.fulfill({
      json: {
        tag_name: 'v1.5.0',
        assets: [
          {
            name,
            browser_download_url: `https://github.com/OpenDataEnsemble/ode/releases/download/v1.5.0/${name}`,
          },
        ],
      },
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.goto('/');
  const section = page.getByRole('region', { name: 'Download ODE Desktop' });
  await expect(section.getByRole('status')).toContainText(
    'not available for the latest stable release yet',
  );
  await expect(
    section.getByRole('link', { name: 'Download for Mac' }),
  ).toHaveCount(0);
  await expect(
    section.getByRole('link', { name: 'Download for Windows' }),
  ).toHaveAttribute('href', microsoftInstaller);
});

test('Windows remains downloadable when the release API fails', async ({
  page,
}) => {
  await page.route(releaseApi, (route) =>
    route.fulfill({
      status: 403,
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.goto('/');
  const section = page.getByRole('region', { name: 'Download ODE Desktop' });
  await expect(section.getByRole('status')).toContainText(
    'Unable to check the Mac download.',
  );
  await expect(
    section.getByRole('link', { name: 'Download for Windows' }),
  ).toHaveAttribute('href', microsoftInstaller);
});

for (const width of [390, 1440]) {
  test(`documentation volunteers can open beginner tasks by keyboard at ${width}px`, async ({
    page,
    context,
  }) => {
    // Verify the destination still works when GitHub returns no matching tasks.
    await context.route(
      'https://github.com/OpenDataEnsemble/ode/issues?*',
      (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<h1>No matching issues</h1>',
        }),
    );
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/community#get-involved');
    const contributions = page.getByRole('region', {
      name: /More than one way/,
    });
    const documentation = contributions.getByRole('link', {
      name: /Documentation good first issues/,
    });
    await expect(documentation).toContainText('Make the docs clearer');
    await expect(documentation).toContainText(
      'If none fits, suggest an improvement in a new issue.',
    );
    const href = (await documentation.getAttribute('href'))!;
    const destination = new URL(href);
    expect(destination.origin).toBe('https://github.com');
    expect(destination.pathname).toBe('/OpenDataEnsemble/ode/issues');
    expect(destination.searchParams.get('q')).toBe(
      'is:issue is:open label:documentation label:"good first issue"',
    );
    await expect(documentation).toHaveAttribute('target', '_blank');
    await expect(documentation).toHaveAttribute('rel', 'noreferrer');
    const website = contributions.locator(
      `a[href^="${GITHUB_WEBSITE_ISSUES}"]`,
    );
    await expect(website).toHaveCount(1);
    await expect(website).not.toHaveAttribute('href', href);
    await documentation.focus();
    await page.keyboard.press('Tab');
    await expect(
      contributions.getByRole('link', { name: /Find a testing round/ }),
    ).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(documentation).toBeFocused();
    const popupPromise = page.waitForEvent('popup');
    await documentation.press('Enter');
    const popup = await popupPromise;
    await expect(popup).toHaveURL(href);
    await expect(
      popup.getByRole('heading', { name: 'No matching issues' }),
    ).toBeVisible();
    await popup.close();
    await expect(documentation).toBeVisible();
  });
}

for (const width of [1440, 390]) {
  test(`testimonial rejects malformed email addresses at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Share Your Experience' }).click();

    const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
    const email = dialog.getByLabel('Email');
    const submit = dialog.getByRole('button', { name: 'Submit Testimonial' });

    await dialog.getByLabel('Name', { exact: false }).fill('Test contributor');
    await dialog.getByLabel('Your Experience').fill('Test-only submission.');

    for (const address of [
      'user@-example.com',
      'user@example-.com',
      'user@example..com',
      'invalid-email',
    ]) {
      await email.fill(address);
      await submit.click();

      await expect(dialog).toBeVisible();
      await expect(email).toBeFocused();
      await expect(email).toHaveAttribute('aria-invalid', 'true');
      await expect(email).toHaveAccessibleDescription('Invalid email format');
      await expect(page.locator('.testimonial-card')).toHaveCount(0);
    }

    await email.fill('user@example.org');
    await expect(email).toHaveAttribute('aria-invalid', 'false');
    await expect(email).toHaveAccessibleDescription('');

    await submit.click();
    await expect(dialog).not.toBeVisible();
  });

  test(`testimonial invalid photo blocks submission and can be removed at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Share Your Experience' }).click();

    const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
    const input = dialog.locator('input[type="file"]');
    const upload = dialog.locator('.photo-upload-label');
    const submit = dialog.getByRole('button', { name: 'Submit Testimonial' });
    const name = dialog.getByLabel('Name', { exact: false });

    await expect(
      dialog.getByRole('button', { name: 'Close form' }),
    ).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await expect(upload).toHaveCSS('outline-style', 'solid');

    await input.setInputFiles({
      name: 'invalid.gif',
      mimeType: 'image/gif',
      buffer: Buffer.from(
        'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
        'base64',
      ),
    });

    // The photo precedes the other invalid fields in form order.
    await submit.click();
    await expect(input).toBeFocused();
    await expect(name).toHaveAccessibleDescription('Name is required');

    await name.fill('Test contributor');
    await dialog.getByLabel('Email').fill('user@example.org');
    await dialog.getByLabel('Your Experience').fill('Test-only submission.');

    // An invalid optional photo must still block submission.
    await submit.click();
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    await expect(input).toHaveAccessibleDescription(
      'Only PNG and JPG images are allowed',
    );
    await expect(page.locator('.testimonial-card')).toHaveCount(0);

    // Explicit removal allows submission without a photo.
    await page.keyboard.press('Tab');
    const remove = dialog.getByRole('button', { name: 'Remove photo' });
    await expect(remove).toBeFocused();
    await remove.press('Enter');

    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(input).toHaveAccessibleDescription('');
    await expect(remove).toHaveCount(0);

    await submit.click();
    await expect(dialog).not.toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(() =>
          JSON.parse(localStorage.getItem('ode-testimonials') || '[]'),
        ),
      )
      .toMatchObject([
        {
          name: 'Test contributor',
          avatarUrl: '/brand/avatar.png',
        },
      ]);
  });

  test(`testimonial invalid photo can be replaced before submission at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Share Your Experience' }).click();

    const dialog = page.getByRole('dialog', { name: 'Share Your Experience' });
    const input = dialog.locator('input[type="file"]');
    const submit = dialog.getByRole('button', { name: 'Submit Testimonial' });

    await dialog.getByLabel('Name', { exact: false }).fill('Test contributor');
    await dialog.getByLabel('Email').fill('user@example.org');
    await dialog.getByLabel('Your Experience').fill('Test-only submission.');

    await input.setInputFiles({
      name: 'oversized.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
    });

    await submit.click();
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    await expect(input).toHaveAccessibleDescription(
      'File size must be 5MB or less',
    );

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFOsAAAAASUVORK5CYII=',
      'base64',
    );

    await input.setInputFiles({
      name: 'avatar.png',
      mimeType: 'image/png',
      buffer: png,
    });

    await expect(
      dialog.getByRole('img', { name: 'Profile preview' }),
    ).toHaveAttribute('src', /^data:image\/png;base64,/);

    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(input).toHaveAccessibleDescription('');
    await expect(submit).toBeEnabled();

    await submit.click();
    await expect(dialog).not.toBeVisible();

    await expect(page.locator('.testimonial-avatar').first()).toHaveAttribute(
      'src',
      `data:image/png;base64,${png.toString('base64')}`,
    );
  });
}
