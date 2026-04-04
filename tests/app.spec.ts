import { test, expect } from '@playwright/test';

test.describe('Daily Entry Page', () => {
  test('renders with default values', async ({ page }) => {
    await page.goto('/');

    // Date is visible and readable
    await expect(page.locator('text=Cumartesi').or(page.locator('text=Pazar').or(page.locator('text=Pazartesi').or(page.locator('text=Salı').or(page.locator('text=Çarşamba').or(page.locator('text=Perşembe').or(page.locator('text=Cuma')))))))).toBeVisible();

    // Default times 08:00 and 18:00
    await expect(page.locator('button:has-text("08:00")')).toBeVisible();
    await expect(page.locator('button:has-text("18:00")')).toBeVisible();

    // Location SSH selected by default
    await expect(page.locator('button:has-text("SSH")')).toBeVisible();
    await expect(page.locator('button:has-text("Dış Saha")')).toBeVisible();

    // Kilometre section
    await expect(page.locator('text=Kilometre')).toBeVisible();

    // Kaydet button
    await expect(page.locator('button:has-text("Kaydet")')).toBeVisible();
  });

  test('day status badge is visible', async ({ page }) => {
    await page.goto('/');
    // Should show one of: İş Günü, Hafta Sonu, or a holiday name
    const badge = page.locator('text=İş Günü').or(page.locator('text=Hafta Sonu'));
    await expect(badge).toBeVisible();
  });

  test('time picker opens as bottom sheet', async ({ page }) => {
    await page.goto('/');
    await page.locator('button:has-text("08:00")').click();

    // Bottom sheet should appear with title
    await expect(page.locator('text=Başlangıç').last()).toBeVisible();
    await expect(page.locator('text=Tamam')).toBeVisible();

    // Should have time options with only :00 and :30
    await expect(page.locator('button:has-text("07:00")')).toBeVisible();
    await expect(page.locator('button:has-text("07:30")')).toBeVisible();

    // No :15 or :45 options
    await expect(page.locator('button:has-text("07:15")')).not.toBeVisible();
    await expect(page.locator('button:has-text("07:45")')).not.toBeVisible();
  });

  test('time picker selects time and closes', async ({ page }) => {
    await page.goto('/');
    await page.locator('button:has-text("08:00")').click();
    await page.locator('button:has-text("06:30")').click();

    // Sheet should close and new time shown
    await expect(page.locator('button:has-text("06:30")').first()).toBeVisible();
    await expect(page.locator('text=Tamam')).not.toBeVisible();
  });

  test('location toggle shows custom input', async ({ page }) => {
    await page.goto('/');
    await page.locator('button:has-text("Dış Saha")').click();

    // Custom location input should appear
    await expect(page.locator('input[placeholder*="Konum"]')).toBeVisible();
  });

  test('navigate between days', async ({ page }) => {
    await page.goto('/');
    const dateText = await page.locator('.text-lg.font-bold').textContent();

    // Click next day
    await page.locator('button:has(svg.lucide-chevron-right)').first().click();
    const newDateText = await page.locator('.text-lg.font-bold').textContent();

    expect(newDateText).not.toBe(dateText);
  });

  test('overtime summary appears when times set', async ({ page }) => {
    await page.goto('/');
    // Default times are 08:00-18:00, check for summary
    await expect(page.locator('text=Toplam Çalışma')).toBeVisible();
    await expect(page.getByText('Fazla Mesai', { exact: true })).toBeVisible();
  });
});

test.describe('Calendar Page', () => {
  test('renders calendar grid', async ({ page }) => {
    await page.goto('/calendar');

    // Month name visible
    await expect(page.locator('h1')).toBeVisible();

    // Day headers
    await expect(page.locator('text=Pzt')).toBeVisible();
    await expect(page.locator('text=Cum')).toBeVisible();
    await expect(page.locator('text=Paz')).toBeVisible();

    // Summary cards
    await expect(page.locator('text=Toplam Fazla Mesai')).toBeVisible();
    await expect(page.locator('text=Toplam Kilometre')).toBeVisible();
  });

  test('month navigation works', async ({ page }) => {
    await page.goto('/calendar');
    const monthText = await page.locator('h1').textContent();

    await page.locator('button:has(svg.lucide-chevron-left)').first().click();
    const newMonthText = await page.locator('h1').textContent();

    expect(newMonthText).not.toBe(monthText);
  });

  test('weekend days are styled differently', async ({ page }) => {
    await page.goto('/calendar');
    // Cmt and Paz headers should have holiday color
    const cmtHeader = page.locator('text=Cmt');
    await expect(cmtHeader).toHaveClass(/text-holiday/);
  });

  test('clicking a day navigates to daily entry', async ({ page }) => {
    await page.goto('/calendar');
    // Click on day 1
    const dayButton = page.locator('button:has-text("1")').first();
    await dayButton.click();

    // Should navigate to daily entry
    await expect(page).toHaveURL(/\?date=/);
    await expect(page.locator('text=Çalışma Saatleri')).toBeVisible();
  });
});

test.describe('Report Page', () => {
  test('renders report page', async ({ page }) => {
    await page.goto('/report');

    // Header
    await expect(page.locator('h1')).toBeVisible();

    // Summary cards
    await expect(page.locator('text=Fazla Mesai').first()).toBeVisible();
    await expect(page.locator('text=Kilometre').first()).toBeVisible();

    // Export buttons
    await expect(page.locator('button:has-text("PDF İndir")')).toBeVisible();
    await expect(page.locator('button:has-text("Excel İndir")')).toBeVisible();
  });

  test('table columns do not overflow', async ({ page }) => {
    await page.goto('/report');

    const table = page.locator('table');
    if (await table.isVisible()) {
      const tableBox = await table.boundingBox();
      // Table should not extend beyond viewport
      expect(tableBox!.width).toBeLessThanOrEqual(375);
    }
  });
});

test.describe('Holiday Settings Page', () => {
  test('renders holiday list', async ({ page }) => {
    await page.goto('/holidays');

    // Title
    await expect(page.locator('text=Tatil Ayarları')).toBeVisible();

    // Built-in holidays
    await expect(page.locator('text=Resmi Tatiller')).toBeVisible();
    await expect(page.locator('text=Yılbaşı')).toBeVisible();

    // Custom holidays section
    await expect(page.locator('text=Özel Tatiller')).toBeVisible();
  });

  test('backup section is visible', async ({ page }) => {
    await page.goto('/holidays');
    await page.evaluate(() => window.scrollTo(0, 99999));

    await expect(page.locator('text=Yedekleme')).toBeVisible();
    await expect(page.getByRole('button', { name: /iCloud/ })).toBeVisible();
  });

  test('notification section is visible', async ({ page }) => {
    await page.goto('/holidays');
    await page.evaluate(() => window.scrollTo(0, 99999));

    await expect(page.getByRole('heading', { name: 'Bildirimler' })).toBeVisible();
  });

  test('reminder interval buttons work', async ({ page }) => {
    await page.goto('/holidays');
    await page.evaluate(() => window.scrollTo(0, 99999));

    const btn12 = page.locator('button:has-text("12 saat")');
    await btn12.click();

    // Should be selected (primary color)
    await expect(btn12).toHaveClass(/bg-primary/);
  });
});

test.describe('Navigation', () => {
  test('bottom nav is always visible', async ({ page }) => {
    await page.goto('/');
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();

    // 4 tabs
    await expect(page.locator('nav button')).toHaveCount(4);
    await expect(page.locator('text=Günlük')).toBeVisible();
    await expect(page.locator('text=Takvim')).toBeVisible();
    await expect(page.locator('text=Rapor')).toBeVisible();
    await expect(page.locator('text=Tatiller')).toBeVisible();
  });

  test('active tab is highlighted', async ({ page }) => {
    await page.goto('/');
    // Günlük should be active (primary color)
    const dailyTab = page.locator('nav button:has-text("Günlük")');
    await expect(dailyTab).toHaveClass(/text-primary/);
  });

  test('tabs navigate correctly', async ({ page }) => {
    await page.goto('/');

    await page.locator('nav button:has-text("Takvim")').click();
    await expect(page).toHaveURL('/calendar');

    await page.locator('nav button:has-text("Rapor")').click();
    await expect(page).toHaveURL('/report');

    await page.locator('nav button:has-text("Tatiller")').click();
    await expect(page).toHaveURL('/holidays');

    await page.locator('nav button:has-text("Günlük")').click();
    await expect(page).toHaveURL('/');
  });
});

test.describe('Visual Layout', () => {
  test('no horizontal overflow on any page', async ({ page }) => {
    const pages = ['/', '/calendar', '/report', '/holidays'];

    for (const url of pages) {
      await page.goto(url);
      const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
      expect(bodyWidth).toBeLessThanOrEqual(375);
    }
  });

  test('backup banner does not overlap content', async ({ page }) => {
    await page.goto('/');

    const banner = page.locator('text=yedekleme').first();
    const nav = page.locator('nav');

    if (await banner.isVisible()) {
      const bannerBox = await banner.boundingBox();
      const navBox = await nav.boundingBox();

      // Banner should be above the nav
      expect(bannerBox!.y + bannerBox!.height).toBeLessThanOrEqual(navBox!.y + 5);
    }
  });

  test('content is not cut off at bottom', async ({ page }) => {
    await page.goto('/');

    // Kaydet button should be fully visible when scrolled
    await page.evaluate(() => window.scrollTo(0, 99999));
    const kaydet = page.locator('button:has-text("Kaydet")');
    await expect(kaydet).toBeVisible();
    const box = await kaydet.boundingBox();
    // Bottom of button should be above the backup banner/nav area
    expect(box!.y + box!.height).toBeLessThan(750);
  });
});
