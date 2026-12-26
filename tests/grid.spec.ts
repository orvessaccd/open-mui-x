import { test as base, expect, type Locator, type Page } from '@playwright/test';

// Every browser scenario must be free of uncaught errors and model-truncation warnings.
const test = base.extend<{ consoleCheck: void }>({
  consoleCheck: [async ({ page }, use) => {
    const issues: string[] = [];
    page.on('pageerror', (e) => issues.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' || /can only contain|single item|sorting.*disabled/i.test(m.text())) {
        issues.push(m.text());
      }
    });
    await use();
    expect(issues).toEqual([]);
  }, { auto: true }],
});

async function mount(page: Page, query = '') {
  await page.goto('/tests/grid.html' + query);
  await page.waitForFunction(() => Boolean(window.contract?.api?.getSortModel));
  await expect(page.locator('.MuiDataGrid-row').first()).toBeVisible();
}

async function ids(page: Page) {
  return page.evaluate(() => window.contract.getIds());
}

async function activate(button: Locator, touch: boolean) {
  if (touch) await button.tap();
  else await button.click();
}

test('uncontrolled initialization, selectors, export and restore retain both models', async ({ page }) => {
  await mount(page, '?initial');
  expect(await ids(page)).toEqual([3, 4]);
  const exported = await page.evaluate(() => window.contract.api.exportState());
  expect(exported.sorting?.sortModel).toHaveLength(2);
  expect(exported.filter?.filterModel?.items).toHaveLength(2);
  await page.evaluate(() => {
    window.contract.api.setFilterModel({ items: [] });
    window.contract.api.setSortModel([]);
  });
  await expect.poll(() => ids(page)).toEqual([1, 2, 3, 4, 5]);
  await page.evaluate((snapshot) => window.contract.api.restoreState(snapshot), exported);
  await expect.poll(() => ids(page)).toEqual([3, 4]);
  expect(await page.evaluate(() => window.contract.api.getSortModel())).toEqual(exported.sorting?.sortModel);
});

test('computed values, OR filters and quick search survive public API calls', async ({ page }) => {
  await mount(page);
  await page.evaluate(() => {
    const { api } = window.contract;
    api.setSortModel([{ field: 'region', sort: 'desc' }, { field: 'net', sort: 'asc' }]);
    api.setFilterModel({
      items: [
        { id: 1, field: 'net', operator: '>', value: 12 },
        { id: 2, field: 'region', operator: 'equals', value: 'West' },
      ],
      logicOperator: 'or' as import('@orvessaccd/x-data-grid-pro').GridLogicOperator,
    });
  });
  await expect.poll(() => ids(page)).toEqual([5, 2, 3]);
  const events = await page.evaluate(() => window.contract.events);
  expect(events.sort.at(-1)?.map((s) => s.field)).toEqual(['region', 'net']);
  expect(events.filter.at(-1)?.items).toHaveLength(2);
  await page.evaluate(() => window.contract.api.setQuickFilterValues(['East']));
  await expect.poll(() => ids(page)).toEqual([3]);
});

test('modifier keys add a secondary ordering, unmodified clicks replace it', async ({ page }) => {
  await mount(page);
  const first = page.locator('[role=columnheader][data-field=region]');
  const second = page.locator('[role=columnheader][data-field=value]');
  await first.click();
  await second.click({ modifiers: ['Shift'] });
  expect(await page.evaluate(() => window.contract.api.getSortModel())).toHaveLength(2);
  await expect.poll(() => ids(page)).toEqual([1, 4, 3, 5, 2]);
  await first.click();
  expect(await page.evaluate(() => window.contract.api.getSortModel())).toEqual([{ field: 'region', sort: 'desc' }]);
});

test('single-column opt-out remains effective', async ({ page }) => {
  await mount(page, '?single');
  await page.locator('[role=columnheader][data-field=region]').click();
  await page.locator('[role=columnheader][data-field=value]').click({ modifiers: ['Shift'] });
  expect(await page.evaluate(() => window.contract.api.getSortModel())).toEqual([{ field: 'value', sort: 'asc' }]);
  await page.evaluate(() => window.contract.api.showFilterPanel());
  await expect(page.locator('.MuiDataGrid-filterForm')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Add filter' })).toHaveCount(0);
});

test('data source receives complete server-side models', async ({ page }) => {
  await mount(page, '?remote&initial');
  const request = await page.evaluate(() => window.contract.requests.at(-1));
  expect(request?.filter.items).toHaveLength(2);
  expect(request?.sort).toHaveLength(2);
  expect(await ids(page)).toEqual([3, 4]);
});

test('unpaginated virtualization can reach row 250', async ({ page }) => {
  await mount(page, '?many');
  expect(await ids(page)).toHaveLength(250);
  await page.evaluate(() => window.contract.api.scrollToIndexes({ rowIndex: 249 }));
  await expect(page.locator('.MuiDataGrid-row[data-id="249"]')).toBeVisible();
});

test('Enter and Shift+Enter support keyboard sorting', async ({ page }) => {
  await mount(page);
  await page.locator('[role=columnheader][data-field=region]').press('Enter');
  await page.locator('[role=columnheader][data-field=net]').press('Shift+Enter');
  expect(await page.evaluate(() => window.contract.api.getSortModel())).toEqual([
    { field: 'region', sort: 'asc' }, { field: 'net', sort: 'asc' },
  ]);
  await expect.poll(() => ids(page)).toEqual([1, 4, 3, 5, 2]);
});

test('list view renders sorted and filtered rows using one custom cell', async ({ page }) => {
  await mount(page, '?initial&list');
  const cards = page.locator('.MuiDataGrid-row [data-field="card"]');
  await expect(cards).toHaveText(['East / 8', 'East / 5']);
  expect(await ids(page)).toEqual([3, 4]);
});

test('select-all acts on the current page only', async ({ page, isMobile }) => {
  await mount(page, '?paged');
  await expect(page.locator('.MuiDataGrid-row')).toHaveCount(2);
  await activate(page.locator('[role=columnheader] input[type=checkbox]'), isMobile);
  await expect.poll(() => page.evaluate(() => [...window.contract.api.getSelectedRows().keys()])).toEqual([1, 2]);
});

test('individual throttled updates preserve both filter and sort criteria', async ({ page }) => {
  await mount(page, '?initial&throttle');
  await page.evaluate(() => {
    window.contract.api.updateRows([{ key: 1, value: 12 }]);
    window.contract.api.updateRows([{ key: 4, value: 1 }]);
  });
  await expect.poll(() => ids(page)).toEqual([1, 3]);
});

test('footer row count can be hidden without pagination', async ({ page }) => {
  await mount(page);
  await expect(page.locator('.MuiDataGrid-footerContainer')).toContainText('5');
  await mount(page, '?hideCount');
  await expect(page.locator('.MuiDataGrid-footerContainer')).not.toContainText('5');
});

test('controlled order grid supports a third sort, search, dialog and reset', async ({ page, isMobile }) => {
  await page.goto('/');
  const rows = page.locator('.MuiDataGrid-row');
  await expect(rows.first()).toContainText('SO-261831');
  await expect(rows.nth(1)).toContainText('SO-261834');
  await expect(page.locator('.od-priority button')).toHaveCount(2);
  await activate(page.locator('[role=columnheader][data-field=customer]'), isMobile);
  await expect(page.locator('.od-priority button')).toHaveCount(3);
  await activate(page.getByRole('button', { name: '重置' }), isMobile);
  await expect(page.locator('.od-priority button')).toHaveCount(2);
  await page.getByRole('textbox', { name: '搜索订单' }).fill('SO-261834');
  await expect(rows).toHaveCount(1);
  await activate(rows.first().getByRole('button', { name: /SO-261834/ }), isMobile);
  await expect(page.getByRole('dialog', { name: '订单详情' })).toContainText('¥10,493.00');
  await activate(page.getByRole('button', { name: '关闭订单详情' }), isMobile);
  await activate(page.getByRole('button', { name: '清空搜索' }), isMobile);
  await expect(rows).toHaveCount(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('native filter panel edits, extends and clears multiple conditions', async ({ page, isMobile }) => {
  await page.goto('/');
  await activate(page.getByRole('button', { name: '筛选', exact: true }), isMobile);
  const forms = page.locator('.MuiDataGrid-filterForm');
  await expect(forms).toHaveCount(2);
  const box = await page.locator('.MuiDataGrid-panel').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await forms.nth(1).locator('input[type=number]').fill('15000');
  await expect(page.locator('.MuiDataGrid-row').nth(1)).toContainText('SO-261826');
  await activate(page.getByRole('button', { name: '添加筛选器' }), isMobile);
  await expect(forms).toHaveCount(3);
  await activate(page.getByRole('button', { name: '清除全部' }), isMobile);
  await expect(page.locator('.od-open')).not.toContainText('2');
  await expect(page.locator('.MuiTablePagination-displayedRows')).toContainText('72');
});
