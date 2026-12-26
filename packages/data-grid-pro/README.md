# \* 数据表格扩展

本地包名为 `@orvessaccd/x-data-grid-pro`。通过根入口或 `/DataGridPro` 子路径使用组件。需要与项目使用同一份 9.20.0 社区表格和 9.6.0 Material UI。根入口也转出原有社区 API。

```tsx
import { DataGridPro, GridLogicOperator } from '@orvessaccd/x-data-grid-pro';

export function OrderGrid() {
  return (
    <div style={{ height: 420 }}>
      <DataGridPro
        columns={[{ field: 'city' }, { field: 'total', type: 'number' }]}
        rows={[
          { id: 1, city: '上海', total: 4200 },
          { id: 2, city: '上海', total: 6400 },
          { id: 3, city: '南京', total: 800 },
        ]}
        multipleColumnsSortingMode="always"
        initialState={{
          sorting: { sortModel: [{ field: 'city', sort: 'asc' }, { field: 'total', sort: 'desc' }] },
          filter: {
            filterModel: {
              logicOperator: GridLogicOperator.And,
              items: [
                { id: 1, field: 'total', operator: '>=', value: 2000 },
                { id: 2, field: 'city', operator: 'isNotEmpty' },
              ],
            },
          },
        }}
      />
    </div>
  );
}
```

处理受控状态时，将 `sortModel` 与 `onSortModelChange` 配对，将 `filterModel` 与 `onFilterModelChange` 配对。多条筛选条件需提供不同的 `id`。平铺行数据使用原始表格 API 完成筛选、排序、虚拟滚动与状态导入导出。

当前包为 ESM 实验版。它保留社区身份和相应的 API 限制，尚未实现所有高级组件和类型。项目自有代码采用 MIT 许可。第三方说明见 [NOTICE](NOTICE.md)。
