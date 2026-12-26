import * as React from 'react';
import {
  DataGridPro, GridLogicOperator, useGridApiRef,
  type GridSortModel, type GridFilterModel, type GridColDef,
} from '@orvessaccd/x-data-grid-pro';
import { zhCN } from '@orvessaccd/x-data-grid-pro/locales';
import './demo.css';

const statuses = ['待发货', '运输中', '已完成', '已取消'];
const channels = ['品牌商城', '线下门店', '企业采购', '微信小店'];
const customers = [
  '松野文化', '林间设计', '蓝屿科技', '齐物工作室', '山月传媒', '远行科技',
  '观澜建筑', '拾光影像', '初木家居', '风禾创意', '海森设计', '三川文化',
];
const products = [
  '无线机械键盘', '人体工学座椅', '便携式显示器', '升降办公桌',
  '桌面扩展坞', '降噪耳机', '会议扬声器', '显示器支架',
];
const prices = [349, 2399, 1499, 3299, 569, 1299, 859, 429];
const orders = Array.from({ length: 72 }, (_, i) => {
  const sku = (i * 5 + Math.floor(i / 6)) % products.length;
  const count = (i * 3 + Math.floor(i / 7)) % 8 + 1;
  const day = 26 - Math.floor(i / 6);
  return {
    id: `SO-26${1836 - i}`,
    date: `2026-12-${day}`,
    customer: customers[(i * 5 + Math.floor(i / 12)) % customers.length],
    product: products[sku],
    quantity: count,
    channel: channels[(i + Math.floor(i / 7)) % channels.length],
    status: statuses[[0, 1, 2, 3, 0, 2, 1, 2, 0, 1, 2][i % 11]],
    amount: prices[sku] * count,
  };
});
type Order = typeof orders[number];
type Filter = GridFilterModel['items'][number];
const labels: Record<string, string> = {
  id: '订单编号', customer: '客户', product: '商品', quantity: '数量',
  channel: '销售渠道', date: '下单日期', amount: '实付金额', status: '状态',
};
const verbs: Record<string, string> = {
  is: '是', not: '≠', contains: '包含', doesNotContain: '不包含', equals: '等于',
  doesNotEqual: '≠', startsWith: '开头为', endsWith: '结尾为', isAnyOf: '属于',
  isEmpty: '为空', isNotEmpty: '不为空', '>=': '≥', '<=': '≤', '!=': '≠',
};
const money = (n: number) => '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
const defaultSort: GridSortModel = [{ field: 'date', sort: 'desc' }, { field: 'amount', sort: 'desc' }];
const views: { title: string; items: Filter[] }[] = [
  { title: '重点订单', items: [
    { id: 1, field: 'status', operator: 'not', value: '已取消' },
    { id: 2, field: 'amount', operator: '>=', value: 2000 },
  ] },
  { title: '待发货', items: [{ id: 1, field: 'status', operator: 'is', value: '待发货' }] },
  { title: '全部订单', items: [] },
];
const createFilters = (index: number): GridFilterModel => ({
  items: views[index].items.map(item => ({ ...item })),
  logicOperator: GridLogicOperator.And,
  quickFilterExcludeHiddenColumns: false,
});
const initialState = { pagination: { paginationModel: { pageSize: 10, page: 0 } } };
const locale = zhCN.components.MuiDataGrid.defaultProps.localeText;
const visibleFilters = (item: Filter) => item.operator === 'isEmpty' || item.operator === 'isNotEmpty'
  || (item.value != null && String(item.value).trim().length > 0);
function filterText(item: Filter, compact: boolean) {
  const isBlank = item.operator === 'isEmpty' || item.operator === 'isNotEmpty';
  const value = isBlank ? '' : item.field === 'amount' && Number.isFinite(Number(item.value))
    ? '¥' + Number(item.value).toLocaleString('zh-CN')
    : Array.isArray(item.value) ? item.value.join('、') : String(item.value);
  const title = compact && item.field === 'amount' ? '金额' : labels[item.field];
  return [title, verbs[item.operator] || item.operator, value].filter(Boolean).join(' ');
}

const glyphs = {
  search: 'M17 17l4 4 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  filter: 'M3 6h18M6 12h12m-9 6h6',
  reset: 'M4 4v6h6M4.5 10a8 8 0 1 1 1 6',
  close: 'm6 6 12 12M6 18 18 6',
  desc: 'M12 4v16m-6-6 6 6 6-6',
  asc: 'M12 20V4m-6 6 6-6 6 6',
  badge: 'M12 2v20M2 12h20M5 5l14 14M5 19 19 5',
};
function Icon({ name, size = 18 }: { name: keyof typeof glyphs; size?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none"
    stroke="currentColor" strokeWidth={name === 'badge' ? 3.5 : 1.8}
    strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[name]} /></svg>;
}
function Status({ value }: { value: string }) {
  return <span className="od-status" data-state={value}>{value}</span>;
}

function columnsFor(small: boolean, inspect: (row: Order) => void): GridColDef<Order>[] {
  return [
    {
      field: 'id', headerName: labels.id, minWidth: 133, flex: 1.04,
      renderCell: ({ row, tabIndex }) => (
        <button className="od-reference" type="button" tabIndex={tabIndex} onClick={() => inspect(row)}>{row.id}</button>
      ),
    },
    {
      field: 'customer', headerName: labels.customer, minWidth: small ? 96 : 148, flex: small ? 1.08 : 1.35,
      renderCell: ({ row, tabIndex }) => small ? (
        <button type="button" className="od-stack od-client" tabIndex={tabIndex} onClick={() => inspect(row)}>
          <span>{row.customer}</span><small>{row.id}</small>
        </button>
      ) : (
        <span className="od-customer"><span className={'od-avatar od-color-' + (customers.indexOf(row.customer) % 6)}>
          {row.customer[0]}</span>{row.customer}</span>
      ),
    },
    { field: 'product', headerName: labels.product, minWidth: 148, flex: 1.35 },
    { field: 'quantity', headerName: labels.quantity, type: 'number', width: 88, align: 'center', headerAlign: 'center' },
    { field: 'channel', headerName: labels.channel, type: 'singleSelect', valueOptions: channels, minWidth: 120, flex: 1 },
    {
      field: 'status', headerName: labels.status, type: 'singleSelect', valueOptions: statuses,
      minWidth: 133, flex: 1, renderCell: ({ row }) => <Status value={row.status} />,
    },
    {
      field: 'date', headerName: small ? '日期' : labels.date, minWidth: small ? 85 : 150, flex: small ? .96 : 1.17,
      renderCell: ({ row }) => small ? (
        <span className="od-stack"><span>{row.date.slice(5).replace('-', '/')}</span><Status value={row.status} /></span>
      ) : row.date,
    },
    {
      field: 'amount', headerName: small ? '金额' : labels.amount, type: 'number',
      minWidth: small ? 106 : 178, flex: small ? 1.04 : 1.27, cellClassName: 'od-amount',
      valueFormatter: (value: number) => money(value),
    },
  ];
}

export default function Demo() {
  const apiRef = useGridApiRef();
  const [sort, setSort] = React.useState<GridSortModel>(defaultSort);
  const [filter, setFilter] = React.useState<GridFilterModel>(() => createFilters(0));
  const [small, setSmall] = React.useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 660px)').matches);
  const [desktopColumns, setDesktopColumns] = React.useState<Record<string, boolean>>({});
  const [revision, resetTable] = React.useReducer((key: number) => key + 1, 0);
  const [order, inspect] = React.useState<Order | null>(null);
  const dialog = React.useRef<HTMLDialogElement>(null);
  const columns = React.useMemo(() => columnsFor(small, inspect), [small]);
  const hidden = React.useMemo(() => small
    ? { id: false, product: false, quantity: false, channel: false, status: false }
    : desktopColumns, [small, desktopColumns]);
  React.useEffect(() => {
    const query = window.matchMedia('(max-width: 660px)');
    const update = () => setSmall(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  React.useEffect(() => { if (order) dialog.current?.showModal(); }, [order]);
  const active = filter.items.filter(visibleFilters);
  const search = String(filter.quickFilterValues?.[0] ?? '');
  const view = views.findIndex(v =>
    active.length === v.items.length && (active.length < 2 || filter.logicOperator !== GridLogicOperator.Or)
    && v.items.every(rule => active.some(item => rule.field === item.field &&
      rule.operator === item.operator && String(rule.value) === String(item.value))));
  function setView(index: number) {
    apiRef.current?.hideFilterPanel();
    setDesktopColumns({});
    setFilter(createFilters(index));
    setSort(index === 0 ? defaultSort : [{ field: 'date', sort: 'desc' }]);
    apiRef.current?.setPage(0);
  }
  function updateSearch(value: string) {
    setFilter({ ...filter, quickFilterValues: value ? [value] : [], quickFilterExcludeHiddenColumns: false });
  }
  return (
    <main className="order-demo">
      <header className="od-heading">
        <h1><span aria-hidden="true"><Icon name="badge" size={30} /></span>订单管理</h1>
        <button type="button" className="od-reset" onClick={() => { setView(0); resetTable(); }}>
          <Icon name="reset" size={17} />重置
        </button>
      </header>
      <section className="od-card" aria-label="销售订单">
        <div className="od-toolbar">
          <div className="od-views" role="group" aria-label="订单视图">
            {views.map((item, i) => <button type="button" key={item.title}
              aria-pressed={view === i} onClick={() => setView(i)}>{item.title}</button>)}
          </div>
          <div className="od-controls">
            <div className="od-search"><Icon name="search" />
              <input aria-label="搜索订单" placeholder="搜索订单编号、客户或商品" value={search}
                onChange={e => updateSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') updateSearch(''); }} />
              {search && <button type="button" aria-label="清空搜索" onClick={() => updateSearch('')}><Icon name="close" /></button>}
            </div>
            <button type="button" className="od-open" aria-label="筛选" onClick={() => apiRef.current?.showFilterPanel()}>
              <Icon name="filter" size={20} />筛选{active.length > 0 && <span>{active.length}</span>}
            </button>
          </div>
        </div>
        {(active.length > 0 || sort.length > 0) && (
          <div className="od-rules">
            {active.length > 0 && <div className="od-rule-group">
              <span className="od-caption">筛选</span>
              {active.map((item, i) => {
                const title = filterText(item, small);
                return <React.Fragment key={item.id ?? i}>
                  {i > 0 && <span className="od-join">{filter.logicOperator === GridLogicOperator.Or ? '或' : '且'}</span>}
                  <button className="od-chip" type="button" title={title} aria-label={'移除筛选条件 ' + title}
                    onClick={() => setFilter({ ...filter, items: filter.items.filter(entry => entry !== item) })}>
                    <span>{title}</span><Icon name="close" size={14} />
                  </button>
                </React.Fragment>;
              })}
            </div>}
            {sort.length > 0 && <div className="od-rule-group od-priority">
              <span className="od-caption">排序</span>
              {sort.map((rule, i) => (
                <button type="button" key={rule.field} className="od-chip"
                  aria-label={'移除排序 ' + labels[rule.field] + (rule.sort === 'asc' ? '升序' : '降序')}
                  onClick={() => setSort(sort.filter(entry => entry.field !== rule.field))}>
                  <b>{i + 1}</b>{labels[rule.field]}<Icon name={rule.sort === 'asc' ? 'asc' : 'desc'} size={15} />
                  <Icon name="close" size={14} />
                </button>
              ))}
            </div>}
          </div>
        )}
        <div className="od-table">
          <DataGridPro<Order>
            key={revision}
            apiRef={apiRef} rows={orders} columns={columns} label="订单明细"
            columnVisibilityModel={hidden} onColumnVisibilityModelChange={small ? undefined : setDesktopColumns}
            disableColumnMenu={small} disableRowSelectionOnClick
            localeText={locale} multipleColumnsSortingMode="always"
            filterModel={filter} onFilterModelChange={setFilter}
            sortModel={sort} onSortModelChange={setSort}
            initialState={initialState} pageSizeOptions={[10, 20, 50]} pagination
            rowHeight={small ? 68 : 62} columnHeaderHeight={small ? 46 : 50}
          />
        </div>
      </section>
      <dialog className="od-dialog" ref={dialog} onClose={() => inspect(null)}
        aria-label="订单详情" onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
        {order && <article>
          <header><h2>{order.id}</h2><button aria-label="关闭订单详情" type="button" onClick={() => dialog.current?.close()}><Icon name="close" size={22} /></button></header>
          <dl>{(['customer', 'product', 'quantity', 'channel', 'date', 'status', 'amount'] as const).map(key =>
            <div key={key}><dt>{labels[key]}</dt><dd>{key === 'amount' ? money(order.amount)
              : key === 'status' ? <Status value={order.status} /> : order[key]}</dd></div>)}</dl>
        </article>}
      </dialog>
    </main>
  );
}
