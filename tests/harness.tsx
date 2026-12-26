import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  type GridApi, type GridColDef, type GridColumnOrderChangeParams,
  type GridDataSource, type GridFilterModel, type GridSortModel,
  gridFilteredSortedRowIdsSelector, gridFilterModelSelector, useGridApiRef,
} from '@orvessaccd/x-data-grid-pro';
import { DataGridPro } from '@orvessaccd/x-data-grid-pro/DataGridPro';

const params = new URLSearchParams(location.search);
const rows = [
  { key: 1, region: 'East', value: 2 },
  { key: 2, region: 'West', value: 5 },
  { key: 3, region: 'East', value: 8 },
  { key: 4, region: 'East', value: 5 },
  { key: 5, region: 'West', value: 1 },
];
type Row = typeof rows[number];
const columns: GridColDef<Row>[] = [
  { field: 'region', width: 116, disableReorder: params.has('fixed') },
  { field: 'value', width: 105, type: 'number' },
  { field: 'net', width: 106, type: 'number', valueGetter: (_, row) => row.value * 2 },
];
const sortModel: GridSortModel = [
  { field: 'region', sort: 'asc' },
  { field: 'value', sort: 'desc' },
];
const filterModel: GridFilterModel = { items: [
  { id: 1, field: 'value', operator: '>=', value: 5 },
  { id: 2, field: 'region', operator: 'equals', value: 'East' },
] };
const initial = { sorting: { sortModel }, filter: { filterModel } };
const events: { sort: GridSortModel[]; filter: GridFilterModel[]; order: GridColumnOrderChangeParams[] } = {
  sort: [], filter: [], order: [],
};
const requests: { sort: GridSortModel; filter: GridFilterModel }[] = [];
const server: GridDataSource = {
  async getRows(request) {
    requests.push({ sort: request.sortModel, filter: request.filterModel });
    return { rows: [rows[2], rows[3]], rowCount: 2 };
  },
};

declare global {
  interface Window {
    contract: {
      api: GridApi;
      events: typeof events;
      requests: typeof requests;
      getIds: () => readonly (string | number)[];
      getFilters: () => GridFilterModel;
    };
  }
}

function Harness() {
  const apiRef = useGridApiRef();
  const remote = params.has('remote');
  const paged = params.has('paged');
  useEffect(() => {
    window.contract = {
      api: apiRef.current!,
      events,
      requests,
      getIds: () => gridFilteredSortedRowIdsSelector(apiRef),
      getFilters: () => gridFilterModelSelector(apiRef),
    };
  }, [apiRef]);
  const data = params.has('many')
    ? Array.from({ length: 250 }, (_, key) => ({ key, region: 'East', value: key }))
    : rows;
  return (
    <div style={{ height: 520, width: '100%' }}>
      <DataGridPro<Row>
        apiRef={apiRef}
        getRowId={(row) => row.key}
        columns={columns}
        rows={remote ? undefined : data}
        dataSource={remote ? server : undefined}
        pagination={remote || paged}
        paginationModel={paged ? { page: 0, pageSize: 2 } : undefined}
        pageSizeOptions={paged ? [2, 4] : undefined}
        checkboxSelection={paged}
        checkboxSelectionVisibleOnly={paged}
        hideFooterRowCount={params.has('hideCount')}
        throttleRowsMs={params.has('throttle') ? 80 : 0}
        listView={params.has('list')}
        listViewColumn={{ field: 'card', renderCell: ({ row }) => row.region + ' / ' + row.value }}
        initialState={params.has('initial') ? initial : undefined}
        disableMultipleColumnsFiltering={params.has('single')}
        disableMultipleColumnsSorting={params.has('single')}
        disableColumnReorder={params.has('locked')}
        keepColumnPositionIfDraggedOutside={params.has('keep')}
        onColumnOrderChange={(event) => events.order.push(event)}
        onSortModelChange={(model) => events.sort.push(model)}
        onFilterModelChange={(model) => events.filter.push(model)}
      />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Harness /></StrictMode>);
