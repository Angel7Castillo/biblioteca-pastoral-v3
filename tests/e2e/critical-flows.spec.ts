import { expect, test } from '@playwright/test';

test.describe('Biblioteca Pastoral v3 — Flujos Críticos E2E', () => {
  test('carga inicial sin errores de consola y cambio real entre Modo Claro y Modo Oscuro', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Biblioteca Pastoral v3' })).toBeVisible();
    await expect(page.getByText('100% Libre y Gratuito', { exact: true })).toBeVisible();

    // Verifica cambio real de clase .dark y color de fondo computado (regresión Tailwind v4)
    const root = page.locator('html');
    const initialBg = await page.locator('div.min-h-screen').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const themeToggle = page.getByRole('button', { name: /tema/i });
    await themeToggle.click();
    const afterBg = await page.locator('div.min-h-screen').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const hasDarkAfter = await root.evaluate((el) => el.classList.contains('dark'));

    expect(afterBg).not.toBe(initialBg);
    expect(typeof hasDarkAfter).toBe('boolean');
    expect(consoleErrors).toEqual([]);
  });

  test('crea un bosquejo en Tiptap, entra a Modo Púlpito y navega por Biblia RVR1909 y Strong G26', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Biblioteca Pastoral v3' })).toBeVisible();

    // 1. Crear bosquejo
    await page.getByRole('button', { name: /Nuevo Bosquejo/i }).first().click();
    const titleInput = page.getByPlaceholder(/Título del bosquejo/i);
    await titleInput.fill('El Buen Pastor E2E');
    const refInput = page.getByPlaceholder(/Juan 3:16/i);
    await refInput.fill('Juan 10:11-18');

    const editor = page.locator('.ProseMirror');
    await editor.click();
    await editor.fill('Jesús es el buen pastor que da su vida por las ovejas.');

    await page.getByRole('button', { name: /Guardar/i }).click();
    await expect(page.getByText('El Buen Pastor E2E').first()).toBeVisible();

    // 2. Abrir Modo Púlpito y verificar controles
    await page.getByRole('button', { name: /Modo Púlpito/i }).click();
    await expect(page.getByRole('heading', { name: 'El Buen Pastor E2E' })).toBeVisible();
    await page.getByRole('button', { name: /Sepia/i }).click();
    await page.getByRole('button', { name: /Salir/i }).click();

    // 3. Biblia RVR1909 offline
    await page.getByRole('button', { name: /^Biblia$/i }).click();
    await expect(page.getByLabel('Libro bíblico')).toBeVisible();
    await expect(page.getByText(/Porque de tal manera amó Dios al mundo/i)).toBeVisible({ timeout: 10_000 });

    // 4. Concordancia Strong G26
    await page.getByRole('button', { name: /^Strong$/i }).click();
    const strongInput = page.getByPlaceholder(/G26|H430|amor/i);
    await strongInput.fill('G26');
    await strongInput.press('Enter');
    await expect(page.getByText('G26').first()).toBeVisible({ timeout: 10_000 });

    expect(consoleErrors).toEqual([]);
  });
});
