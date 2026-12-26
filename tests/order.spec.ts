import { expect, test, type Page } from '@playwright/test';

type Field = 'region' | 'value' | 'net';
type Move = [field: Field, oldIndex: number, targetIndex: number];
type Point = { x: number; y: number };
const initial: Field[] = ['region', 'value', 'net'];
const regionLast: Field[] = ['value', 'net', 'region'];

const header = (page: Page, field: Field) =>
  page.locator(`[role="columnheader"][data-field="${field}"]`);

async function expectOrder(page: Page, fields: Field[], moves: Move[]) {
  // Check what the user sees as well as the API. A style-only swap or a stale body must fail.
  await expect.poll(() => page.evaluate(() => {
    const { api, events } = window.contract;
    const readFields = (selector: string) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector), (el) => el.dataset.field);
    return {
      headers: readFields('[role="columnheader"][data-field]'),
      cells: readFields('.MuiDataGrid-row[data-id="1"] [role="gridcell"][data-field]'),
      model: api.getVisibleColumns().map((column) => column.field),
      changes: events.order.map(({ column, oldIndex, targetIndex }) =>
        [column.field, oldIndex, targetIndex]),
      sort: api.getSortModel(),
      sortEvents: events.sort.length,
    };
  })).toEqual({ headers: fields, cells: fields, model: fields, changes: moves, sort: [], sortEvents: 0 });
}

async function mount(page: Page, query = '') {
  await page.goto('/tests/grid.html' + query);
  await page.waitForFunction(() => Boolean(window.contract?.api?.getVisibleColumns));
  await expectOrder(page, initial, []);
}

test('public setColumnIndex commits one move and ignores a repeated target', async ({ page }) => {
  await mount(page);
  await page.evaluate(() => window.contract.api.setColumnIndex('region', 2, true));
  await expectOrder(page, regionLast, [['region', 0, 2]]);
  await page.evaluate(() => window.contract.api.setColumnIndex('region', 2, true));
  await expectOrder(page, regionLast, [['region', 0, 2]]);
});

async function settle(page: Page) {
  await page.evaluate(() => new Promise<void>((done) =>
    requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function dragRegion(page: Page, touch: boolean, release: 'net' | 'outside' | 'origin') {
  const source = await header(page, 'region').boundingBox();
  const target = await header(page, 'net').boundingBox();
  const grid = await page.locator('.MuiDataGrid-root').boundingBox();
  if (!source || !target || !grid) throw new Error('Expected all three columns in the viewport');

  // Choose positions clear of the column menu, sort control and resize handle.
  const start = { x: source.x + 24, y: source.y + source.height / 2 };
  const end = { x: target.x + target.width * 0.8, y: start.y };
  const outside = { x: end.x, y: grid.y + grid.height + 32 };
  const path = async (move: (point: Point) => Promise<void>) => {
    await move(end);
    await settle(page);
    if (release === 'outside') await move(outside);
    if (release === 'origin') await move(start);
    await settle(page);
  };

  if (touch) {
    // Playwright's touchscreen API only exposes tap. Use Chromium input events for a held drag.
    const session = await page.context().newCDPSession(page);
    let previous = start;
    try {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      // The gesture recognizer starts a touch drag after a 300 ms long press.
      await page.waitForTimeout(390);
      await path(async (point) => {
        const steps = point === outside ? 1 : 12;
        for (let i = 1; i <= steps; i += 1) {
          const x = previous.x + ((point.x - previous.x) * i) / steps;
          const y = previous.y + ((point.y - previous.y) * i) / steps;
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
        }
        previous = point;
      });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await session.detach();
    }
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    try {
      await path(({ x, y }) => page.mouse.move(x, y, { steps: 16 }));
    } finally {
      await page.mouse.up();
    }
  }
  await settle(page);
  await expect(page).toHaveURL(/\/tests\/grid\.html/);
}

test('drag across two columns emits one order change without sorting', async ({ page, isMobile }) => {
  await mount(page);
  await dragRegion(page, isMobile, 'net');
  await expectOrder(page, regionLast, [['region', 0, 2]]);
});

test('dragging back to the original position emits no change', async ({ page, isMobile }) => {
  await mount(page);
  await dragRegion(page, isMobile, 'origin');
  await expectOrder(page, initial, []);
});

test('release outside restores the original order by default', async ({ page, isMobile }) => {
  await mount(page);
  await dragRegion(page, isMobile, 'outside');
  await expectOrder(page, initial, []);
});

test('keepColumnPositionIfDraggedOutside commits the last in-grid position', async ({ page, isMobile }) => {
  await mount(page, '?keep');
  await dragRegion(page, isMobile, 'outside');
  await expectOrder(page, regionLast, [['region', 0, 2]]);
});

test('disableColumnReorder blocks pointer and keyboard moves', async ({ page, isMobile }) => {
  await mount(page, '?locked');
  await dragRegion(page, isMobile, 'net');
  await expectOrder(page, initial, []);
  await header(page, 'region').press('Alt+ArrowRight');
  await settle(page);
  await expectOrder(page, initial, []);
});

test('disableReorder locks only the marked source column', async ({ page, isMobile }) => {
  await mount(page, '?fixed');
  await dragRegion(page, isMobile, 'net');
  await expectOrder(page, initial, []);
  await header(page, 'region').press('Alt+ArrowRight');
  await settle(page);
  await expectOrder(page, initial, []);
  await header(page, 'value').press('Alt+ArrowRight');
  await expectOrder(page, ['region', 'net', 'value'], [['value', 1, 2]]);
});

test('Alt+Arrow keys move a focused cell or header, Alt+Home/End move a header to the edges', async ({ page }) => {
  await mount(page);
  const moves: Move[] = [];
  const value = page.locator('.MuiDataGrid-row[data-id="1"] [role="gridcell"][data-field="value"]');
  await value.press('Alt+ArrowLeft');
  moves.push(['value', 1, 0]);
  await expectOrder(page, ['value', 'region', 'net'], moves);
  await header(page, 'value').press('Alt+ArrowRight');
  moves.push(['value', 0, 1]);
  await expectOrder(page, initial, moves);
  await header(page, 'region').press('Alt+End');
  moves.push(['region', 0, 2]);
  await expectOrder(page, regionLast, moves);
  await header(page, 'region').press('Alt+Home');
  moves.push(['region', 2, 0]);
  await expectOrder(page, initial, moves);
});
