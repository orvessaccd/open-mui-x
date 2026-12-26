# 独立入口的实现方式

社区版 `DataGrid` 最后合并一组固定属性。外层再包一层 JSX 并转发同名参数，这些值仍然会被覆盖。单独开启 `server` 模式也无法阻止筛选和排序模型被裁剪。

目前锁定 9.20.0。可对照 [社区版入口](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/src/DataGrid/useDataGridProps.ts) 和 [社区包的内部导出](https://github.com/mui/mui-x/blob/v9.20.0/packages/x-data-grid/src/internals/index.ts) 查看可用能力。

## 组合流程

1. [组件入口](../packages/data-grid-pro/src/DataGridPro.tsx)接收与业务相关的参数和主题默认值。
2. [版本适配](../packages/data-grid-pro/src/community.ts)组合社区包提供的插槽、状态初始化器和 React Hooks，明确设置多列规则、列表模式和分页行为。只使用包导出表允许的路径，保持 `GridSignature.DataGrid`。
3. 排序、筛选及可见行共用一个状态源。表头、内置面板、选择器、虚拟列表与 `apiRef` 读取同一套模型。使用 `dataSource` 时，完整模型交给消费端请求处理。
4. [列重排](../packages/data-grid-pro/src/useColumnOrder.ts)单独处理输入事件、移动目标与放弃操作，使用社区表格的列索引更新方法同步表头和内容区。关闭入口层的限制不能自动产生这些行为。

安装不需要商业组件、授权服务或对 `node_modules` 打补丁。扩展依赖社区包导出的 `internals`。该入口可以由包管理器解析，但升级可能更改参数、状态顺序或可用模块。升级时先核对版本、声明文件和实际导出，再跑桌面与触控用例。

## 其他系列的边界

| 系列 | 起点 | 必须补充的功能 |
| --- | --- | --- |
| 日期和时间 | [DateCalendar](https://mui.com/x/react-date-pickers/date-calendar/) 与日单元格插槽 | 原日期管理器接受单值。独立控制双端点、悬停区间、校验、焦点与时区。 |
| 树形控件 | [RichTreeView](https://mui.com/x/react-tree-view/rich-tree-view/items/) 的数据模型和展开回调 | 需维护异步节点、缓存与占位。大数据量虚拟化还需独立的可见区渲染。 |
| 图表 | [组合式图表](https://mui.com/x/react-charts/composition/) 的数据提供器和绘图区 | 单一图表预设有固定插件。通过组合入口接入独立的序列、渲染器和采样算法。 |
| 调度 | [日历](https://mui.com/x/react-scheduler/) 的日期窗口与事件列表 | 需独立处理重复事件、单次例外、资源轨道、时区和依赖排程。 |

这些系列仅记录设计方向，尚未在本仓库实现。
