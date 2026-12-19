# Better Sidebar: Open in Main Area

Click a file in the Better Sidebar file tree to open it directly in a main-area editor tab (syntax highlighting, Markdown preview, tabs). The sidebar preview is skipped. Modifier-clicks keep their native behavior.

The vendored file-explorer registers **one permanent "文件" tab** in the main conversation tab bar. Clicking a file in the Better Sidebar activates that tab automatically; inside it, a sub-tab strip lists all opened files, and switching sub-tabs switches the displayed file.

Native tab switching is left entirely to DSH: the file hub renders as a normal `conversation.view` entry and DSH's own `renderSlot('conversation.view', { only })` shows exactly the selected tab's content. Clicking Chat / 文件 / other tabs switches the main area as expected. Opening a file activates the "文件" tab by writing DSH's per-session conversation store through its own `actions.setView` (resolved via `slots.resolveStore` on the `conversation.session` / `conversation.session.header` store entry, keyed by session binding), with a DOM tab-click fallback — no fragile click-only path. The plugin no longer hooks `conversation.hero.frame` at all, so a fresh/new conversation always shows the normal chat home, never an inherited file editor. No fullscreen/absolute overlay, right rail, or left-sidebar cover is added.

A hover row action button labeled "在主区域打开" is also registered on every file row via the official `betterSidebar` extension point, plus a matching context-menu item.

Both gestures dispatch the standard `dsh:open-file` event; the file-explorer plugin's listener opens the file in its main-content tab strip.

## Editor: CodeMirror 6 (reused from dsh-better-sidebar)

The main-area editor reuses **dsh-better-sidebar's own CodeMirror 6 `TextEditor`** (the same editor used in its right sidebar), so code files get full syntax highlighting and Markdown files get a rendered preview with a preview/edit toggle — not a plain `<textarea>`.

How it works: on activation, the plugin materializes better-sidebar's lazy `client-editor.js` chunk through `ctx.modules.import` and a small `SidebarStore` shim (`createCmBridge` in the vendored `client.js`). `FileBody` renders the reused `TextEditor` inside the main-area "文件" tab. The editor's own bundled fs API reads/saves via better-sidebar's `/sidebar/api/*` and `/sidebar/write` routes. This is a best-effort enhancement: if the chunk cannot be loaded (e.g. a DSH/better-sidebar version mismatch or the plugin is disabled), the plugin gracefully falls back to its built-in lightweight editor, so files still open.

Because this reuses an internal/plugin-private chunk, a future DSH or dsh-better-sidebar upgrade could change the chunk contract and disable the CodeMirror enhancement; the fallback keeps the core "open in main area" behavior intact.

## Sub-tab strip: overflow menu, auto-reveal, fixed bar

The sub-tab strip inside the "文件" hub behaves like a classic editor tab bar:

- **Overflow menu (折叠菜单)** — when more tabs are open than fit the strip width, a chevron button with a count badge appears just left of the 查找 (Search) button. It lists exactly the tabs scrolled out of view (measured per render, on strip scroll, and on resize via `ResizeObserver`); clicking an item activates it (which also scrolls it back into view) and closes the menu. Outside-press and Escape close it.
- **Auto-reveal on activation** — whenever a tab becomes active (new file opened, tab clicked, or item picked from the overflow menu), the strip scrolls minimally so the active tab is fully visible. Manual `scrollLeft` math is used instead of `scrollIntoView` so no ancestor scroller can be dragged along.
- **Fixed tab bar** — `.fe-main-frame` is `overflow:hidden` with a `min-height:0` flex chain down to the editor's internal scroller, and the tab bar itself is `position:sticky;top:0`; the editor (textarea / CodeMirror) scrolls inside its own container, so the tab bar never scrolls away with editor content.
