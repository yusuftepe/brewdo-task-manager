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

test('personal work can finish before the rest of the team', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Merhaba, Selin!')).toBeVisible();
    await page.getByRole('link', { name: /Kayıt akışı/ }).click();
    await expect(page.locator('article:target')).toContainText('Kayıt akışı');

    const filter = page.getByRole('checkbox', { name: 'Sadece benimkiler' });
    await filter.check();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.locator('.task-count:visible')).toHaveText(['0', '1', '1']);
    await expect(page.getByText('Bekleyen işin yok.')).toBeVisible();
    await page.getByRole('button', { name: /Tamamla/ }).click();

    await expect(page.locator('.welcome')).toContainText('Eline sağlık, Selin!');
    await expect(page.locator('.task-count:visible')).toHaveText(['0', '0', '2']);
    await expect(page.locator('.progress')).toContainText('3 / 6');
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '3');
    await filter.uncheck();
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.locator('.task-count:visible')).toHaveText(['2', '1', '3']);
});

test('the greeting follows the next assigned task on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/');
    await page.getByRole('article').filter({ hasText: 'Kayıt akışı' }).getByText('Geri').click();
    await expect(page.locator('.welcome')).toContainText('Buradan başlayabilirsin');
    await page.getByRole('link', { name: /Kayıt akışı/ }).click();
    await expect(page.locator('article:target')).toBeInViewport();
    await page.locator('article:target').getByText('Başla').click();
    await expect(page.locator('.welcome')).toContainText('Kaldığın yerden devam et');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('coffee illustrations follow a task forward and back with motion reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const task = page.getByRole('article').filter({ hasText: 'Bildirim tercihleri' });
    await expect(task.getByRole('button', { name: 'Başla' }).locator('.coffee')).toBeVisible();
    await task.getByRole('button', { name: 'Başla' }).click();
    await expect(task.getByRole('button', { name: 'Tamamla' }).locator('.coffee-drop')).toBeVisible();
    await task.getByRole('button', { name: 'Tamamla' }).click();
    await expect(task.locator('.coffee-steam')).toBeVisible();
    expect(await page.locator('.coffee-flight').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(task.locator('.coffee-steam')).toHaveCSS('animation-name', 'none');
    await task.getByRole('button', { name: /Geri/ }).click();
    await expect(task.locator('.coffee-drop')).toBeVisible();
    await expect(task.locator('.coffee-steam')).toHaveCount(0);
});

test('starting brews coffee, completing pours it, and undo cancels the animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const flight = page.locator('.coffee-flight');
    const task = page.getByRole('article').filter({ hasText: 'Bildirim tercihleri' });
    const playing = (selector: string) => flight.locator(selector).evaluateAll(nodes =>
        nodes.filter(node => node.getAnimations().length).length);
    await task.getByRole('button', { name: 'Başla' }).click();
    expect(await playing('.flight-bean')).toBe(5);
    expect(await playing('.flight-drip')).toBe(4);
    expect(await playing('.flight-stream')).toBe(0);
    await task.getByRole('button', { name: 'Tamamla' }).click();
    expect(await playing('.flight-bean')).toBe(0);
    expect(await playing('.flight-pitcher, .flight-stream, .flight-steam')).toBe(3);
    await task.getByRole('button', { name: /Geri/ }).click();
    expect(await playing('.flight-serve, .flight-brew')).toBe(0);
    await expect(flight).toHaveCSS('opacity', '0');
});

test('dropping directly into Done pours into the cup and restores the task icon', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const task = page.getByRole('article').filter({ hasText: 'Bildirim tercihleri' });
    await task.dragTo(page.locator('[data-status=DONE]'));
    await expect(page.locator('.flight-serve')).toHaveCSS('opacity', '1');
    await expect(page.locator('.flight-brew')).toHaveCSS('opacity', '0');
    await expect(page.locator('.coffee-flight')).toHaveCSS('opacity', '0');
    await expect(task.locator('.coffee')).toHaveCSS('opacity', '1');
    await expect.poll(() => page.locator('.coffee-flight').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});
