# PATCHES — vendored dsh-plugin-file-explorer 的偏离清单

`vendor/dsh-plugin-file-explorer/` 来自 npm 包 **dsh-plugin-file-explorer@0.3.0**（MIT, © bearllfleed，https://github.com/bearllfleed/dsh-plugin-file-explorer），是上游的**构建产物**（`lib/`，无源码树），仅做了下列两处修改。除此之外与上游 0.3.0 逐字节一致。

## 1. `currentSessionId()` 会话解析兼容层

**位置**：`vendor/dsh-plugin-file-explorer/lib/client.js` 中 `function currentSessionId()`（约 4188 行起）。

**上游 0.3.0 原版**：

```js
var snap = sessions.list.getSnapshot();
if (!snap) return undefined;
if (snap.current) return snap.current;
return undefined;
```

**本仓库版本**：DSH ≥ 0.3.0-rc.3 的 sessions store 快照不再可靠提供 `.current` 字段（主视图保留会话取代单一 current 指针），导致主区打开永远落在空白会话、渲染不出来。补丁改为三级回退：

1. `snap.current` 存在则直接用（老版本行为）；
2. 否则遍历 `snap.byId`，取第一个 `retainedBy.mainView > 0` 的会话，其中 `blank === true` 的（无消息新会话）优先——此时 conversation view ring 已挂在主视图上，是正确的打开目标；
3. 都没有则 `undefined`（等价上游 hero 态）。

两判据同时失败时输出**一次性** `console.warn`（`currentSessionId.__warned` 去重）：`currentSessionId(): no snap.current and no mainView-retained session - sessions API shape may have changed`。看到该告警即说明 DSH 再次变更了 sessions API，需要重新适配本函数。

## 2. 诊断日志默认关闭

上游构建产物内嵌的 9 处 `console.info("[bs-open-in-main] …")` 诊断日志全部改为 `__bsDbg() && console.info(...)`；胶水 `client.js` 的 3 处同理。开关：

```js
localStorage.setItem('bs-open-in-main.debug', '1');
```

## 与 vendor 相关的胶水侧 CSS 反制（不属于 vendor 补丁）

vendored file-explorer 0.3.0 的 clean-file-view 样式会隐藏主区标题行并把 header 压扁。本 bundle 保持 vendor 原版，由胶水 `client.js` 注入 3 条 `html` 前缀覆盖规则（`bs-open-in-main-overrides`）反向压制：

- `[data-fe-file-active]` 时保留 `[class*="wSkVaW_titleRow"] { display: flex !important; }`
- `header[class*="wSkVaW_header"] { padding: 10px 28px 0 20px !important; }`
- `.fe-main-frame { height: var(--dsh-conversation-viewport-height, 100dvh) !important; }`（编辑器吃满视口，标签栏固定）

选择器带 `html` 前缀以稳定压过 vendor 的同名 `!important` 规则。`wSkVaW` 是上游构建产物中 clean-file-view 的 CSS module hash，上游发新版时需重新确认。

## 同步上游

上游（bearllfleed/dsh-plugin-file-explorer）自 2026-08 起停更；如后续恢复发版：

1. 下载新版本 npm tarball，解包 `lib/` 覆盖 `vendor/dsh-plugin-file-explorer/lib/`；
2. 按 §1 重新套用 `currentSessionId()` 补丁、按 §2 重新 gate 日志；
3. 重新核对 clean-file-view 的 CSS module hash（§3）并更新胶水覆盖层；
4. 更新本文件的版本号与偏离清单。
