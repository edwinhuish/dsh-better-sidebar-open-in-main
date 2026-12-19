function __bsDbg() { try { return localStorage.getItem("bs-open-in-main.debug") === "1"; } catch (e) { return false; } }
window.__ModuleLoader__.load({
  id: '@local/better-sidebar-open-in-main',
  factory(require) {
    const h = require('react').createElement;

    function openInMain(path) {
      if (typeof path !== 'string' || path === '') return;
      __bsDbg() && console.info('[bs-open-in-main] dispatch dsh:open-file:', path);
      // file-explorer resolves both absolute and cwd-relative paths.
      document.dispatchEvent(new CustomEvent('dsh:open-file', {
        detail: { path },
      }));
    }

    // Resolve a Better Sidebar file row from a click target.
    function fileRowFromEvent(event) {
      const t = event.target;
      if (!t || typeof t.closest !== 'function') return null;
      // Never intercept clicks on action buttons (including our own row action).
      if (t.closest('button')) return null;
      // Scope to the Better Sidebar file tree surface only.
      if (!t.closest('[data-sidebar-surface="files"]')) return null;
      const row = t.closest('div[role="button"][title]');
      if (!row) return null;
      const cls = row.className;
      // Directory rows keep the original expand/collapse behavior.
      if (typeof cls === 'string' && /explorerDir/.test(cls)) return null;
      return row;
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        __bsDbg() && console.info('[bs-open-in-main] plugin applied');
        // 强制覆盖 vendored file-explorer 的 clean-file-view（纯 CSS 反制，vendor 保持原版）：
        // 主区打开文件时保留标题行，编辑器吃满标题栏以下的全部区域；
        // composer 由 vendor 自己的规则隐藏（用户偏好），切回聊天 tab 自动恢复。
        // 选择器带 html 前缀抬高优先级，稳定压过 vendor 的同名 !important 规则。
        if (!document.getElementById('bs-open-in-main-overrides')) {
          const st = document.createElement('style');
          st.id = 'bs-open-in-main-overrides';
          st.textContent = [
            'html body[data-fe-file-active] [class*="wSkVaW_titleRow"] { display: flex !important; }',
            'html body[data-fe-file-active] header[class*="wSkVaW_header"] { padding: 10px 28px 0 20px !important; }',
            'html body[data-fe-file-active] .fe-main-frame { height: var(--dsh-conversation-viewport-height, 100dvh) !important; }',
          ].join('\n');
          document.head.appendChild(st);
        }
        // 1) Official extension point: a hover row button + context-menu item.
        let retry;
        const installAction = () => {
          const service = ctx.get('betterSidebar');
          if (!service || typeof service.registerFileAction !== 'function') {
            retry = setTimeout(installAction, 300);
            return;
          }
          const off = service.registerFileAction({
            id: 'better-sidebar-open-in-main:open',
            label: '在主区域打开',
            icon: (size) => h('svg', {
              width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
              stroke: 'currentColor', 'stroke-width': 1.4,
              'stroke-linecap': 'round', 'stroke-linejoin': 'round',
              'aria-hidden': true,
            },
              h('rect', { x: 2, y: 2.5, width: 8, height: 11, rx: 1.5 }),
              h('path', { d: 'M8 8h6m0 0-2-2m2 2-2 2' }),
            ),
            order: 100,
            row: true,
            dirs: false,
            run: (row) => openInMain(row.path),
          });
          ctx.effect(() => off, 'better-sidebar-open-in-main: unregister file action');
        };
        installAction();
        ctx.effect(() => () => clearTimeout(retry),
          'better-sidebar-open-in-main: clear retry timer');

        // 2) Direct click: route a plain click on a file row straight into the
        // main-area editor tab, skipping the sidebar preview. Modifier clicks
        // keep the original behavior.
        const onClick = (event) => {
          if (event.defaultPrevented || event.button !== 0) return;
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const row = fileRowFromEvent(event);
          if (!row) return;
          const path = row.getAttribute('title');
          if (!path) return;
          __bsDbg() && console.info('[bs-open-in-main] file row click:', path);
          event.preventDefault();
          event.stopImmediatePropagation();
          openInMain(path);
        };
        document.addEventListener('click', onClick, true);
        ctx.effect(() => () => document.removeEventListener('click', onClick, true),
          'better-sidebar-open-in-main: remove click interceptor');

        // --- ds-harness-remote Compact anchor fix for DSH Tauri -------------
        // ds-harness-remote 0.6.11 mounts its Compact (icon-only) Remote entry
        // into the account row by searching for
        //   [class*="settingsArea"] [class*="triggerRow"]
        // (or `.bt-settings-row`). DSH Tauri 0.3.0-rc.3 renders that row with
        // hashed classes (yHnPSG_root / yHnPSG_anchor / yHnPSG_trigger) and no
        // triggerRow/bt-settings-row class, so the anchor is never found and
        // the plugin falls back to the labelled Standard entry in the footer
        // action row — the layout the user reported as broken.
        //
        // Fix: tag DSH Tauri's account row with `triggerRow` and make it a
        // flex row so the portalled 26px icon lands at the right end, aligned
        // with the avatar. Done here (in an already-loaded local bundle) so it
        // survives ds-harness-remote upgrades and needs no node_modules edit.
        const ANCHOR_CLASS = 'triggerRow';
        const ROW_SELECTOR = [
          '[data-slot="sidebar.settings"] [data-slot="settings.launcher"] > div',
          '[data-slot="sidebar.settings"] div[data-inset="true"]',
        ].join(', ');
        const STYLE_ID = 'dsh-local-remote-account-row-fix';

        const installStyle = () => {
          if (document.getElementById(STYLE_ID)) return;
          const style = document.createElement('style');
          style.id = STYLE_ID;
          style.textContent = `
            [data-slot="sidebar.settings"] [data-slot="settings.launcher"] > div.${ANCHOR_CLASS} {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            [data-slot="sidebar.settings"] [data-slot="settings.launcher"] > div.${ANCHOR_CLASS} > :first-child {
              flex: 1 1 auto;
              width: auto;
              min-width: 0;
            }
          `;
          document.head.appendChild(style);
        };

        const tagAccountRows = () => {
          let changed = false;
          document.querySelectorAll(ROW_SELECTOR).forEach((row) => {
            if (!row.classList.contains(ANCHOR_CLASS)) {
              row.classList.add(ANCHOR_CLASS);
              changed = true;
            }
          });
          if (changed) installStyle();
        };

        installStyle();
        tagAccountRows();
        // The account row is created after login, so keep tagging on DOM changes.
        const anchorObserver = new MutationObserver(tagAccountRows);
        anchorObserver.observe(document.body, { childList: true, subtree: true });
        ctx.effect(() => () => anchorObserver.disconnect(),
          'better-sidebar-open-in-main: stop Remote compact anchor observer');
        // -------------------------------------------------------------------
      },
    };
  },
});
