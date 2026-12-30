import { test, expect } from '@playwright/test';

test('create, assign, move, edit and delete a task', async ({ page }) => {
    await page.goto('/');
    await page.getByText('+ Görev ekle').click();
    await page.getByLabel('Görev başlığı').fill('Planlama');
    await page.getByLabel('Sorumlu').selectOption({ label: 'Can Deniz' });
    await page.getByLabel('Son tarih').fill('2031-02-15');
    await page.getByText('Kaydet').click();
    const card = page.getByRole('article').filter({ hasText: 'Planlama' });
    await expect(card).toContainText('Can Deniz');
    await expect(card.locator('time')).toHaveAttribute('datetime', '2031-02-15');
    await card.getByText('Başla').click();
    await expect(page.locator('[data-status=IN_PROGRESS]')).toContainText('Planlama');
    await card.getByText('Düzenle').click();
    await page.getByLabel('Görev başlığı').fill('Planlama toplantısı');
    await page.getByText('Kaydet').click();
    await expect(card).toContainText('Planlama toplantısı');
    await card.getByText('Düzenle').click();
    page.once('dialog', dialog => dialog.accept());
    await page.getByText('Sil', { exact: true }).click();
    await expect(card).toHaveCount(0);
});

test('drag to another column and reset the sample board', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Bildirim tercihleri').dragTo(page.locator('[data-status=DONE]'));
    await expect(page.locator('[data-status=DONE]')).toContainText('Bildirim tercihleri');
    await page.getByText('Demoyu sıfırla').click();
    await expect(page.locator('[data-status=TODO]')).toContainText('Bildirim tercihleri');
});

test('phone viewport keeps the form usable and supports keyboard dismissal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.getByText('+ Görev ekle').click();
    await expect(page.getByRole('dialog')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
});
