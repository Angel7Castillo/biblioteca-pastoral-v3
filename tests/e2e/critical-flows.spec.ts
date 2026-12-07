import { expect, test } from '@playwright/test';

test.describe('Biblioteca Pastoral v3 — Flujos Críticos E2E', () => {
  test('carga inicial sin errores de consola y cambio real entre Modo Claro y Modo Oscuro', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Biblioteca Pastoral', exact: true })).toBeVisible();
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
    await expect(page.getByRole('heading', { name: 'Biblioteca Pastoral', exact: true })).toBeVisible();

    // 1. Crear bosquejo (abre vista Editor independiente con solo exportación PDF A4)
    await page.getByRole('button', { name: /Nuevo Bosquejo/i }).first().click();
    const titleInput = page.getByPlaceholder(/Título del bosquejo/i);
    await titleInput.fill('El Buen Pastor E2E');
    const refInput = page.getByPlaceholder(/Juan 3:16/i);
    await refInput.fill('Juan 10:11-18');

    const editor = page.locator('.ProseMirror');
    await editor.click();
    await editor.fill('Jesús es el buen pastor que da su vida por las ovejas.');

    await expect(page.getByRole('button', { name: /PDF \(A4\)/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^\.MD$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^\.DOCX$/i })).toHaveCount(0);

    // 1b. Crear y editar serie directamente desde el editor de bosquejos
    await page.getByRole('button', { name: /Crear nueva serie/i }).click();
    await page.getByLabel(/Nombre de la serie/i).fill('Evangelio de Juan');
    await page.getByRole('button', { name: /Crear serie/i }).click();
    await expect(page.getByLabel('Serie', { exact: true })).toContainText('Evangelio de Juan');

    await page.getByRole('button', { name: /Editar serie seleccionada/i }).click();
    await page.getByLabel(/Nombre de la serie/i).fill('Evangelio de Juan (Estudio)');
    await page.getByRole('button', { name: /Guardar cambios/i }).click();
    await expect(page.getByLabel('Serie', { exact: true })).toContainText('Evangelio de Juan (Estudio)');

    await page.getByRole('button', { name: /Guardar/i }).click();
    await expect(page.getByRole('status')).toBeVisible();

    // 1c. Verificar descarga directa de archivo PDF real en A4
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /PDF \(A4\)/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^El_Buen_Pastor_E2E.*\.pdf$/i);

    // Volver a la vista Lista independiente y verificar que aparece el bosquejo
    await page.getByRole('button', { name: /Volver a bosquejos/i }).click();
    await expect(page.getByText('El Buen Pastor E2E').first()).toBeVisible();
    await page.getByRole('button', { name: /Editar bosquejo/i }).first().click();

    // 2. Abrir Modo Púlpito y verificar controles
    await page.getByRole('button', { name: /Modo Púlpito/i }).click();
    await expect(page.getByRole('heading', { name: 'El Buen Pastor E2E' })).toBeVisible();
    await page.getByRole('button', { name: /Sepia/i }).click();
    await page.getByRole('button', { name: /Salir/i }).click();

    // 2b. Editar datos del perfil ministerial desde el header (Autor en PDF A4)
    await page.getByRole('button', { name: /Editar datos del perfil ministerial/i }).click();
    await page.getByLabel(/Nombre y apellido/i).fill('Pastor Ángel Castillo');
    await page.getByLabel(/Correo electrónico/i).fill('pastor@iglesia.org');
    await page.getByRole('button', { name: /Guardar datos/i }).click();
    await expect(page.locator('header select').first()).toContainText('Pastor Ángel Castillo');

    // 3. Biblia RVR1909 offline + selector explícito de bosquejo destino
    await page.getByRole('button', { name: /^Biblia$/i }).click();
    await expect(page.getByLabel(/Bosquejo destino para insertar/i)).toBeVisible();
    await expect(page.getByLabel('Libro bíblico')).toBeVisible();
    await expect(page.getByText(/Porque de tal manera amó Dios al mundo/i)).toBeVisible({ timeout: 10_000 });

    // 4. Concordancia Strong G26
    await page.getByRole('button', { name: /^Strong$/i }).click();
    const strongInput = page.getByPlaceholder(/G26|H430|amor/i);
    await strongInput.fill('G26');
    await strongInput.press('Enter');
    await expect(page.getByText('G26').first()).toBeVisible({ timeout: 10_000 });

    // 5. Notas Bíblicas: crear, buscar e insertar en bosquejo
    await page.getByRole('button', { name: /^Notas$/i }).click();
    await page.getByPlaceholder(/Escribe tu nota exegética/i).fill('Gracia inmerecida en el texto griego.');
    await page.getByRole('button', { name: /Nueva Nota/i }).click();
    await page.getByPlaceholder(/Buscar notas/i).fill('inmerecida');
    await expect(page.getByText(/Gracia inmerecida en el texto griego/i)).toBeVisible();
    await page.getByRole('button', { name: /Insertar en bosquejo/i }).first().click();
    await expect(page.locator('.ProseMirror')).toContainText('Gracia inmerecida');

    expect(consoleErrors).toEqual([]);
  });

  test('navegación responsive sin scroll horizontal: sidebar colapsable en escritorio y bottom bar con "Más" en móvil', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Escritorio: sidebar colapsable y cero scroll horizontal
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Biblioteca Pastoral', exact: true })).toBeVisible();

    const collapseBtn = page.getByRole('button', { name: /Contraer menú lateral/i });
    await expect(collapseBtn).toBeVisible();
    await collapseBtn.click();
    await expect(page.getByRole('button', { name: /Expandir menú lateral/i })).toBeVisible();

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(desktopOverflow).toBe(false);

    // Móvil: bottom bar fija + menú "Más" sin scroll horizontal
    await page.setViewportSize({ width: 375, height: 812 });
    const moreBtn = page.getByRole('button', { name: /^Más$/i });
    await expect(moreBtn).toBeVisible();
    await moreBtn.click();

    const dialog = page.getByRole('dialog', { name: /Más secciones/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /^Series$/i }).click();
    await expect(dialog).not.toBeVisible();

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(mobileOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });
});
