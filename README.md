# \*

这是一个独立维护的 React 组件扩展项目。项目通过 npm 使用社区版，新增实现持续以 [MIT](LICENSE) 许可开放。与上游团队没有隶属或背书关系。正式品牌暂用 `*` 占位。

## 数据表格

[组件包](packages/data-grid-pro/)提供实验性的 `DataGridPro` 入口。[订单示例](example/Demo.tsx)默认排除已取消订单，再筛选实付金额至少 2,000 元的记录。结果先按日期降序排列，同日订单按金额降序排列。点击表头、打开筛选面板或切换预设都能直接改变结果。

这个版本在工作区内使用，尚未发布到 npm。它实现了[兼容清单](docs/compatibility.md)中的一部分功能。请按清单评估能否迁移现有应用。

## 本地启动

使用 Node.js 22.24 以上版本和 pnpm 12.29.0。在项目根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

浏览器打开终端输出的本地地址。`pnpm build` 生成扩展包及 TypeScript 声明，修改包源码后需要重新构建。

## 验证

```sh
pnpm check
pnpm typecheck
pnpm exec playwright install chromium
pnpm test
pnpm build:demo
```

- 依赖检查会核对社区包版本、MIT 声明、商业包引用、模块导出和生成的类型文件。
- Playwright 分别使用 1920 × 1080 桌面视口、390 × 844 触控手机视口。已有 Chrome 时可设置 `PLAYWRIGHT_CHANNEL=chrome` 使用本机浏览器。默认测试自动启动本地开发服务器。
- 生产示例输出在 `dist/`，包含第三方许可清单。

[入口设计](docs/architecture.md) · [已验证能力与迁移边界](docs/compatibility.md) · [第三方许可](packages/data-grid-pro/NOTICE.md)
