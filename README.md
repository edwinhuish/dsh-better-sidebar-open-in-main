# dsh-better-sidebar-open-in-main

**Better Sidebar：在主区域打开** —— 一个 DeepSeek Harness (DSH) 前端插件 bundle：在右侧边栏（dsh-better-sidebar）的文件树中**单击文件**，跳过侧边栏预览，直接在主内容区域以多标签（Tabs）形式打开文件编辑器（语法高亮 + Markdown 预览）。

> English: Click a file in the Better Sidebar file tree to open it directly as an editor tab in the DSH main workspace — CodeMirror syntax highlighting, Markdown preview, multi-tab. Ships a vendored copy of `dsh-plugin-file-explorer` with a small DSH-compat patch.

## 功能

- **单击文件行 → 主区打开**：拦截 Better Sidebar 文件树的普通左键单击，直接派发 `dsh:open-file` 在主区打开；Ctrl/Cmd/Shift/Alt 修饰键点击保留原生行为（多选等）。
- **行内按钮 + 右键菜单**：通过官方扩展点 `betterSidebar.registerFileAction` 注册「在主区域打开」悬停按钮（`row: true`）与上下文菜单项，作为兜底手势。
- **CodeMirror 6 编辑器**：复用 dsh-better-sidebar 自带的 `TextEditor` chunk（代码高亮、Markdown 读/编辑/分栏预览）；chunk 加载失败时自动回退内置轻量编辑器，核心功能不受影响。
- **编辑器标签栏**：溢出折叠菜单（含数量角标）、激活标签自动滚入可视区、标签栏固定不随内容滚动。
- **会话切换保持**：主区「文件」标签是 DSH 原生 `conversation.view`，按会话存储各自记忆打开的文件；切回聊天 Tab 自动恢复 composer 输入框。
- **Remote Compact 锚点修复**（附带）：为 DSH Tauri 的账户行打上 `triggerRow` 标记，使 ds-harness-remote 的 Compact（纯图标）入口能锚定到账户行右侧。

## 安装

要求：DSH `>=0.3.0-rc.2 <0.4.0`（见 `package.json` `engines`），已安装并启用 **dsh-better-sidebar**。

```bash
# 1) 整目录放入 DSH 自定义插件目录
git clone https://github.com/edwinhuish/dsh-better-sidebar-open-in-main.git \
  ~/.dsh/custom-plugins/better-sidebar-open-in-main-bundle

# 2) 重启 dsh web（或桌面客户端）使其生效
```

插件加载后，在 DSH 插件列表中会显示为「Better Sidebar：在主区域打开」。

## 架构

```
client.js                     胶水插件（@local/better-sidebar-open-in-main）
  ├─ click 捕获拦截            文件树单击 → dsh:open-file
  ├─ registerFileAction       行按钮 + 右键菜单（官方扩展点）
  ├─ CSS 覆盖层               3 条 html 前缀规则（主区标题行保留/编辑器吃满）
  └─ Remote Compact 锚点修复   账户行 triggerRow 标记 + MutationObserver
vendor/dsh-plugin-file-explorer/   vendored 上游 0.3.0（唯一补丁见 PATCHES.md）
cordis.patch.yml              bundle 组合：插入 file-explorer + 胶水插件
locale/  icon.svg  docs/      插件列表元数据 / 图标 / 详情页
```

打开链路：**Better Sidebar 文件行点击 → 胶水拦截 → `dsh:open-file` 事件 → vendored file-explorer 监听器 → 主区「文件」hub Tab 激活（写 DSH 会话 store `actions.setView`，DOM 点击兜底）→ CodeMirror 编辑器/Markdown 预览渲染**。

vendored file-explorer 的宿主半区（`vendor/.../lib/index.js`）注册 `/fe/*` 文件路由（list/read/raw/write/create/rename/delete），编辑器读写全部走宿主路由，不触碰会话数据。

## 调试

在浏览器控制台开启诊断日志（默认关闭）：

```js
localStorage.setItem('bs-open-in-main.debug', '1');   // 刷新生效
```

## 兼容矩阵

| 插件版本 | DSH 版本 | 状态 |
|---|---|---|
| v1.0.0 | 0.3.0-rc.2 ~ 0.3.0-rc.3（Tauri / web） | ✅ 当前构建验证通过 |
| dsh-plugin-file-explorer 0.3.0 原版 | ≥ 0.3.0-rc.3 | ❌ sessions API 变更，主区打开失效 |

DSH 未来升级若破坏兼容，`currentSessionId()` 会在控制台输出一次 `sessions API shape may have changed` 告警——见到它即表示需要更新本插件（详见 `PATCHES.md`）。

## License

- 本仓库胶水代码：MIT（见 `LICENSE`）
- `vendor/dsh-plugin-file-explorer`：[dsh-plugin-file-explorer](https://github.com/bearllfleed/dsh-plugin-file-explorer) v0.3.0（MIT, © bearllfleed），仅含一个兼容补丁，见 [`PATCHES.md`](PATCHES.md)。
