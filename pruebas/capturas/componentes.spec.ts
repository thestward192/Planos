import { expect, type Page, test } from '@playwright/test';

async function abrir(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errores.push(m.text()); });
  await page.goto('/componentes');
  await expect(page.getByRole('heading', { name: 'Componentes' })).toBeVisible({ timeout: 15_000 });
  return errores;
}

/** Nada se sale de la pantalla y todo lo que se toca mide 44 px (los campos y el interruptor, con su fila). */
async function revisarTamanos(page: Page) {
  const malos = await page.evaluate(() => {
    const raiz = document.documentElement;
    const lista = raiz.scrollWidth > raiz.clientWidth ? ['la página se sale a lo ancho'] : [];
    for (const e of document.querySelectorAll('button, [role=slider], input')) {
      const zona = e.closest('label') ?? (e.matches('input') ? e.parentElement : e) ?? e;
      const alto = (e.parentElement?.closest('[data-orientation=horizontal][data-slot=riel]') ?? zona).getBoundingClientRect().height;
      if (alto < 43.9) lista.push(`${e.getAttribute('aria-label') ?? e.textContent}: ${String(alto)}`);
    }
    return lista;
  });
  expect(malos).toEqual([]);
}

test('oscuro en computadora, con teclado', async ({ page }) => {
  const errores = await abrir(page);
  await revisarTamanos(page);

  const lista = page.getByRole('group', { name: 'Mesa', exact: true });
  const campo = lista.getByRole('textbox', { name: 'Diámetro (m)' });
  const deslizador = lista.getByRole('slider', { name: 'Diámetro' });

  // Escribir con coma o punto, límites, texto inválido y Esc.
  await campo.focus();
  await page.keyboard.type('1,8');
  await page.keyboard.press('Enter');
  await expect(deslizador).toHaveAttribute('aria-valuenow', '1.8');
  await campo.fill('2.25');
  await page.keyboard.press('Tab');
  await expect(campo).toHaveValue('2,25');
  await expect(deslizador).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(campo).toHaveValue('2,3');
  await campo.fill('9');
  await page.keyboard.press('Enter');
  await expect(campo).toHaveValue('3');
  await expect(lista.getByText('Lo máximo es 3 m')).toBeVisible();
  await campo.fill('hola');
  await page.keyboard.press('Enter');
  await expect(campo).toHaveValue('3');
  await campo.fill('1');
  await page.keyboard.press('Escape');
  await expect(campo).toHaveValue('3');

  // Cantidad: el botón conserva el foco al llegar al límite.
  const mas = lista.getByRole('button', { name: 'Agregar: Sillas' });
  await mas.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter');
  await expect(lista.getByRole('textbox', { name: 'Sillas' })).toHaveValue('12');
  await expect(mas).toBeFocused();

  // Interruptor y segmentado.
  const cordon = lista.getByRole('switch', { name: 'Cordón en el mantel' });
  await cordon.focus();
  await page.keyboard.press('Space');
  await expect(cordon).not.toBeChecked();
  const panel = page.getByRole('radiogroup', { name: 'Panel' });
  await panel.getByRole('radio', { name: 'Editar' }).focus();
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await expect(panel.getByRole('radio', { name: 'Resumen' })).toBeChecked();

  // Hoja modal: Esc la cierra y el foco vuelve a donde estaba.
  const abrirHoja = page.getByRole('button', { name: 'Abrir hoja' });
  await abrirHoja.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Mesa redonda' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(abrirHoja).toBeFocused();

  // Menú con flechas y clic derecho.
  await page.getByRole('button', { name: 'Más opciones' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Duplicar' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Bloquear' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(lista.getByRole('switch', { name: 'Bloqueada' })).toBeChecked();
  await page.getByRole('group', { name: 'Área con menú' }).click({ button: 'right' });
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Duplicar' })).toBeFocused();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/componentes-oscuro.png', fullPage: true });
  expect(errores).toEqual([]);
});

test.describe('tablet', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('claro a 768 px, con el dedo o el mouse', async ({ page }) => {
    const errores = await abrir(page);
    await page.getByRole('radio', { name: 'Claro' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Componentes' })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
    await revisarTamanos(page);

    // Hoja de tres alturas: con flechas y arrastrando la agarradera.
    const agarre = page.getByRole('slider', { name: 'Altura de Panel de tablet' });
    await agarre.focus();
    await page.keyboard.press('ArrowUp');
    await expect(agarre).toHaveAttribute('aria-valuetext', 'Completa');
    await page.waitForTimeout(400);
    await arrastrar(page, agarre, 330);
    await expect(agarre).toHaveAttribute('aria-valuetext', 'Asomada');
    await page.waitForTimeout(400);
    await agarre.click();
    await expect(agarre).toHaveAttribute('aria-valuetext', 'Media');

    // La hoja modal se cierra al arrastrarla.
    await page.getByRole('button', { name: 'Abrir hoja' }).click();
    const hoja = page.getByRole('dialog', { name: 'Mesa redonda' });
    await page.waitForTimeout(450);
    await arrastrar(page, hoja.getByRole('heading'), 20);
    await expect(hoja).toBeVisible();
    await page.waitForTimeout(400);
    await arrastrar(page, hoja.getByRole('heading'), 200);
    await expect(hoja).toHaveCount(0);

    // Aviso con Deshacer.
    await page.getByRole('button', { name: 'Eliminar' }).click();
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.getByText('Mesa 4 recuperada').first()).toBeVisible();
    await page.getByRole('button', { name: 'Eliminar' }).click();
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'capturas/componentes-claro.png', fullPage: true });
    expect(errores).toEqual([]);
  });
});

/** Baja despacio, para probar la distancia y no el impulso. */
async function arrastrar(page: Page, desde: ReturnType<Page['locator']>, baja: number) {
  await desde.scrollIntoViewIfNeeded();
  const caja = await desde.boundingBox();
  if (!caja) throw new Error('No está a la vista');
  const x = caja.x + caja.width / 2;
  const y = caja.y + caja.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + baja, { steps: 10 });
  await page.waitForTimeout(120);
  await page.mouse.up();
}
