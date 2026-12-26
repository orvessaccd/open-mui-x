# 数据表格兼容范围

基于社区版 9.20.0，使用 [Playwright 用例](../tests/grid.spec.ts) 验证受控、非受控和服务端模式。当前是原型阶段，尚未声明完整商业版兼容。

## 入口固定项

| 配置 | 独立入口的行为 |
| --- | --- |
| `disableMultipleColumnsSorting` | 默认支持按住 Shift 连续排序。传入 `multipleColumnsSortingMode="always"` 后直接点击或触摸即可追加排序。可改回单列。 |
| `disableMultipleColumnsFiltering` | 开放多条条件及原生面板，支持与、或和快速筛选。可改回单条。 |
| `pagination` | 默认关闭。可直接虚拟滚动到 250 行数据的末尾。开启时每页仍限 100 行。 |
| `checkboxSelectionVisibleOnly` | 启用分页和复选框后，将全选限定在当前页。 |
| `hideFooterRowCount` | 不分页时可隐藏页脚总行数。 |
| `throttleRowsMs` | 支持短时间内连续的单条更新。每次调用 `updateRows` 仍只能传一条。 |
| `listView` | 搭配 `listViewColumn` 渲染单列列表，保留排序和筛选。 |
| `disableColumnReorder` | 默认支持鼠标拖动表头、长按触摸拖动及 Alt + 左右键。可全局禁用，或用列定义的 `disableReorder` 单独禁用。 |
| `keepColumnPositionIfDraggedOutside` | 控制拖到表格外释放时保留新位置或回到原位。 |
| `signature` | 组件身份保持为社区版，用户不能覆盖。 |

## 列顺序

焦点位于表头时，Alt + Home 和 Alt + End 可将列移到边缘。也可以使用 `apiRef.current.setColumnIndex(field, index, true)` 按可见列索引移动。回调 `onColumnOrderChange` 中的起始和目标索引包括隐藏列。原位松手不会提交变更。[重排测试](../tests/order.spec.ts)会同时核对表头、行内单元格、模型和回调。

独立页面若需避免浏览器把横向滑动识别为历史导航，可像订单示例一样在页面根元素设置 `overscroll-behavior-x: contain`。组件自身不更改宿主的页面样式。

## 迁移检查

[导入测试](../tests/imports.ts)覆盖根入口、`/DataGridPro`、`/material`、`/locales` 和 `/internals`。其中 `/internals` 仅转出表格数据生成器用到的 `GridStateColDef` 类型。对于已有项目，可在隔离的验证环境中把包解析到本地构建产物，再检查所有导入、模块增强、类型、回调和渲染行为。

本地试迁移时，在本仓库根目录执行 `pnpm build` 和 `pnpm --filter @orvessaccd/x-data-grid-pro pack`，把生成的压缩包放入应用自己的 `vendor` 目录。在应用的 `package.json` 中保留原依赖名，并修改其来源。

```json
{
  "dependencies": {
    "@mui/x-data-grid": "9.20.0",
    "@mui/x-data-grid-pro": "file:./vendor/orvessaccd-x-data-grid-pro-0.0.1-alpha.0.tgz"
  }
}
```

还需满足组件的 React、Material UI 和样式库依赖。仅在测试项目先验证。该写法将原有导入解析到本地开源包，包内实际名称仍是 `@orvessaccd/x-data-grid-pro`。它适用于已实现的导入和行为，不能保证任意项目都能原样迁移。

固定列、树表、分组聚合、透视、Excel 导出等功能仍待独立开发。原组件有商业功能的项目需要逐项验证。不能只以编译通过或画面相似判断兼容性。
