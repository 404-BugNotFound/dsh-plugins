window.__ModuleLoader__.load({
  id: '@local/session-overview-sidebar',
  factory(require) {
    const React = require('react');
    const { createPortal } = require('react-dom');
    const { createElement: h, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } = React;

    const NS = 'sessionOverview';
    const TAB_KIND = 'session-overview';
    const SUBAGENT_CHAT_ADDRESS = 'dsh-resource://subagentchat/session/';
    const SNAPSHOT_ROUTE = 'dsh-session-overview/snapshot';
    const ACCOUNT_ROUTE = 'dsh-session-overview/account';
    const CHAT_DIRECTORY_ROUTE = 'dsh-session-overview/chat-directory';
    const MCP_PREFERENCE_ROUTE = 'dsh-session-overview/mcp-preference';
    const SNAPSHOT_POLL_MS = 20_000;
    const ACCOUNT_POLL_MS = 60_000;
    const TAB_TIP_DELAY_MS = 500;
    const TAB_TITLE_SELECTOR = '[data-sidebar-right-panel] [data-dockkit-tab-title]';
    const LIST_LIMIT = 5;

    const en = {
      'panel.title': 'Overview',
      'panel.refresh': 'Refresh overview',
      'panel.stale': 'Some values may be out of date',
      'panel.scrollMore': 'Scroll down for more',
      'header.openExplorer': 'Open in Explorer',
      'header.openExplorerTooltip': 'Open the workspace folder in Explorer',
      'header.noCwd': 'No working directory is available for this session',
      'header.opened': 'Opened in Explorer',
      'header.openFailed': 'Could not open Explorer',
      'header.toggleOverview': 'Show overview panel',
      'header.collapseOverview': 'Hide overview panel',
      'header.toggleSidebar': 'Open sidebar',
      'header.toggleSidebarWithRunning': 'Open sidebar, {count} running subagents',
      'header.collapseSidebar': 'Close sidebar',
      'header.collapseSidebarWithRunning': 'Close sidebar, {count} running subagents',
      'tab.title': 'Overview',
      'tab.titleWithRunning': 'Overview · {count} running',
      'guide.description': 'Git, balance, subagents and MCP at a glance',
      'repo.unknownFolder': 'Workspace',
      'repo.notGit': 'Not a Git repository',
      'repo.noBranch': 'No branch yet',
      'repo.changedOne': '{count} file changed',
      'repo.changedMany': '{count} files changed',
      'repo.clean': 'Working tree clean',
      'repo.branchLabel': 'Current branch',
      'repo.loading': 'Reading Git status…',
      'repo.loadError': 'Could not read workspace details',
      'repo.context': 'Context',
      'repo.cache': 'Cache hit',
      'repo.percent': '{value}%',
      'repo.contextBreakdown': 'System {system} · Tools {tools} · Messages {messages}',
      'usage.title': 'Usage',
      'usage.balance': 'DeepSeek balance',
      'usage.refresh': 'Refresh balance',
      'usage.loading': 'Reading balance…',
      'usage.signedOut': 'Not signed in',
      'usage.unavailable': 'Account unavailable',
      'usage.failed': 'Could not read balance',
      'usage.empty': 'No wallet balance',
      'subagent.title': 'Subagents',
      'subagent.countRunning': '{running} running · {total} total',
      'subagent.loading': 'Loading subagents…',
      'subagent.empty': 'No subagents in this session',
      'subagent.error': 'Could not load subagents',
      'subagent.partialError': 'Some subagent details could not be loaded',
      'subagent.running': 'Running',
      'subagent.done': 'Completed',
      'subagent.idle': 'Idle',
      'subagent.external': 'External task',
      'subagent.current': 'Current',
      'subagent.openHint': 'Open conversation in sidebar',
      'subagent.openAria': 'Open {label} in sidebar',
      'subagent.openMain': 'Open in main pane',
      'subagent.openMainAria': 'Open {label} in main pane',
      'subagent.externalHint': 'External tasks cannot be opened as a local conversation',
      'subagent.effort.off': 'Off',
      'subagent.effort.low': 'Low',
      'subagent.effort.high': 'High',
      'subagent.effort.max': 'Max',
      'subagent.effortDefault': 'Default',
      'mcp.title': 'MCP',
      'mcp.loading': 'Reading MCP status…',
      'mcp.error': 'Could not read MCP status',
      'mcp.unavailable': 'MCP manager is unavailable',
      'mcp.empty': 'No MCP servers configured',
      'mcp.helper.session': 'Saved for this session only and applied immediately.',
      'mcp.helper.all': 'Saved as the default for all sessions; new sessions inherit it.',
      'mcp.scope.label': 'Apply to',
      'mcp.scope.session': 'This session',
      'mcp.scope.all': 'All sessions',
      'mcp.switchAria.session': 'Use {name} in this session',
      'mcp.switchAria.all': 'Use {name} in all sessions',
      'mcp.switchTitle.session': 'Only this session. The change applies to the next model step; it does not disconnect the MCP server.',
      'mcp.switchTitle.all': 'Sets the default for every session, including new sessions; it does not disconnect the MCP server.',
      'mcp.saveFailed': 'Could not update the MCP switch. Try again.',
      'mcp.toolCount': '{count} tools',
      'chat.title': 'Chats',
      'chat.new': 'New chat',
      'chat.newAria': 'Start a new chat',
      'chat.listAria': 'Chats',
      'chat.emptyHint': 'Start a temporary chat that is not tied to a project',
      'chat.loading': 'Loading chats…',
      'chat.untitled': 'Untitled chat',
      'chat.newTitle': 'New chat',
      'chat.openAria': 'Open chat {title}',
      'chat.more': 'Chat actions',
      'chat.moreAria': 'Actions for {title}',
      'chat.createFailed': 'Could not start a chat. Try again.',
      'chat.time.now': 'Just now',
      'chat.time.minutes': '{n}m',
      'chat.time.hours': '{n}h',
      'chat.time.days': '{n}d',
      'chat.time.months': '{n}mo',
      'chat.time.years': '{n}y',
      'common.retry': 'Retry',
      'common.showMore': 'Show more',
      'common.collapse': 'Show less',
      'duration.lessThanSecond': '<1s',
      'duration.seconds': '{seconds}s',
      'duration.minutesSeconds': '{minutes}m {seconds}s',
      'duration.hoursMinutes': '{hours}h {minutes}m',
    };

    const zh = {
      'panel.title': '概览',
      'panel.refresh': '刷新概览',
      'panel.stale': '部分数据可能不是最新',
      'panel.scrollMore': '向下滚动查看更多',
      'header.openExplorer': '在 Explorer 中打开',
      'header.openExplorerTooltip': '在资源管理器中打开当前工作区',
      'header.noCwd': '当前会话没有可用的工作目录',
      'header.opened': '已在 Explorer 中打开',
      'header.openFailed': '无法打开 Explorer',
      'header.toggleOverview': '显示概览面板',
      'header.collapseOverview': '收起概览面板',
      'header.toggleSidebar': '打开侧边栏',
      'header.toggleSidebarWithRunning': '打开侧边栏，{count} 个子智能体运行中',
      'header.collapseSidebar': '收起侧边栏',
      'header.collapseSidebarWithRunning': '收起侧边栏，{count} 个子智能体运行中',
      'tab.title': '概览',
      'tab.titleWithRunning': '概览 · {count} 运行中',
      'guide.description': 'Git、余额、子智能体与 MCP 一目了然',
      'repo.unknownFolder': '工作区',
      'repo.notGit': '不是 Git 仓库',
      'repo.noBranch': '尚无分支',
      'repo.changedOne': '已更改 {count} 个文件',
      'repo.changedMany': '已更改 {count} 个文件',
      'repo.clean': '工作区干净',
      'repo.branchLabel': '当前分支',
      'repo.loading': '正在读取 Git 状态…',
      'repo.loadError': '无法读取工作区信息',
      'repo.context': '上下文',
      'repo.cache': '缓存命中',
      'repo.percent': '{value}%',
      'repo.contextBreakdown': '系统 {system} · 工具 {tools} · 消息 {messages}',
      'usage.title': '用量',
      'usage.balance': 'DeepSeek 余额',
      'usage.refresh': '刷新余额',
      'usage.loading': '正在读取余额…',
      'usage.signedOut': '未登录',
      'usage.unavailable': '账户服务不可用',
      'usage.failed': '余额读取失败',
      'usage.empty': '暂无钱包余额',
      'subagent.title': '子智能体',
      'subagent.countRunning': '{running} 运行中 · 共 {total}',
      'subagent.loading': '正在加载子智能体…',
      'subagent.empty': '当前会话还没有子智能体',
      'subagent.error': '子智能体加载失败',
      'subagent.partialError': '部分子智能体详情加载失败',
      'subagent.running': '运行中',
      'subagent.done': '已完成',
      'subagent.idle': '已停止',
      'subagent.external': '外部任务',
      'subagent.current': '当前',
      'subagent.openHint': '在侧栏打开对话',
      'subagent.openAria': '在侧栏打开 {label}',
      'subagent.openMain': '在主栏打开',
      'subagent.openMainAria': '在主栏打开 {label}',
      'subagent.externalHint': '外部任务无法作为本地会话打开',
      'subagent.effort.off': '关闭',
      'subagent.effort.low': '低',
      'subagent.effort.high': '高',
      'subagent.effort.max': '最大',
      'subagent.effortDefault': '默认',
      'mcp.title': 'MCP',
      'mcp.loading': '正在读取 MCP 状态…',
      'mcp.error': '无法读取 MCP 状态',
      'mcp.unavailable': 'MCP 服务不可用',
      'mcp.empty': '尚未配置 MCP 服务器',
      'mcp.helper.session': '仅保存到当前会话，切换后立即生效。',
      'mcp.helper.all': '保存为所有会话的默认值，新会话也会继承。',
      'mcp.scope.label': '应用范围',
      'mcp.scope.session': '当前会话',
      'mcp.scope.all': '所有会话',
      'mcp.switchAria.session': '在本会话使用 {name}',
      'mcp.switchAria.all': '在所有会话使用 {name}',
      'mcp.switchTitle.session': '仅影响当前会话，下一次模型步骤生效；不会断开 MCP 服务器。',
      'mcp.switchTitle.all': '设为所有会话的默认值，新会话也会继承；不会断开 MCP 服务器。',
      'mcp.saveFailed': 'MCP 开关更新失败，请重试。',
      'mcp.toolCount': '{count} 个工具',
      'chat.title': '聊天',
      'chat.new': '新聊天',
      'chat.newAria': '开始新聊天',
      'chat.listAria': '聊天列表',
      'chat.emptyHint': '发起一个不属于任何项目的临时聊天',
      'chat.loading': '正在加载聊天…',
      'chat.untitled': '未命名聊天',
      'chat.newTitle': '新聊天',
      'chat.openAria': '打开聊天 {title}',
      'chat.more': '聊天操作',
      'chat.moreAria': '{title} 的操作',
      'chat.createFailed': '无法新建聊天，请重试',
      'chat.time.now': '刚刚',
      'chat.time.minutes': '{n} 分钟',
      'chat.time.hours': '{n} 小时',
      'chat.time.days': '{n} 天',
      'chat.time.months': '{n} 个月',
      'chat.time.years': '{n} 年',
      'common.retry': '重试',
      'common.showMore': '显示更多',
      'common.collapse': '收起',
      'duration.lessThanSecond': '<1 秒',
      'duration.seconds': '{seconds} 秒',
      'duration.minutesSeconds': '{minutes} 分 {seconds} 秒',
      'duration.hoursMinutes': '{hours} 小时 {minutes} 分',
    };

    const DICTIONARIES = { en, zh, ja: en, es: en, fr: en, de: en, ru: en, pt: en };
    const IDENTITY = (value) => value;

    const CSS_TEXT = `
header:has([data-dso-header-controls]) [data-session-panel-toggle],
header:has([data-dso-header-controls]) [data-schedule-reminder-entry],
header:has([data-dso-header-controls]) [data-context-menu-trigger],
header:has([data-dso-header-controls]) [data-conversation-header-corner] {
  display: none !important;
}

/* Right-sidebar tab chips: size each chip to its own title instead of the
   docking kit's 80px floor. Chips keep their content width, and when the row
   fills up the strip wraps instead of hiding earlier titles behind its
   horizontal scroll. The right inset reserves the overlaid close button;
   a long title stops after roughly three CJK characters (3em of text plus
   the chip and fade insets) and fades out over the last 8px, while shorter
   labels keep their exact content width. */
[data-sidebar-right-panel] [data-dockkit-strip] [data-dockkit-tab] {
  box-sizing: border-box;
  flex: 0 0 auto;
  min-width: 0;
  max-width: calc(3em + 42px);
  padding-right: 24px;
}
[data-sidebar-right-panel] [data-dockkit-strip] [data-dockkit-tab][data-dockkit-tab-quiet="true"] {
  padding-right: 10px;
}
[data-sidebar-right-panel] [data-dockkit-strip] [data-dockkit-tab] [data-dockkit-tab-title] {
  box-sizing: border-box;
  flex: 0 1 auto;
  padding-right: 8px;
  mask-image: linear-gradient(to right, black calc(100% - 8px), transparent) !important;
  -webkit-mask-image: linear-gradient(to right, black calc(100% - 8px), transparent) !important;
}
[data-sidebar-right-panel] [data-dockkit-strip] {
  height: auto;
  align-items: flex-start;
}
[data-sidebar-right-panel] [data-dockkit-strip] [data-dockkit-strip-tabs] {
  flex-wrap: wrap;
  overflow-x: visible;
  row-gap: 2px;
  animation: none !important;
  mask-image: none !important;
  -webkit-mask-image: none !important;
}

/* The docking kit owns the tab markup and has no title tooltip of its own.
   A body portal bubble shows the untruncated label after the pointer rests on
   a tab for half a second, using the same tokens and delay as DSH's Tooltip. */
.dso-tab-tip {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  max-width: min(320px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow: auto;
  margin: 0;
  padding: 3px 7px;
  border-radius: var(--dsw-radius-sm, 6px);
  background: var(--dsw-alias-tooltip-bg, #1f2328);
  color: var(--dsw-alias-tooltip-label, #fff);
  font-size: 13px;
  line-height: 20px;
  white-space: pre-line;
  overflow-wrap: break-word;
  pointer-events: none;
  animation: dso-tab-tip-in 150ms var(--ds-ease-in-out, ease);
}
.dso-tab-tip[hidden] { display: none; }
@keyframes dso-tab-tip-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .dso-tab-tip { animation: none; } }

/* The always-visible Session panel occupies the old "Environment" spot beside
   the chat. Keep only the overview section there and drop the built-in
   Environment and activity sections plus the section header. The enclosing
   panel surface is removed too, so every overview card floats separately on
   the chat surface instead of being nested inside one large rounded box. */
[data-session-panel='docked'] {
  max-height: var(--dso-panel-max-height, calc(var(--dsh-conversation-viewport-height, 100dvh) - var(--dsh-composer-height, 152px) - 24px)) !important;
}
/* DSH paints the sticky composer seat above the chat aside layer, both at
   z-index 9. The docked panel may extend down to the input card's bottom edge,
   so where the seat's full-width fade reaches into the panel column it would
   cover the lower-left cards. Raise the aside above the seat only while the
   panel exists; the input card itself still ends before the panel. */
[data-chat-aside]:has([data-session-panel]) {
  z-index: 10 !important;
}
[data-session-panel] {
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  scrollbar-gutter: auto !important;
  scrollbar-width: none !important;
}
[data-session-panel]::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
[data-session-panel] [data-session-panel-section]:not([data-session-panel-section="session-overview"]) {
  display: none !important;
}
[data-session-panel] [data-session-panel-section="session-overview"] {
  margin: 0 !important;
  padding: 0 !important;
  border-top: 0 !important;
}
[data-session-panel] [data-session-panel-section="session-overview"] > div:has(> h2) {
  display: none !important;
}
[data-session-panel] .dso-root {
  height: auto;
  overflow: visible;
  background: transparent;
}
[data-session-panel] .dso-body {
  padding: 2px 8px 12px;
}

/* Windows display scaling shrinks the CSS viewport (a 3840px 4K window at
   300% is only 1280px wide). With the adaptive chat column near its widest
   880px there is no room for DSH to dock the default 348px panel gutter, so
   it falls back to an overlay that covers the transcript. Up to 1500px,
   use a compact dock (32px clear, 8px edge, 276px panel = 316px reserve)
   and limit the chat column so the measured scrollport keeps 32px composer
   clearance, that 316px reserve and an 8px safety margin (356px). A 454px
   floor keeps the transcript readable; below that, DSH's overlay fallback
   remains. Above 1500px, keep the default dock metrics and cap only a saved
   chat width that would not leave 32px composer clearance, the 348px
   reserve and 8px safety (388px); the widest 880px column then fits from
   about 1547px. Embedded conversations manage their own width and are left
   alone. */
@media (max-width: 1500px) {
  [data-conversation-content]:not([data-conversation-variant='embedded']) {
    --dso-narrow-chat-width: min(
      var(--dsh-chat-user-width, clamp(680px, calc(var(--dsh-conversation-column-width, 1000px) * 0.64), 880px)),
      max(454px, calc(var(--dsh-conversation-viewport-width) - 356px))
    );
    --dsh-chat-content-width: var(--dso-narrow-chat-width) !important;
    --dsh-chat-content-width-resolved: var(--dso-narrow-chat-width) !important;
    --panel-clear: 32px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 276px !important;
  }
  [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel],
  [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel-probe] {
    --panel-clear: 32px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 276px !important;
  }
}
@media (min-width: 1501px) {
  [data-conversation-content]:not([data-conversation-variant='embedded']) {
    --dso-wide-chat-width: min(
      var(--dsh-chat-user-width, clamp(680px, calc(var(--dsh-conversation-column-width, 1000px) * 0.64), 880px)),
      max(680px, calc(var(--dsh-conversation-viewport-width) - 388px))
    );
    --dsh-chat-content-width: var(--dso-wide-chat-width) !important;
    --dsh-chat-content-width-resolved: var(--dso-wide-chat-width) !important;
  }
}

.dso-scroll-hint {
  position: sticky;
  bottom: 10px;
  z-index: 4;
  height: 0;
  pointer-events: none;
}
.dso-scroll-hint[data-visible="false"] { display: none; }
.dso-scroll-hint-button {
  position: absolute;
  bottom: 0;
  left: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l3, var(--dso-border));
  border-radius: 999px;
  background: var(--dsw-alias-button-floating-fill, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-elevation-panel);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  pointer-events: auto;
  transform: translateX(-50%);
}
.dso-scroll-hint-button:hover {
  background: var(--dsw-alias-button-floating-hover, var(--dsw-alias-bg-layer-1));
}
.dso-scroll-hint-button:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
}
.dso-scroll-hint-button svg { display: block; flex: none; }

/* Left-sidebar "Chats": project-less sessions sit above the shipped workspace
   browser. The section is portaled into the browser root from a sidebar footer
   slot, so the original workspace list keeps its own state and behavior. */
[data-dso-chat-ready] [data-sidebar-list-area] div:has(> span > [data-row-key="workspace:"]) {
  display: none !important;
}
.dso-chat-slot {
  order: -1;
  flex: none;
  min-width: 0;
}
.dso-chat-section {
  /* The chat section is portalled outside .dso-root; give its spinner the
     accent token that the shared .dso-spinner rule expects. */
  --dso-accent: var(--dsw-alias-brand-primary);
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding-bottom: 4px;
  color: var(--dsw-alias-label-primary);
}
.dso-chat-header {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 4px 0 var(--dsh-sidebar-row-padding, 12px);
  box-sizing: border-box;
  color: var(--dsw-alias-label-tertiary);
}
.dso-chat-heading {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  /* Match the built-in sidebar section label: it inherits the sidebar's 14px
     regular face and only sets its 20px line height. */
  font-size: inherit;
  font-weight: inherit;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-chat-add {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
@media (hover: hover) {
  .dso-chat-add:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dso-chat-add:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dso-chat-add:disabled { cursor: default; opacity: 0.55; }
.dso-chat-add svg { display: block; flex: none; }
.dso-chat-add .dso-spinner { width: 13px; height: 13px; }
.dso-chat-error {
  padding: 0 var(--dsh-sidebar-row-padding, 12px) 6px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 11.5px;
  line-height: 1.4;
}
.dso-chat-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: min(260px, 32vh);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent) transparent;
  padding: 0 0 2px;
}
.dso-chat-row {
  display: flex;
  align-items: center;
  gap: var(--dsh-sidebar-label-gap, 6px);
  flex: none;
  box-sizing: border-box;
  height: 32px;
  padding: 0 8px 0 var(--dsh-sidebar-row-padding, 12px);
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  outline: none;
}
@media (hover: hover) {
  .dso-chat-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.dso-chat-row[aria-current="page"] { background: var(--dsw-alias-interactive-bg-hover); }
.dso-chat-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dso-chat-state {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 20px;
}
.dso-chat-state .dso-agent-status { width: 16px; height: 20px; }
.dso-chat-state .dso-session-spinner {
  width: 14px;
  height: 14px;
  border-width: 1.8px;
  border-style: solid;
  border-color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 22%, transparent);
  border-top-color: var(--dsw-alias-label-tertiary);
  border-right-color: var(--dsw-alias-label-tertiary);
}
.dso-chat-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-chat-time {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 1;
  white-space: nowrap;
}
.dso-chat-more {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
@media (hover: hover) {
  .dso-chat-row:hover .dso-chat-time,
  .dso-chat-row:focus-within .dso-chat-time { display: none; }
  .dso-chat-row:hover .dso-chat-more,
  .dso-chat-row:focus-within .dso-chat-more { display: inline-flex; }
}
@media (hover: none) {
  .dso-chat-time { display: none; }
  .dso-chat-more { display: inline-flex; }
}
.dso-chat-more:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dso-chat-more:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dso-chat-empty {
  padding: 0 var(--dsh-sidebar-row-padding, 12px) 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 1.45;
}
@media (prefers-reduced-motion: reduce) {
  .dso-chat-add { transition: none; }
}

/* Session rows in the Workspace browser use the same gray ring for a running
   session (or a running child agent) as the Chats rows. The DSH state dot is
   replaced by this ring while ongoing; terminal states leave the leading
   slot empty. */
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="ongoing"] {
  box-sizing: border-box !important;
  display: inline-block !important;
  width: 15px !important;
  height: 15px !important;
  border: 1.8px solid color-mix(in srgb, var(--dsw-alias-label-tertiary) 22%, transparent) !important;
  border-top-color: var(--dsw-alias-label-tertiary) !important;
  border-right-color: var(--dsw-alias-label-tertiary) !important;
  border-radius: 50% !important;
  animation: dso-spin 780ms linear infinite !important;
}
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="ongoing"] > * {
  display: none !important;
}
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="done"],
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="warning"],
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="error"],
[data-sidebar-list-area] [data-row-key^="session:"] [data-state="idle"] {
  display: none !important;
}

.dso-header-controls {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  margin-right: -16px;
}

.dso-icon-button {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, opacity 140ms ease;
}
.dso-icon-button svg { display: block; flex: none; }
@media (hover: hover) {
  .dso-icon-button:hover {
    background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
    color: var(--dsw-alias-label-primary);
  }
}
.dso-icon-button:active { background: color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); }
.dso-icon-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dso-icon-button:disabled { opacity: 0.42; cursor: default; }
.dso-icon-button[data-spinning="true"] svg { animation: dso-spin 900ms linear infinite; }

.dso-header-badge {
  position: absolute;
  top: 0;
  right: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 15px;
  height: 15px;
  padding: 0 3px;
  border: 1.5px solid var(--dsw-alias-bg-base);
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
  font-size: 9px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  pointer-events: none;
}

.dso-header-feedback {
  position: absolute;
  top: calc(100% + 9px);
  right: 0;
  z-index: 80;
  max-width: 260px;
  padding: 6px 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 9px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
}
.dso-header-feedback[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }

.dso-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.dso-root {
  --dso-ink: var(--dsw-alias-label-primary);
  --dso-muted: var(--dsw-alias-label-secondary);
  /* Use DSH's own card and border tokens so the overview follows every theme
     change instead of carrying a separate hand-tinted palette. */
  --dso-border: var(--dsw-alias-border-l2, color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent));
  --dso-card-bg: var(--dsw-alias-card-fill, color-mix(in srgb, var(--dsw-alias-label-primary) 4%, var(--dsw-alias-bg-base)));
  --dso-soft-bg: var(--dsw-alias-card-fill-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent));
  --dso-line: var(--dsw-alias-border-l2, color-mix(in srgb, var(--dsw-alias-label-primary) 11%, transparent));
  --dso-tile-bg: var(--dsw-alias-card-tile-fill, color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent));
  /* Semantic states stay recognisable; mixing in the label ink keeps the small
     numerals and status glyphs legible on a light surface. */
  --dso-green: color-mix(in srgb, var(--dsw-alias-state-success-primary) 64%, var(--dsw-alias-label-primary));
  --dso-red: color-mix(in srgb, var(--dsw-alias-state-error-primary) 78%, var(--dsw-alias-label-primary));
  --dso-amber: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 60%, var(--dsw-alias-label-primary));
  --dso-accent: var(--dsw-alias-brand-primary);
  box-sizing: border-box;
  container-type: inline-size;
  height: 100%;
  min-height: 0;
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dso-ink);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.45;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dso-ink) 22%, transparent) transparent;
}
.dso-root *, .dso-root *::before, .dso-root *::after { box-sizing: border-box; }
.dso-root::-webkit-scrollbar { width: 8px; }
.dso-root::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dso-ink) 20%, transparent);
  background-clip: padding-box;
}

.dso-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 12px 12px 26px;
}

.dso-stale {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 7px 10px;
  border: 1px solid color-mix(in srgb, var(--dso-amber) 32%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dso-amber) 10%, transparent);
  color: var(--dso-ink);
  font-size: 11.5px;
  line-height: 1.4;
}
.dso-stale > span { flex: 1; min-width: 0; }

.dso-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--dso-border);
  border-radius: 16px;
  background: var(--dso-card-bg);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--dso-ink) 4%, transparent);
}

.dso-repo-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.dso-repo-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: var(--dso-tile-bg);
  color: var(--dso-muted);
}
.dso-repo-name {
  min-width: 0;
  overflow: hidden;
  color: var(--dso-ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.005em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-repo-facts {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--dso-border);
  min-width: 0;
}
.dso-fact {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  min-height: 20px;
  color: var(--dso-muted);
  font-size: 12px;
}
.dso-fact-icon { display: inline-flex; flex: none; opacity: 0.82; }
.dso-fact-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dso-fact-main {
  min-width: 0;
  overflow: hidden;
  color: var(--dso-ink);
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-fact-value {
  flex: none;
  margin-left: auto;
  color: var(--dso-ink);
  font-weight: 500;
  white-space: nowrap;
}
.dso-fact-indent { padding-left: 21px; }
/* Cache label and rate sit together on the left, separated by two spaces. */
.dso-tabular { font-variant-numeric: tabular-nums; }
.dso-diff {
  display: inline-flex;
  flex: none;
  gap: 6px;
  margin-left: auto;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dso-add { color: var(--dso-green); }
.dso-del { color: var(--dso-red); }
.dso-progress {
  flex: 1;
  min-width: 30px;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dso-line);
}
.dso-progress > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: color-mix(in srgb, var(--dso-ink) 64%, transparent);
}
.dso-error-text { color: var(--dso-red); }

.dso-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 22px;
}
.dso-card-head--plain { margin-bottom: 10px; }
.dso-card-title {
  margin: 0;
  color: var(--dso-ink);
  font-size: 12px;
  font-weight: 600;
}
.dso-card-action {
  flex: none;
  width: 24px;
  height: 24px;
  margin-left: auto;
  margin-right: -4px;
  border-radius: 7px;
  color: var(--dso-muted);
}
.dso-section-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  margin: 0;
  padding: 2px 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dso-section-toggle:focus-visible { outline: 2px solid var(--dso-accent); outline-offset: 2px; }
.dso-section-title {
  overflow: hidden;
  color: var(--dso-ink);
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-chevron {
  display: inline-flex;
  flex: none;
  color: var(--dso-muted);
  transition: transform 150ms ease;
}
.dso-chevron[data-open="true"] { transform: rotate(90deg); }
.dso-section-aside {
  margin-left: auto;
  overflow: hidden;
  color: var(--dso-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-section-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 8px;
  min-width: 0;
}
.dso-list-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 32px;
  margin: 6px 0 0;
  padding: 5px 10px;
  border: 1px solid var(--dso-border);
  border-radius: 10px;
  background: var(--dso-soft-bg);
  color: var(--dso-muted);
  font: inherit;
  font-size: 11px;
  line-height: 1.4;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.dso-list-toggle:hover {
  background: color-mix(in srgb, var(--dso-ink) 7%, var(--dso-card-bg));
  color: var(--dso-ink);
}
.dso-list-toggle:focus-visible { outline: 2px solid var(--dso-accent); outline-offset: 2px; }
.dso-list-toggle svg { flex: none; }

.dso-usage-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 32px;
}
.dso-usage-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: var(--dso-tile-bg);
  color: var(--dso-muted);
}
.dso-usage-label {
  min-width: 0;
  overflow: hidden;
  color: var(--dso-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-usage-value {
  flex: none;
  margin-left: auto;
  color: var(--dso-ink);
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dso-usage-value:not([data-ready="true"]) { color: var(--dso-muted); font-size: 12px; font-weight: 500; }
.dso-usage-value.dso-error-text { color: var(--dso-red); }
.dso-usage-retry { font-size: 11px; }

.dso-notice {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 36px;
  padding: 8px 6px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dso-ink) 3%, transparent);
  color: var(--dso-muted);
  font-size: 11.5px;
  line-height: 1.45;
  text-align: center;
}
.dso-notice[data-error="true"] { color: var(--dso-red); }
.dso-inline-button {
  flex: none;
  margin: 0;
  padding: 0 2px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dso-accent);
  font: inherit;
  cursor: pointer;
}
.dso-inline-button:hover { text-decoration: underline; }
.dso-inline-button:focus-visible { outline: 2px solid var(--dso-accent); outline-offset: 2px; }

.dso-agent-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 -6px;
  padding: 0 2px;
}
.dso-agent-item {
  display: flex;
  align-items: stretch;
  min-width: 0;
  border-radius: 10px;
  transition: background 120ms ease;
}
@media (hover: hover) {
  .dso-agent-item:hover:not([data-external="true"]) {
    background: var(--dsw-alias-interactive-bg-hover, var(--dso-soft-bg));
  }
}
.dso-agent-item[data-current="true"] { background: color-mix(in srgb, var(--dso-accent) 8%, transparent); }
.dso-agent-row {
  appearance: none;
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 8px;
  min-width: 0;
  width: auto;
  margin: 0;
  padding: 8px 6px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dso-agent-row:focus-visible { outline: 2px solid var(--dso-accent); outline-offset: -2px; }
.dso-agent-row:disabled { cursor: default; opacity: 0.72; }
.dso-agent-open-main {
  appearance: none;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  width: 24px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dso-muted);
  cursor: pointer;
  opacity: 0.68;
  transition: background 120ms ease, color 120ms ease, opacity 120ms ease;
}
.dso-agent-open-main svg { display: block; flex: none; }
@media (hover: hover) {
  .dso-agent-open-main:hover {
    background: color-mix(in srgb, var(--dso-ink) 7%, transparent);
    color: var(--dso-accent);
    opacity: 1;
  }
}
.dso-agent-open-main:focus-visible {
  outline: 2px solid var(--dso-accent);
  outline-offset: -2px;
  opacity: 1;
}
.dso-agent-body { min-width: 0; }
.dso-agent-title {
  display: -webkit-box;
  overflow: hidden;
  color: var(--dso-ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
.dso-agent-meta {
  display: block;
  margin-top: 3px;
  color: var(--dso-muted);
  font-size: 10.5px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.dso-agent-duration {
  align-self: start;
  margin-top: 2px;
  color: var(--dso-muted);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dso-agent-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}
.dso-agent-status[data-kind="done"] { color: var(--dso-green); }
.dso-agent-status[data-kind="idle"] { color: var(--dso-muted); opacity: 0.8; }
.dso-agent-status[data-kind="running"] { color: var(--dso-accent); }
.dso-agent-spinner { width: 15px; height: 15px; }
.dso-agent-status .dso-agent-spinner {
  border-color: color-mix(in srgb, currentColor 20%, transparent);
  border-top-color: currentColor;
  border-right-color: currentColor;
}
.dso-spinner {
  box-sizing: border-box;
  display: block;
  width: 13px;
  height: 13px;
  border: 1.8px solid color-mix(in srgb, var(--dso-accent) 20%, transparent);
  border-top-color: var(--dso-accent);
  border-right-color: var(--dso-accent);
  border-radius: 50%;
  animation: dso-spin 780ms linear infinite;
  will-change: transform;
}

.dso-mcp-scope {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  margin: 0 0 8px;
}
.dso-mcp-scope-label {
  color: var(--dso-muted);
  font-size: 10.5px;
  line-height: 1.4;
  white-space: nowrap;
}
.dso-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--dso-soft-bg);
}
.dso-segmented button {
  appearance: none;
  margin: 0;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dso-muted);
  font: inherit;
  font-size: 10.5px;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.dso-segmented button[aria-pressed="true"] {
  background: var(--dsw-alias-bg-base, var(--dso-card-bg));
  color: var(--dso-ink);
  font-weight: 500;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--dso-ink) 10%, transparent);
}
.dso-segmented button:hover:not([aria-pressed="true"]) { color: var(--dso-ink); }
.dso-segmented button:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dso-accent));
  outline-offset: 1px;
}
.dso-mcp-hint {
  margin: 0 0 7px;
  color: var(--dso-muted);
  font-size: 10.5px;
  line-height: 1.45;
}
.dso-mcp-list { display: flex; flex-direction: column; min-width: 0; }
.dso-mcp-row {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 42px;
  padding: 6px 2px;
  border-top: 1px solid var(--dso-border);
}
.dso-mcp-row:first-child { border-top: 0; }
.dso-mcp-copy {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.dso-mcp-dot {
  flex: none;
  align-self: center;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dso-muted);
  opacity: 0.42;
}
.dso-mcp-row[data-tone="ok"] .dso-mcp-dot {
  background: var(--dso-green);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dso-green) 14%, transparent);
  opacity: 1;
}
.dso-mcp-row[data-tone="warn"] .dso-mcp-dot {
  background: var(--dso-amber);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dso-amber) 14%, transparent);
  opacity: 1;
}
.dso-mcp-row[data-tone="error"] .dso-mcp-dot {
  background: var(--dso-red);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dso-red) 14%, transparent);
  opacity: 1;
}
.dso-mcp-name {
  min-width: 0;
  overflow: hidden;
  color: var(--dso-ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dso-mcp-error {
  margin-top: 6px;
  color: var(--dso-red);
  font-size: 11px;
  line-height: 1.4;
}
.dso-switch {
  position: relative;
  flex: none;
  align-self: center;
  width: 32px;
  height: 18px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dso-ink) 18%, transparent);
  cursor: pointer;
  transition: background 140ms ease;
}
.dso-switch[aria-checked="true"] { background: var(--dsw-alias-state-business-primary, var(--dso-accent)); }
.dso-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--dsw-static-neutral-00, #fff);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--dso-ink) 28%, transparent);
  transition: transform 140ms ease;
}
.dso-switch[aria-checked="true"] .dso-switch-thumb { transform: translateX(14px); }
.dso-switch:focus-visible { outline: 2px solid var(--dso-accent); outline-offset: 2px; }
.dso-switch:disabled { cursor: default; opacity: 0.5; }

@container (max-width: 330px) {
  .dso-body { padding-left: 9px; padding-right: 9px; }
  .dso-card { padding: 12px; border-radius: 14px; }
  .dso-repo-facts { gap: 8px; }
}

@keyframes dso-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .dso-spinner:not(.dso-agent-spinner):not(.dso-session-spinner), .dso-icon-button[data-spinning="true"] svg { animation: none; }
  .dso-chevron, .dso-icon-button, .dso-agent-item, .dso-agent-open-main, .dso-switch, .dso-switch-thumb, .dso-segmented button, .dso-list-toggle { transition: none; }
}
`;

    function cx(...classes) {
      return classes.filter(Boolean).join(' ');
    }

    function Icon({ name, size = 16, strokeWidth = 1.65 }) {
      const props = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: false,
      };
      switch (name) {
        case 'folder':
          return h('svg', props,
            h('path', { d: 'M3.5 7.5A2.5 2.5 0 0 1 6 5h4.2l1.8 2h6A2.5 2.5 0 0 1 20.5 9.5v7A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z' }));
        case 'panel-right':
          return h('svg', props,
            h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5 }),
            h('path', { d: 'M15 4.5v15' }));
        case 'overview-panel':
          return h('svg', props,
            h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 3 }),
            h('path', { d: 'M14.5 4.5v6.5h6' }));
        case 'refresh':
          return h('svg', props,
            h('path', { d: 'M20 11a8 8 0 0 0-14.7-3.9L4 9' }),
            h('path', { d: 'M4 4v5h5' }),
            h('path', { d: 'M4 13a8 8 0 0 0 14.7 3.9L20 15' }),
            h('path', { d: 'M20 20v-5h-5' }));
        case 'branch':
          return h('svg', props,
            h('circle', { cx: 6, cy: 5, r: 2.2 }),
            h('circle', { cx: 6, cy: 19, r: 2.2 }),
            h('circle', { cx: 18, cy: 7, r: 2.2 }),
            h('path', { d: 'M6 7.2v9.6' }),
            h('path', { d: 'M18 9.2c0 4.4-4 5.5-9.8 6.2' }));
        case 'pencil':
          return h('svg', props,
            h('path', { d: 'M4.5 19.5h4l10.4-10.4a2.1 2.1 0 0 0-3-3L5.5 16.5z' }),
            h('path', { d: 'M14.2 7.8l3 3' }));
        case 'gauge':
          return h('svg', props,
            h('path', { d: 'M4 15.5a8 8 0 1 1 16 0' }),
            h('path', { d: 'M12 14l3.6-4.2' }),
            h('circle', { cx: 12, cy: 14, r: 1.2, fill: 'currentColor', stroke: 'none' }));
        case 'wallet':
          return h('svg', props,
            h('rect', { x: 3.5, y: 6, width: 17, height: 13, rx: 3 }),
            h('path', { d: 'M16 11.3h4.5v3.7H16a1.8 1.8 0 0 1 0-3.7z' }),
            h('path', { d: 'M6.5 6V5.2A1.7 1.7 0 0 1 8.2 3.5h7.6' }));
        case 'chevron-right':
          return h('svg', props, h('path', { d: 'M9 6l6 6-6 6' }));
        case 'chevron-down':
          return h('svg', props, h('path', { d: 'M6 9l6 6 6-6' }));
        case 'chevron-up':
          return h('svg', props, h('path', { d: 'M6 15l6-6 6 6' }));
        case 'arrow-up-right':
          return h('svg', props,
            h('path', { d: 'M7 17L17 7' }),
            h('path', { d: 'M8.5 7H17v8.5' }));
        case 'plus':
          return h('svg', props,
            h('path', { d: 'M12 5v14' }),
            h('path', { d: 'M5 12h14' }));
        case 'more':
          return h('svg', props,
            h('circle', { cx: 5.5, cy: 12, r: 1.35, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 12, cy: 12, r: 1.35, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 18.5, cy: 12, r: 1.35, fill: 'currentColor', stroke: 'none' }));
        case 'check':
          return h('svg', props, h('path', { d: 'M5.5 12.5l4.2 4.2L18.8 6.8' }));
        case 'overview':
          return h('svg', props,
            h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 3 }),
            h('path', { d: 'M3.5 9.5h17' }),
            h('path', { d: 'M8 13.5h8' }),
            h('path', { d: 'M8 16.5h5' }));
        default:
          return null;
      }
    }

    function AgentStatus({ state, spin = false }) {
      if (spin || state === 'running') {
        return h('span', { className: 'dso-agent-status', 'data-kind': state, 'aria-hidden': true },
          h('span', { className: 'dso-spinner dso-agent-spinner' }));
      }
      if (state === 'done') {
        return h('span', { className: 'dso-agent-status', 'data-kind': 'done', 'aria-hidden': true },
          h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', focusable: false },
            h('circle', { cx: 12, cy: 12, r: 8.5 }),
            h('path', { d: 'M8.2 12.3l2.5 2.5 5.2-5.2' })));
      }
      return h('span', { className: 'dso-agent-status', 'data-kind': 'idle', 'aria-hidden': true },
        h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, focusable: false },
          h('circle', { cx: 12, cy: 12, r: 8.5 }),
          h('circle', { cx: 12, cy: 12, r: 2.6, fill: 'currentColor', stroke: 'none' })));
    }

    function Notice({ children, error = false, actionLabel, onAction }) {
      return h('div', { className: 'dso-notice', 'data-error': error ? 'true' : undefined, role: error ? 'alert' : undefined },
        h('span', null, children),
        actionLabel && onAction
          ? h('button', { type: 'button', className: 'dso-inline-button', onClick: onAction }, actionLabel)
          : null);
    }

    function Section({ title, aside, defaultOpen = true, children }) {
      const [open, setOpen] = useState(defaultOpen);
      const headingId = useId();
      const panelId = useId();
      return h('section', { className: 'dso-card', 'aria-labelledby': headingId },
        h('div', { className: 'dso-card-head' },
          h('button', {
            type: 'button',
            className: 'dso-section-toggle',
            'aria-expanded': open,
            'aria-controls': panelId,
            onClick: () => { setOpen((value) => !value); },
          },
          h('span', { id: headingId, className: 'dso-section-title' }, title),
          h('span', { className: 'dso-chevron', 'data-open': open ? 'true' : undefined, 'aria-hidden': true },
            h(Icon, { name: 'chevron-right', size: 12 }))),
          aside !== undefined && aside !== null && aside !== ''
            ? h('span', { className: 'dso-section-aside' }, aside)
            : null),
        open ? h('div', { id: panelId, className: 'dso-section-body' }, children) : null);
    }

    function ListToggle({ expanded, onToggle, t }) {
      return h('button', {
        type: 'button',
        className: 'dso-list-toggle',
        'aria-expanded': expanded,
        onClick: onToggle,
      },
      h(Icon, { name: expanded ? 'chevron-up' : 'chevron-down', size: 14 }),
      h('span', null, t(expanded ? 'common.collapse' : 'common.showMore')));
    }

    function AgentRow({ agent, isCurrent, onOpen, onOpenMain, t }) {
      const stateLabel = agent.external
        ? t('subagent.external')
        : agent.running
          ? t('subagent.running')
          : agent.completed
            ? t('subagent.done')
            : t('subagent.idle');
      const metaParts = [];
      if (agent.name) metaParts.push(agent.name);
      let modelLabel = '';
      if (agent.model) {
        const modelName = String(agent.model).split('/').pop() || String(agent.model);
        const effort = typeof agent.reasoningEffort === 'string'
          ? agent.reasoningEffort.trim().toLowerCase()
          : '';
        modelLabel = `${modelName} / ${effort || 'default'}`;
        metaParts.push(modelLabel);
      }
      const meta = metaParts.join(' · ').replace(' / ', '\u00a0/\u00a0');
      const duration = Number.isFinite(agent.durationMs) ? formatDuration(agent.durationMs, t) : '';
      const accessible = [agent.label, agent.name, stateLabel, modelLabel, duration].filter(Boolean).join(', ');
      const disabled = agent.external;
      const style = agent.depth > 0 ? { paddingLeft: 6 + Math.min(agent.depth, 4) * 11 } : undefined;
      return h('div', {
        className: 'dso-agent-item',
        'data-current': isCurrent ? 'true' : undefined,
        'data-external': disabled ? 'true' : undefined,
      },
      h('button', {
        type: 'button',
        className: 'dso-agent-row',
        style,
        disabled,
        'aria-current': isCurrent ? 'page' : undefined,
        'aria-label': disabled ? `${accessible}. ${t('subagent.externalHint')}` : t('subagent.openAria', { label: accessible }),
        title: disabled ? t('subagent.externalHint') : `${t('subagent.openHint')} — ${accessible}`,
        onClick: disabled ? undefined : () => { onOpen(agent); },
      },
      h(AgentStatus, { state: agent.running ? 'running' : agent.completed ? 'done' : 'idle' }),
        h('span', { className: 'dso-agent-body' },
          h('span', { className: 'dso-agent-title' }, agent.label),
          meta ? h('span', { className: 'dso-agent-meta', title: modelLabel || meta }, meta) : null),
      duration ? h('span', { className: 'dso-agent-duration', 'aria-hidden': true }, duration) : null),
      disabled
        ? null
        : h('button', {
          type: 'button',
          className: 'dso-agent-open-main',
          'aria-label': t('subagent.openMainAria', { label: accessible }),
          title: `${t('subagent.openMain')} — ${accessible}`,
          onClick: () => { onOpenMain(agent); },
        }, h(Icon, { name: 'arrow-up-right', size: 13 })));
    }

    function SubagentsSection({ agents, runningCount, loading, error, partialError, currentSessionId, t, onOpen, onOpenMain, onRetry }) {
      const [showAll, setShowAll] = useState(false);
      let aside = '';
      if (loading) aside = '…';
      else if (error) aside = '—';
      else if (runningCount > 0) aside = t('subagent.countRunning', { running: runningCount, total: agents.length });
      else aside = String(agents.length);

      let body;
      if (loading) body = h(Notice, null, t('subagent.loading'));
      else if (error) body = h(Notice, { error: true, actionLabel: t('common.retry'), onAction: onRetry }, t('subagent.error'));
      else if (agents.length === 0) body = h(Notice, null, t('subagent.empty'));
      else {
        const visibleAgents = showAll ? agents : agents.slice(0, LIST_LIMIT);
        const list = h('div', { className: 'dso-agent-list' },
          visibleAgents.map((agent) => h(AgentRow, {
            key: agent.id,
            agent,
            isCurrent: agent.id === currentSessionId,
            onOpen,
            onOpenMain,
            t,
          })));
        const toggle = agents.length > LIST_LIMIT
          ? h(ListToggle, {
            expanded: showAll,
            onToggle: () => { setShowAll((value) => !value); },
            t,
          })
          : null;
        body = h(React.Fragment, null,
          list,
          toggle,
          partialError
            ? h(Notice, { actionLabel: t('common.retry'), onAction: onRetry }, t('subagent.partialError'))
            : null);
      }
      return h(Section, { title: t('subagent.title'), aside, defaultOpen: true }, body);
    }

    function mcpTone(state) {
      if (state === 'connected') return 'ok';
      if (state === 'failed') return 'error';
      if (state === 'connecting' || state === 'reconnecting' || state === 'waiting-credentials' || state === 'waiting-authorization') return 'warn';
      return 'idle';
    }

    function McpRow({ server, t, onToggle, busy, scope, checked }) {
      const enabled = checked === true;
      const activeScope = scope === 'all' ? 'all' : 'session';
      const toolText = Number.isFinite(server.toolCount) ? ` · ${t('mcp.toolCount', { count: server.toolCount })}` : '';
      const detail = `${server.name}${toolText}`;
      return h('div', {
        className: 'dso-mcp-row',
        'data-tone': mcpTone(server.state),
        title: detail,
      },
      h('span', { className: 'dso-mcp-dot', 'aria-hidden': true }),
      h('span', { className: 'dso-mcp-copy' },
        h('span', { className: 'dso-mcp-name' }, server.name)),
      h('button', {
        type: 'button',
        role: 'switch',
        className: 'dso-switch',
        'aria-checked': enabled,
        'aria-label': t(`mcp.switchAria.${activeScope}`, { name: server.name }),
        title: t(`mcp.switchTitle.${activeScope}`),
        disabled: busy === true || typeof onToggle !== 'function',
        onClick: () => { onToggle(server, !enabled, activeScope); },
      }, h('span', { className: 'dso-switch-thumb', 'aria-hidden': true })));
    }

    function McpSection({ snapshot, t, onRetry, onToggle, busyServers, toggleError, scope = 'session', onScopeChange }) {
      const [showAll, setShowAll] = useState(false);
      const data = snapshot.data;
      const mcp = data ? data.mcp : null;
      const loading = snapshot.loading && !data;
      const errored = Boolean(snapshot.error && !data);
      const activeScope = scope === 'all' ? 'all' : 'session';
      let aside = '…';
      if (!loading) {
        if (errored || !mcp || mcp.available === false) aside = '—';
        else {
          const count = activeScope === 'all'
            ? (Array.isArray(mcp.servers) ? mcp.servers.filter((server) => server.defaultEnabled === true).length : 0)
            : Number.isFinite(mcp.enabled) ? mcp.enabled : mcp.connected;
          aside = `${count}/${mcp.total}`;
        }
      }

      let body;
      if (loading) body = h(Notice, null, t('mcp.loading'));
      else if (errored) body = h(Notice, { error: true, actionLabel: t('common.retry'), onAction: onRetry }, t('mcp.error'));
      else if (!mcp || mcp.available === false) body = h(Notice, null, t('mcp.unavailable'));
      else if (!Array.isArray(mcp.servers) || mcp.servers.length === 0) body = h(Notice, null, t('mcp.empty'));
      else {
        const busy = busyServers || {};
        const servers = mcp.servers;
        const visibleServers = showAll ? servers : servers.slice(0, LIST_LIMIT);
        body = h(React.Fragment, null,
          h('div', { className: 'dso-mcp-scope' },
            h('span', { className: 'dso-mcp-scope-label' }, t('mcp.scope.label')),
            h('div', { className: 'dso-segmented', role: 'group', 'aria-label': t('mcp.scope.label') },
              h('button', {
                type: 'button',
                'aria-pressed': activeScope === 'session',
                onClick: () => { if (typeof onScopeChange === 'function') onScopeChange('session'); },
              }, t('mcp.scope.session')),
              h('button', {
                type: 'button',
                'aria-pressed': activeScope === 'all',
                onClick: () => { if (typeof onScopeChange === 'function') onScopeChange('all'); },
              }, t('mcp.scope.all')))),
          h('p', { className: 'dso-mcp-hint' }, t(`mcp.helper.${activeScope}`)),
          h('div', { className: 'dso-mcp-list' }, visibleServers.map((server) => h(McpRow, {
            key: server.name,
            server,
            t,
            onToggle,
            scope: activeScope,
            checked: activeScope === 'all' ? server.defaultEnabled === true : server.enabled === true,
            busy: busy[server.name] === true,
          }))),
          servers.length > LIST_LIMIT
            ? h(ListToggle, {
              expanded: showAll,
              onToggle: () => { setShowAll((value) => !value); },
              t,
            })
            : null,
          toggleError ? h('div', { className: 'dso-mcp-error', role: 'alert' }, t('mcp.saveFailed')) : null);
      }

      return h(Section, { title: t('mcp.title'), aside, defaultOpen: true }, body);
    }

    function usageValue(payload, localeId, t) {
      if (!payload) return { text: t('usage.loading'), ready: false };
      if (payload.status === 'signed-out') return { text: t('usage.signedOut'), ready: false };
      if (payload.status === 'unavailable') return { text: t('usage.unavailable'), ready: false };
      if (payload.status === 'failed') return { text: t('usage.failed'), ready: false, failed: true };
      if (payload.status !== 'ready') return { text: t('usage.failed'), ready: false, failed: true };
      const totals = walletTotals(payload);
      if (totals.length === 0) return { text: t('usage.empty'), ready: false };
      const text = totals.map((item) => formatMoney(item.currency, item.amount, localeId)).join(' · ');
      return { text, ready: true };
    }

    function UsageCard({ account, localeId, t, onRetry, onRefresh }) {
      const data = account.data;
      const loading = account.loading && !data;
      const errored = Boolean(account.error && !data);
      const refreshing = account.loading === true;
      const result = loading
        ? { text: t('usage.loading'), ready: false }
        : errored
          ? { text: t('usage.failed'), ready: false, failed: true }
          : usageValue(data, localeId, t);
      return h('section', { className: 'dso-card' },
        h('div', { className: 'dso-card-head dso-card-head--plain' },
          h('h3', { className: 'dso-card-title' }, t('usage.title')),
          h('button', {
            type: 'button',
            className: 'dso-icon-button dso-card-action',
            'aria-label': t('usage.refresh'),
            title: t('usage.refresh'),
            'aria-busy': refreshing ? 'true' : undefined,
            'data-spinning': refreshing ? 'true' : undefined,
            disabled: refreshing,
            onClick: onRefresh,
          }, h(Icon, { name: 'refresh', size: 14 }))),
        h('div', { className: 'dso-usage-row' },
          h('span', { className: 'dso-usage-icon', 'aria-hidden': true }, h(Icon, { name: 'wallet', size: 15 })),
          h('span', { className: 'dso-usage-label' }, t('usage.balance')),
          h('span', {
            className: cx('dso-usage-value', result.failed && 'dso-error-text'),
            'data-ready': result.ready ? 'true' : undefined,
            role: 'status',
          }, result.text),
          result.failed
            ? h('button', {
              type: 'button',
              className: 'dso-inline-button dso-usage-retry',
              onClick: onRetry,
            }, t('common.retry'))
            : null));
    }

    function RepoCard({ snapshot, summary, context, contextTitle, t, localeId, onRetry }) {
      const data = snapshot.data;
      const git = data && data.git ? data.git : null;
      const cwd = (data && data.cwd) || (summary && summary.cwd) || '';
      const fallbackName = folderNameOf(cwd) || t('repo.unknownFolder');
      const repoName = git && git.inRepo && git.name ? git.name : fallbackName;
      const loading = snapshot.loading && !data;
      const errored = Boolean(snapshot.error && !data);
      const facts = [];

      if (loading) {
        facts.push(h('div', { key: 'loading', className: 'dso-fact' },
          h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'branch', size: 14 })),
          h('span', { className: 'dso-fact-label' }, t('repo.loading'))));
      } else if (errored) {
        facts.push(h('div', { key: 'error', className: 'dso-fact' },
          h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'branch', size: 14 })),
          h('span', { className: 'dso-fact-label dso-error-text' }, t('repo.loadError')),
          h('button', { type: 'button', className: 'dso-inline-button', onClick: onRetry }, t('common.retry'))));
      } else if (git && git.inRepo) {
        const branch = git.branch || t('repo.noBranch');
        facts.push(h('div', { key: 'branch', className: 'dso-fact', title: `${t('repo.branchLabel')}: ${branch}` },
          h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'branch', size: 14 })),
          h('span', { className: 'dso-fact-main' }, branch)));
        const changed = Number.isFinite(git.changedFiles) ? git.changedFiles : 0;
        const countText = formatInt(changed, localeId);
        const changedText = changed === 1 ? t('repo.changedOne', { count: countText }) : t('repo.changedMany', { count: countText });
        facts.push(h('div', { key: 'changes', className: 'dso-fact' },
          h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'pencil', size: 14 })),
          h('span', { className: 'dso-fact-main' }, changed > 0 ? changedText : t('repo.clean')),
          changed > 0
            ? h('span', { className: 'dso-diff' },
              h('span', { className: 'dso-add' }, `+${formatInt(git.added || 0, localeId)}`),
              h('span', { className: 'dso-del' }, `−${formatInt(Math.abs(git.deleted || 0), localeId)}`))
            : null));
      } else {
        facts.push(h('div', { key: 'nogit', className: 'dso-fact' },
          h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'branch', size: 14 })),
          h('span', { className: 'dso-fact-label' }, t('repo.notGit'))));
      }

      const availableContext = context && Number.isFinite(context.percent) ? context.percent : null;
      const contextWidth = availableContext === null ? '0%' : `${Math.min(100, Math.max(0, availableContext)).toFixed(1)}%`;
      facts.push(h('div', { key: 'context', className: 'dso-fact', title: contextTitle || t('repo.context') },
        h('span', { className: 'dso-fact-icon', 'aria-hidden': true }, h(Icon, { name: 'gauge', size: 14 })),
        h('span', { className: 'dso-fact-label' }, t('repo.context')),
        h('span', { className: 'dso-progress', 'aria-hidden': true }, h('span', { style: { width: contextWidth } })),
        h('span', { className: 'dso-fact-value dso-tabular' },
          availableContext === null ? '—' : t('repo.percent', { value: formatPercent(availableContext, localeId) }))));
      return h('section', { className: 'dso-card' },
        h('div', { className: 'dso-repo-head' },
          h('span', { className: 'dso-repo-icon', 'aria-hidden': true }, h(Icon, { name: 'folder', size: 16 })),
          h('span', { className: 'dso-repo-name', title: (git && git.root) || cwd || repoName }, repoName)),
        h('div', { className: 'dso-repo-facts' }, facts));
    }

    function getClientVersion() {
      try {
        if (typeof process !== 'undefined' && process && process.env && process.env.DSH_CLIENT_VERSION) {
          return String(process.env.DSH_CLIENT_VERSION);
        }
      } catch (_error) {
        // Fall through to the running build's version.
      }
      return '0.4.0-alpha.1';
    }

    function safeLocaleId(ctx) {
      try {
        const snapshot = ctx.locale.getSnapshot();
        if (snapshot && typeof snapshot.active === 'string' && snapshot.active) return snapshot.active;
      } catch (_error) {
        // Fall through to English.
      }
      return 'en';
    }

    function folderNameOf(value) {
      const text = String(value || '').replace(/[\\/]+$/u, '');
      if (!text) return '';
      const parts = text.split(/[\\/]/u);
      return parts[parts.length - 1] || '';
    }

    function formatInt(value, localeId) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return String(value);
      try { return new Intl.NumberFormat(localeId).format(numeric); } catch (_error) { return String(numeric); }
    }

    function formatPercent(value, localeId) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return '—';
      try {
        return new Intl.NumberFormat(localeId, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(numeric);
      } catch (_error) {
        return numeric.toFixed(1);
      }
    }

    function formatCompact(value, localeId) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return String(value);
      try {
        return new Intl.NumberFormat(localeId, { notation: 'compact', maximumFractionDigits: 1 }).format(numeric);
      } catch (_error) {
        return String(Math.round(numeric));
      }
    }

    function formatDuration(ms, t) {
      if (!Number.isFinite(ms) || ms < 0) return '';
      if (ms < 1000) return t('duration.lessThanSecond');
      const totalSeconds = Math.max(1, Math.floor(ms / 1000));
      if (totalSeconds < 60) return t('duration.seconds', { seconds: totalSeconds });
      const totalMinutes = Math.floor(totalSeconds / 60);
      if (totalMinutes < 60) return t('duration.minutesSeconds', { minutes: totalMinutes, seconds: totalSeconds % 60 });
      return t('duration.hoursMinutes', { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 });
    }

    function sumDecimalStrings(values) {
      let scale = 0;
      const parsed = [];
      for (const raw of values) {
        const match = /^([+-]?)(\d+)(?:\.(\d+))?$/u.exec(String(raw).trim());
        if (!match) return null;
        const fraction = match[3] || '';
        scale = Math.max(scale, fraction.length);
        parsed.push({ sign: match[1] === '-' ? -1n : 1n, whole: BigInt(match[2]), fraction });
      }
      let total = 0n;
      for (const item of parsed) {
        const fraction = BigInt((item.fraction + '0'.repeat(scale)).slice(0, scale) || '0');
        total += item.sign * (item.whole * (10n ** BigInt(scale)) + fraction);
      }
      const negative = total < 0n;
      if (negative) total = -total;
      const digits = total.toString().padStart(scale + 1, '0');
      if (scale === 0) return `${negative ? '-' : ''}${digits}`;
      return `${negative ? '-' : ''}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
    }

    function walletTotals(payload) {
      if (!payload) return [];
      const groups = new Map();
      const add = (wallet) => {
        if (!wallet || typeof wallet.currency !== 'string') return;
        const list = groups.get(wallet.currency) || [];
        list.push(wallet.balance);
        groups.set(wallet.currency, list);
      };
      for (const wallet of payload.wallets || []) add(wallet);
      for (const wallet of payload.bonusWallets || []) add(wallet);
      const result = [];
      for (const [currency, values] of groups) {
        const amount = sumDecimalStrings(values);
        if (amount !== null) result.push({ currency, amount });
      }
      return result;
    }

    function formatMoney(currency, amount, localeId) {
      const numeric = Number(amount);
      try {
        if (Number.isFinite(numeric)) {
          return new Intl.NumberFormat(localeId, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(numeric);
        }
      } catch (_error) {
        // Use a plain symbol fallback below.
      }
      const symbol = currency === 'CNY' ? '¥' : currency === 'USD' ? '$' : `${currency} `;
      return `${symbol}${amount}`;
    }

    function contextOccupancy(pressure) {
      if (!pressure) return null;
      const used = pressure.projectedTokens !== undefined ? pressure.projectedTokens : pressure.pressureTokens;
      if (used === undefined || pressure.contextWindow === undefined || pressure.contextWindow <= 0) return null;
      return {
        usedTokens: used,
        contextWindow: pressure.contextWindow,
        percent: Math.min(100, (used / pressure.contextWindow) * 100),
      };
    }

    function contextTooltip(pressure, breakdown, t, localeId) {
      const parts = [];
      if (pressure && pressure.contextWindow) {
        const used = pressure.projectedTokens !== undefined ? pressure.projectedTokens : pressure.pressureTokens;
        if (used !== undefined) {
          parts.push(`${formatCompact(used, localeId)} / ${formatCompact(pressure.contextWindow, localeId)}`);
        }
      }
      if (breakdown) {
        parts.push(t('repo.contextBreakdown', {
          system: formatCompact(breakdown.systemTokens || 0, localeId),
          tools: formatCompact(breakdown.toolsTokens || 0, localeId),
          messages: formatCompact(breakdown.messageTokens || 0, localeId),
        }));
      }
      return parts.join(' · ');
    }

    function findRootSession(sessions, sessionId) {
      const seen = new Set();
      let cursor = sessionId;
      let last = sessionId;
      while (cursor && !seen.has(cursor)) {
        seen.add(cursor);
        const summary = sessions.byId[cursor];
        if (!summary) break;
        last = cursor;
        if (summary.origin !== 'subagent' || !summary.parentId) return cursor;
        cursor = summary.parentId;
      }
      return last;
    }

    function subagentChatAddress(agent) {
      const query = new URLSearchParams({
        parent: agent.parentSessionId,
        mode: agent.mode,
      });
      return `${SUBAGENT_CHAT_ADDRESS}${encodeURIComponent(agent.id)}?${query}`;
    }

    function collectSubagents(sessions, statuses, rootId, currentId, now) {
      const result = [];
      const visited = new Set([rootId]);
      const visit = (parentId, depth) => {
        const snapshot = sessions.projectionsBySession[parentId];
        const catalog = snapshot && snapshot.values ? snapshot.values.subagentCatalog : undefined;
        if (!Array.isArray(catalog)) return;
        for (const entry of catalog) {
          if (!entry || typeof entry.id !== 'string' || visited.has(entry.id)) continue;
          visited.add(entry.id);
          const summary = sessions.byId[entry.id];
          const external = entry.mode === 'external';
          const status = statuses.get(entry.id);
          const rawRunning = status && status.running !== undefined ? status.running : summary ? summary.running : undefined;
          const running = !external && rawRunning === true;
      const childProjection = sessions.projectionsBySession[entry.id];
      const timing = external
        ? undefined
        : (summary && summary.projectionValues && summary.projectionValues.subagentTiming)
          || (childProjection && childProjection.values ? childProjection.values.subagentTiming : undefined);
      const modelProjection = (summary && summary.projectionValues && summary.projectionValues.modelSelection)
        || (childProjection && childProjection.values ? childProjection.values.modelSelection : undefined);
      const modelSelection = modelProjection && (modelProjection.lastUsed || modelProjection.next);
      const name = entry.mode === 'continuable' || entry.mode === 'external' ? entry.name : undefined;
          const label = entry.label || (summary && summary.title) || name || String(entry.id).slice(0, 8);
          const completed = !external && !running && Boolean(timing && timing.lastTurnCompleted === true);
          let durationMs;
          if (!external) {
            if (timing) {
              const active = timing.active;
              if (running) {
                durationMs = Math.max(0, (timing.settledMs || 0) + (active ? Math.max(0, now - active.since) : 0));
              } else {
                durationMs = Math.max(0, (timing.settledMs || 0) + (active ? Math.max(0, active.through - active.since) : 0));
              }
            } else if (running) {
              durationMs = Math.max(0, now - (entry.createdAt || now));
            }
          }
          result.push({
            id: entry.id,
            parentSessionId: parentId,
            mode: entry.mode,
            external,
            running,
            completed,
            label,
            name: name && name !== label ? name : undefined,
            model: modelSelection && typeof modelSelection.model === 'string' ? modelSelection.model : undefined,
            reasoningEffort: modelSelection && typeof modelSelection.reasoningEffort === 'string'
              ? modelSelection.reasoningEffort
              : undefined,
            durationMs,
            depth,
          });
          if (!external) visit(entry.id, depth + 1);
        }
      };
      visit(rootId, 0);
      return result;
    }

    function currentMainSessionId(sessions) {
      let session = Object.values(sessions.byId).find((row) => row && row.retainedBy && (row.retainedBy.mainView ?? 0) > 0);
      const seen = new Set();
      while (session && (session.origin === 'subagent' || session.origin === 'side') && session.parentId && !seen.has(session.id)) {
        seen.add(session.id);
        const parent = sessions.byId[session.parentId];
        if (!parent) break;
        session = parent;
      }
      return session ? session.id : undefined;
    }

    function sameDirectory(left, right) {
      if (typeof left !== 'string' || typeof right !== 'string') return false;
      const a = left.replace(/[\\/]+$/u, '').replaceAll('\\', '/');
      const b = right.replace(/[\\/]+$/u, '').replaceAll('\\', '/');
      if (!a || !b) return false;
      return /^[A-Za-z]:\//u.test(a) || /^[A-Za-z]:\//u.test(b)
        ? a.toLowerCase() === b.toLowerCase()
        : a === b;
    }

    function chatWorkspaceOf(workspaces, chatWorkspaceId, chatDirectory) {
      const items = (workspaces && workspaces.items) || [];
      if (chatWorkspaceId) {
        const byId = items.find((workspace) => workspace && workspace.workspaceId === chatWorkspaceId);
        if (byId) return byId;
      }
      if (chatDirectory) {
        const byPath = items.find((workspace) => workspace && sameDirectory(workspace.path, chatDirectory));
        if (byPath) return byPath;
      }
      return undefined;
    }

    function chatSessions(sessions, workspaces, currentId, chatWorkspaceId, chatDirectory) {
      const chatWorkspace = chatWorkspaceOf(workspaces, chatWorkspaceId, chatDirectory);
      const chatIds = new Set((chatWorkspace && chatWorkspace.sessionIds) || []);
      const accounted = new Set();
      for (const workspace of (workspaces && workspaces.items) || []) {
        for (const id of workspace.sessionIds || []) accounted.add(id);
      }
      const archived = new Set((workspaces && workspaces.archivedSessionIds) || []);
      const pinned = new Set((workspaces && workspaces.pinnedSessionIds) || []);
      const rows = [];
      for (const id of sessions.ids || []) {
        const summary = sessions.byId[id];
        if (!summary || archived.has(id)) continue;
        if (summary.origin === 'subagent' || summary.origin === 'side') continue;
        if (summary.blank && id !== currentId) continue;
        // Sessions attached to the dedicated chat Workspace belong here. Also
        // keep legacy cwd-only chats visible until the host migration attaches them.
        const inChat = chatIds.has(id)
          || (!accounted.has(id) && chatDirectory && sameDirectory(summary.cwd, chatDirectory));
        if (!inChat) continue;
        rows.push(summary);
      }
      rows.sort((left, right) => {
        const lp = pinned.has(left.id) ? 1 : 0;
        const rp = pinned.has(right.id) ? 1 : 0;
        if (lp !== rp) return rp - lp;
        return (Number(right.updatedAt) || 0) - (Number(left.updatedAt) || 0);
      });
      return rows;
    }

    function reusableBlankChat(sessions, workspaces, chatWorkspaceId, chatDirectory) {
      const chatWorkspace = chatWorkspaceOf(workspaces, chatWorkspaceId, chatDirectory);
      const chatIds = new Set((chatWorkspace && chatWorkspace.sessionIds) || []);
      const accounted = new Set();
      for (const workspace of (workspaces && workspaces.items) || []) {
        for (const id of workspace.sessionIds || []) accounted.add(id);
      }
      const archived = new Set((workspaces && workspaces.archivedSessionIds) || []);
      for (const id of sessions.ids || []) {
        const summary = sessions.byId[id];
        if (!summary || !summary.blank || archived.has(id)) continue;
        if (summary.origin === 'subagent' || summary.origin === 'side') continue;
        const inChat = chatIds.has(id)
          || (!accounted.has(id) && chatDirectory && sameDirectory(summary.cwd, chatDirectory));
        if (inChat) return summary;
      }
      return undefined;
    }

    function chatHideCss(chatWorkspaceId, chatSessionIds) {
      const quote = (value) => `"${String(value).replace(/[\\"]/g, '\\$&').replace(/[\n\r\f]/g, ' ')}"`;
      const rules = [];
      if (chatWorkspaceId) {
        rules.push(`[data-dso-chat-ready] [data-sidebar-list-area] div:has(> span > [data-row-key=${quote(`workspace:${chatWorkspaceId}`)}]) { display: none !important; }`);
      }
      for (const sessionId of chatSessionIds || []) {
        rules.push(`[data-dso-chat-ready] [data-sidebar-list-area] [data-row-key=${quote(`session:${sessionId}`)}] { display: none !important; }`);
      }
      return rules.join('\n');
    }

    function formatChatAge(updatedAt, now, t) {
      const stamp = Number(updatedAt);
      if (!Number.isFinite(stamp)) return '';
      const diff = Math.max(0, Number(now) - stamp);
      if (diff < 60_000) return t('chat.time.now');
      const minutes = Math.floor(diff / 60_000);
      if (minutes < 60) return t('chat.time.minutes', { n: minutes });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return t('chat.time.hours', { n: hours });
      const days = Math.floor(hours / 24);
      if (days < 30) return t('chat.time.days', { n: days });
      const months = Math.floor(days / 30);
      if (months < 12) return t('chat.time.months', { n: months });
      return t('chat.time.years', { n: Math.floor(days / 365) });
    }

    function chatTitle(session, t) {
      if (session.blank) return t('chat.newTitle');
      const title = typeof session.title === 'string' ? session.title.trim() : '';
      return title || session.displayTitle || t('chat.untitled');
    }

    function sessionIsRunning(sessions, statuses, summary) {
      const status = statuses && typeof statuses.get === 'function' ? statuses.get(summary.id) : undefined;
      const selfRunning = status && status.running !== undefined ? status.running === true : summary.running === true;
      if (selfRunning) return true;
      const catalog = sessions && sessions.projectionsBySession && sessions.projectionsBySession[summary.id]?.values?.subagentCatalog;
      if (!Array.isArray(catalog)) return false;
      return catalog.some((child) => {
        if (!child || typeof child.id !== 'string') return false;
        const childStatus = statuses && typeof statuses.get === 'function' ? statuses.get(child.id) : undefined;
        return childStatus && childStatus.running !== undefined
          ? childStatus.running === true
          : Boolean(sessions.byId && sessions.byId[child.id] && sessions.byId[child.id].running === true);
      });
    }

    function ChatRow({ session, running, current, now, t, onOpen, onMenu }) {
      const title = chatTitle(session, t);
      const age = session.blank ? '' : formatChatAge(session.updatedAt, now, t);
      return h('div', {
        role: 'treeitem',
        tabIndex: 0,
        className: 'dso-chat-row',
        title,
        'aria-label': t('chat.openAria', { title }),
        'aria-selected': current ? 'true' : 'false',
        'aria-current': current ? 'page' : undefined,
        onClick: () => { onOpen(session); },
        onKeyDown: (event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpen(session);
          } else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            onMenu(event, session, title, false);
          }
        },
        onContextMenu: (event) => { onMenu(event, session, title, false); },
      },
      h('span', { className: 'dso-chat-state', 'aria-hidden': true },
        session.blank || !running ? null : h('span', { className: 'dso-spinner dso-session-spinner' })),
      h('span', { className: 'dso-chat-title' }, title),
      age ? h('span', { className: 'dso-chat-time' }, age) : null,
      h('button', {
        type: 'button',
        className: 'dso-chat-more',
        'aria-label': t('chat.moreAria', { title }),
        'aria-haspopup': 'menu',
        title: t('chat.more'),
        onClick: (event) => { event.stopPropagation(); onMenu(event, session, title, true); },
        onKeyDown: (event) => { event.stopPropagation(); },
      }, h(Icon, { name: 'more', size: 15 })));
    }

    function ChatSection({ chats, sessions, statuses, loading, currentId, now, creating, error, t, onNewChat, onOpen, onMenu, chatWorkspaceId, chatSessionIds }) {
      const headingId = useId();
      const hideCss = chatHideCss(chatWorkspaceId, chatSessionIds);
      let body;
      if (loading && chats.length === 0) {
        body = h('div', { className: 'dso-chat-empty' }, t('chat.loading'));
      } else if (chats.length === 0) {
        body = h('div', { className: 'dso-chat-empty' }, t('chat.emptyHint'));
      } else {
        body = h('div', { className: 'dso-chat-list', role: 'tree', 'aria-label': t('chat.listAria') },
          chats.map((session) => h(ChatRow, {
            key: session.id,
            session,
            running: sessionIsRunning(sessions, statuses, session),
            current: session.id === currentId,
            now,
            t,
            onOpen,
            onMenu,
          })));
      }
      return h(React.Fragment, null,
        h('style', { key: 'styles' }, hideCss ? `${CSS_TEXT}\n${hideCss}` : CSS_TEXT),
        h('section', { className: 'dso-chat-section', 'aria-labelledby': headingId },
          h('div', { className: 'dso-chat-header' },
            h('span', { id: headingId, className: 'dso-chat-heading' }, t('chat.title')),
            h('button', {
              type: 'button',
              className: 'dso-chat-add',
              'aria-label': t('chat.newAria'),
              'aria-busy': creating ? 'true' : undefined,
              title: t('chat.new'),
              disabled: creating,
              onClick: () => { void onNewChat(); },
            }, creating ? h('span', { className: 'dso-spinner' }) : h(Icon, { name: 'plus', size: 16 }))),
          error ? h('div', { className: 'dso-chat-error', role: 'status' }, t('chat.createFailed')) : null,
          body));
    }

    function usePolledJson(url, intervalMs, refreshKey) {
      const [state, setState] = useState({ url: null, data: null, error: false, loading: false });

      useEffect(() => {
        if (url === null) {
          setState({ url: null, data: null, error: false, loading: false });
          return undefined;
        }
        let disposed = false;
        let controller = null;
        let inFlight = false;
        setState((previous) => ({
          url,
          data: previous.url === url ? previous.data : null,
          error: false,
          loading: true,
        }));

        const load = async () => {
          if (disposed || inFlight) return;
          inFlight = true;
          controller = new AbortController();
          try {
            const response = await fetch(url, {
              method: 'GET',
              headers: { accept: 'application/json' },
              credentials: 'same-origin',
              signal: controller.signal,
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const payload = await response.json();
            if (!disposed) setState({ url, data: payload, error: false, loading: false });
          } catch (error) {
            if (!disposed && error && error.name !== 'AbortError') {
              setState((previous) => ({
                url,
                data: previous.url === url ? previous.data : null,
                error: true,
                loading: false,
              }));
            }
          } finally {
            inFlight = false;
          }
        };

        void load();
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') void load();
        }, intervalMs);
        const onFocus = () => { void load(); };
        window.addEventListener('focus', onFocus);
        return () => {
          disposed = true;
          if (controller) controller.abort();
          clearInterval(timer);
          window.removeEventListener('focus', onFocus);
        };
      }, [url, intervalMs, refreshKey]);

      const current = state.url === url;
      return {
        data: current ? state.data : null,
        error: current ? state.error : false,
        loading: state.loading || (url !== null && state.url !== url),
      };
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'sidebarRight', 'uiSession:sessionStatus', 'contextMenus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'session-overview: dictionaries');
        const t = ctx.locale.bind(NS);

        function HeaderControls({ sessionId, useSessions, useSessionStatus, useProjection, t: translate }) {
          const sessions = useSessions(IDENTITY);
          const statuses = useSessionStatus(IDENTITY);
          const projectedCwd = useProjection('workingDirectory');
          const summary = sessions.byId[sessionId];
          const cwd = (typeof projectedCwd === 'string' && projectedCwd) || (summary && summary.cwd) || '';
          const rootId = findRootSession(sessions, sessionId);
          const agents = useMemo(
            () => collectSubagents(sessions, statuses, rootId, sessionId, Date.now()),
            [sessions, statuses, rootId, sessionId],
          );
          const runningCount = agents.filter((agent) => agent.running).length;
          const [busy, setBusy] = useState(false);
          const [feedback, setFeedback] = useState(null);
          const readSidebarOpen = useCallback(() => {
            try {
              return Boolean(ctx.sidebarRight.isExpanded());
            } catch (_error) {
              return false;
            }
          }, []);
          const readPanelOpen = useCallback(() => {
            try {
              const toggle = document.getElementById(`dsh-session-panel-toggle-${sessionId}`);
              if (toggle) {
                const expanded = toggle.getAttribute('aria-expanded');
                if (expanded === 'true') return true;
                if (expanded === 'false') return false;
              }
              return Boolean(document.getElementById(`dsh-session-panel-${sessionId}`));
            } catch (_error) {
              return false;
            }
          }, [sessionId]);
          const [sidebarOpen, setSidebarOpen] = useState(readSidebarOpen);
          const [panelOpen, setPanelOpen] = useState(readPanelOpen);

          useEffect(() => {
            void Promise.resolve(ctx.sessions.refreshProjections(rootId)).catch(() => {});
          }, [rootId]);

          useEffect(() => {
            setFeedback(null);
            setBusy(false);
          }, [sessionId]);

          useEffect(() => {
            if (!feedback) return undefined;
            const timer = setTimeout(() => { setFeedback(null); }, 2600);
            return () => { clearTimeout(timer); };
          }, [feedback]);

          useEffect(() => {
            setSidebarOpen(readSidebarOpen());
            const timer = setInterval(() => {
              if (document.visibilityState === 'hidden') return;
              setSidebarOpen((previous) => {
                const next = readSidebarOpen();
                return next === previous ? previous : next;
              });
            }, 400);
            return () => { clearInterval(timer); };
          }, [readSidebarOpen, sessionId]);

          useEffect(() => {
            setPanelOpen(readPanelOpen());
            const timer = setInterval(() => {
              if (document.visibilityState === 'hidden') return;
              setPanelOpen((previous) => {
                const next = readPanelOpen();
                return next === previous ? previous : next;
              });
            }, 400);
            return () => { clearInterval(timer); };
          }, [readPanelOpen, sessionId]);

          const openExplorer = useCallback(async () => {
            if (!cwd || busy) return;
            setBusy(true);
            setFeedback(null);
            try {
              const response = await fetch('open-in-app/open', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ app: 'explorer', path: cwd }),
              });
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              setFeedback({ kind: 'ok', text: translate('header.opened') });
            } catch (_error) {
              setFeedback({ kind: 'error', text: translate('header.openFailed') });
            } finally {
              setBusy(false);
            }
          }, [busy, cwd, translate]);

          const toggleSidebar = useCallback(() => {
            try {
              ctx.sidebarRight.toggleExpanded();
              setSidebarOpen((previous) => !previous);
            } catch (error) {
              console.warn('[session-overview] could not toggle the sidebar:', error);
            }
          }, []);

          const toggleOverviewPanel = useCallback(() => {
            try {
              const toggle = document.getElementById(`dsh-session-panel-toggle-${sessionId}`);
              if (!toggle || toggle.disabled) return;
              toggle.click();
              setPanelOpen((previous) => !previous);
            } catch (error) {
              console.warn('[session-overview] could not toggle the overview panel:', error);
            }
          }, [sessionId]);

          const running = runningCount > 0;
          const panelLabel = panelOpen
            ? translate('header.collapseOverview')
            : translate('header.toggleOverview');
          const sidebarLabel = sidebarOpen
            ? (running
              ? translate('header.collapseSidebarWithRunning', { count: runningCount })
              : translate('header.collapseSidebar'))
            : (running
              ? translate('header.toggleSidebarWithRunning', { count: runningCount })
              : translate('header.toggleSidebar'));

          return h('div', { className: 'dso-header-controls', 'data-dso-header-controls': '' },
            h('style', { key: 'styles' }, CSS_TEXT),
            h('button', {
              key: 'explorer',
              type: 'button',
              className: 'dso-icon-button',
              'aria-label': translate('header.openExplorer'),
              title: cwd ? translate('header.openExplorerTooltip') : translate('header.noCwd'),
              disabled: !cwd || busy,
              onClick: openExplorer,
            }, h(Icon, { name: 'folder', size: 16 })),
            h('button', {
              key: 'overview-panel',
              type: 'button',
              className: 'dso-icon-button',
              'data-dso-overview-toggle': '',
              'aria-label': panelLabel,
              'aria-expanded': panelOpen,
              'aria-controls': `dsh-session-panel-${sessionId}`,
              title: panelLabel,
              onClick: toggleOverviewPanel,
            }, h(Icon, { name: 'overview-panel', size: 16 })),
            h('button', {
              key: 'sidebar',
              type: 'button',
              className: 'dso-icon-button',
              'aria-label': sidebarLabel,
              'aria-expanded': sidebarOpen,
              title: sidebarLabel,
              onClick: toggleSidebar,
            },
              h(Icon, { name: 'panel-right', size: 16 }),
              running
                ? h('span', { className: 'dso-header-badge', 'aria-hidden': true }, String(runningCount))
                : null),
            h('span', {
              key: 'live',
              className: 'dso-sr-only',
              role: 'status',
              'aria-live': 'polite',
            }, feedback ? feedback.text : ''),
            feedback
              ? h('div', {
                key: 'feedback',
                className: 'dso-header-feedback',
                'aria-hidden': true,
                'data-kind': feedback.kind,
              }, feedback.text)
              : null);
        }

        function useOverviewPanelScroll(rootRef, sessionId) {
          const [canScrollDown, setCanScrollDown] = useState(false);
          const refreshRef = useRef(() => {});

          useEffect(() => {
            const root = rootRef.current;
            const panel = root && root.closest('[data-session-panel]');
            if (!panel) {
              setCanScrollDown(false);
              return undefined;
            }
            const scroller = panel.closest('[data-conversation-scroll]') || document;
            const seat = scroller.querySelector('[data-composer-seat]');
            const initialCard = scroller.querySelector('[data-composer-card]');
            let frame = 0;
            const measure = () => {
              frame = 0;
              const card = scroller.querySelector('[data-composer-card]') || initialCard;
              if (card && card.isConnected) {
                const top = panel.getBoundingClientRect().top;
                const bottom = card.getBoundingClientRect().bottom;
                if (Number.isFinite(top) && Number.isFinite(bottom) && bottom > top) {
                  panel.style.setProperty('--dso-panel-max-height', `${Math.max(120, Math.round(bottom - top))}px`);
                }
              }
              setCanScrollDown(panel.scrollHeight - panel.scrollTop - panel.clientHeight > 3);
            };
            const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
            refreshRef.current = schedule;
            schedule();
            panel.addEventListener('scroll', schedule, { passive: true });
            window.addEventListener('resize', schedule);
            const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
            if (observer) {
              observer.observe(panel);
              if (seat) observer.observe(seat);
              if (initialCard) observer.observe(initialCard);
              if (root) observer.observe(root);
            }
            const mutation = typeof MutationObserver === 'function' ? new MutationObserver(schedule) : null;
            if (mutation) mutation.observe(root, { childList: true, subtree: true, characterData: true });
            return () => {
              if (frame) cancelAnimationFrame(frame);
              panel.removeEventListener('scroll', schedule);
              window.removeEventListener('resize', schedule);
              if (observer) observer.disconnect();
              if (mutation) mutation.disconnect();
              panel.style.removeProperty('--dso-panel-max-height');
              refreshRef.current = () => {};
            };
          }, [sessionId]);

          useEffect(() => { refreshRef.current(); });
          return canScrollDown;
        }

        function OverviewPanel(props) {
          const { sessionId, useSessions, useSessionStatus, useProjection, t: translate } = props;
          const sessions = useSessions(IDENTITY);
          const statuses = useSessionStatus(IDENTITY);
          const pressure = useProjection('contextPressure');
          const breakdown = useProjection('contextBreakdown');
          const [refreshKey, setRefreshKey] = useState(0);
          const [accountRefreshKey, setAccountRefreshKey] = useState(0);
          const [now, setNow] = useState(() => Date.now());
          const [projectionFailed, setProjectionFailed] = useState(false);
          const [mcpBusy, setMcpBusy] = useState({});
          const [mcpError, setMcpError] = useState(false);
          const [mcpScope, setMcpScope] = useState('session');
          const rootRef = useRef(null);
          const canScrollDown = useOverviewPanelScroll(rootRef, sessionId);
          const localeId = safeLocaleId(ctx);
          const version = getClientVersion();
          const snapshotUrl = `${SNAPSHOT_ROUTE}?sessionId=${encodeURIComponent(sessionId)}`;
          const accountUrl = `${ACCOUNT_ROUTE}?locale=${encodeURIComponent(localeId)}&version=${encodeURIComponent(version)}&timezoneOffsetSeconds=${encodeURIComponent(String(-new Date().getTimezoneOffset() * 60))}`;
          const snapshot = usePolledJson(snapshotUrl, SNAPSHOT_POLL_MS, refreshKey);
          const account = usePolledJson(accountUrl, ACCOUNT_POLL_MS, accountRefreshKey);

          const summary = sessions.byId[sessionId];
          const rootId = findRootSession(sessions, sessionId);
          const rootProjection = sessions.projectionsBySession[rootId];
          const ensureEpoch = `${rootId}\u0000${refreshKey}`;
          const ensureRef = useRef({ epoch: '', ids: new Set() });

          useEffect(() => {
            let cancelled = false;
            setProjectionFailed(false);
            void Promise.resolve(ctx.sessions.refreshProjections(rootId)).catch((error) => {
              if (!cancelled) {
                setProjectionFailed(true);
                console.warn('[session-overview] projection refresh failed:', error);
              }
            });
            return () => { cancelled = true; };
          }, [rootId, refreshKey]);

          const knownPendingKey = useMemo(() => {
            const ensured = ensureRef.current.epoch === ensureEpoch ? ensureRef.current.ids : null;
            const pending = [];
            const seen = new Set([rootId]);
            const visit = (id) => {
              const snapshot = sessions.projectionsBySession[id];
              const catalog = snapshot && snapshot.values ? snapshot.values.subagentCatalog : undefined;
              if (!Array.isArray(catalog)) return;
              for (const entry of catalog) {
                if (!entry || typeof entry.id !== 'string' || seen.has(entry.id)) continue;
                seen.add(entry.id);
                if (entry.mode !== 'external' && !(ensured && ensured.has(entry.id))) pending.push(entry.id);
                if (entry.mode !== 'external') visit(entry.id);
              }
            };
            visit(rootId);
            return pending.join('|');
          }, [sessions.projectionsBySession, rootId, ensureEpoch]);

          useEffect(() => {
            if (!knownPendingKey) return;
            if (ensureRef.current.epoch !== ensureEpoch) {
              ensureRef.current = { epoch: ensureEpoch, ids: new Set() };
            }
            const ids = ensureRef.current.ids;
            for (const id of knownPendingKey.split('|')) {
              if (!id || ids.has(id)) continue;
              ids.add(id);
              void Promise.resolve(ctx.sessions.refreshProjections(id)).catch(() => {
                ids.delete(id);
              });
            }
          }, [knownPendingKey, ensureEpoch]);

          const agents = useMemo(
            () => collectSubagents(sessions, statuses, rootId, sessionId, now),
            [sessions, statuses, rootId, sessionId, now],
          );
          const runningCount = agents.filter((agent) => agent.running).length;
          const partialError = useMemo(
            () => agents.some((agent) => {
              const snapshot = sessions.projectionsBySession[agent.id];
              return Boolean(snapshot && snapshot.state === 'error');
            }),
            [agents, sessions.projectionsBySession],
          );

          useEffect(() => {
            if (runningCount === 0) return undefined;
            setNow(Date.now());
            const timer = setInterval(() => { setNow(Date.now()); }, 1000);
            return () => { clearInterval(timer); };
          }, [runningCount]);

          const refresh = useCallback(() => {
            setRefreshKey((value) => value + 1);
          }, []);
          const refreshAccount = useCallback(() => {
            setAccountRefreshKey((value) => value + 1);
          }, []);

          useEffect(() => {
            setMcpBusy({});
            setMcpError(false);
            setMcpScope('session');
          }, [sessionId]);

          const toggleMcp = useCallback(async (server, enabled, scope = 'session') => {
            const name = server && server.name;
            if (!name || mcpBusy[name]) return;
            setMcpError(false);
            setMcpBusy((previous) => ({ ...previous, [name]: true }));
            try {
              const response = await fetch(MCP_PREFERENCE_ROUTE, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ sessionId, server: name, enabled, scope }),
              });
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              setRefreshKey((value) => value + 1);
            } catch (error) {
              console.warn('[session-overview] could not update the MCP switch:', error);
              setMcpError(true);
            } finally {
              setMcpBusy((previous) => {
                const next = { ...previous };
                delete next[name];
                return next;
              });
            }
          }, [mcpBusy, sessionId]);

          const context = contextOccupancy(pressure);
          const contextTitle = contextTooltip(pressure, breakdown, translate, localeId);

          const rootState = rootProjection ? rootProjection.state : undefined;
          const catalogError = agents.length === 0 && (rootState === 'error' || projectionFailed);
          const catalogLoading = agents.length === 0 && !catalogError
            && (rootState === undefined || rootState === 'idle' || rootState === 'loading');
          const stale = snapshot.error || account.error;
          const scrollPanelDown = useCallback(() => {
            const root = rootRef.current;
            const panel = root && root.closest('[data-session-panel]');
            if (!panel) return;
            panel.scrollBy({ top: Math.max(120, Math.round(panel.clientHeight * 0.8)), behavior: 'smooth' });
          }, []);

          return h('div', { className: 'dso-root', ref: rootRef },
            h('style', { key: 'styles' }, CSS_TEXT),
            h('div', { className: 'dso-body' },
              stale
                ? h('div', { className: 'dso-stale', role: 'status' },
                  h('span', null, translate('panel.stale')),
                  h('button', { type: 'button', className: 'dso-inline-button', onClick: refresh }, translate('common.retry')))
                : null,
              h(RepoCard, {
                snapshot,
                summary,
                context,
                contextTitle,
                t: translate,
                localeId,
                onRetry: refresh,
              }),
              h(UsageCard, {
                account,
                localeId,
                t: translate,
                onRetry: refreshAccount,
                onRefresh: refreshAccount,
              }),
              h(SubagentsSection, {
                key: sessionId,
                agents,
                runningCount,
                loading: catalogLoading,
                error: catalogError,
                partialError,
                currentSessionId: sessionId,
                t: translate,
                onRetry: refresh,
                onOpen: (agent) => {
                  try {
                    ctx.sidebarRight.openResource(subagentChatAddress(agent), {
                      kind: 'subagentchat',
                      preferNewPane: true,
                    });
                  } catch (error) {
                    console.warn('[session-overview] could not open subagent in sidebar:', error);
                  }
                },
                onOpenMain: (agent) => {
                  try {
                    ctx.uiWorkspace.openSession({
                      parentSessionId: agent.parentSessionId,
                      childSessionId: agent.id,
                      mode: agent.mode,
                    });
                  } catch (error) {
                    console.warn('[session-overview] could not open subagent in main pane:', error);
                  }
                },
              }),
              h(McpSection, {
                key: `${sessionId}:${mcpScope}`,
                snapshot,
                t: translate,
                onRetry: refresh,
                onToggle: toggleMcp,
                busyServers: mcpBusy,
                toggleError: mcpError,
                scope: mcpScope,
                onScopeChange: setMcpScope,
              })
            ),
            h('div', {
              key: 'scroll-hint',
              className: 'dso-scroll-hint',
              'data-visible': canScrollDown ? 'true' : 'false',
            }, h('button', {
              type: 'button',
              className: 'dso-scroll-hint-button',
              'aria-label': translate('panel.scrollMore'),
              title: translate('panel.scrollMore'),
              tabIndex: canScrollDown ? 0 : -1,
              onClick: scrollPanelDown,
            }, h(Icon, { name: 'chevron-down', size: 16 })))
          );
        }

        function SidebarChatMount({ wide, useSessions, useSessionStatus, useWorkspaces, t: translate }) {
          const sessions = useSessions(IDENTITY);
          const statuses = useSessionStatus(IDENTITY);
          const workspaceSnapshot = useWorkspaces(IDENTITY);
          const [host, setHost] = useState(null);
          const [creating, setCreating] = useState(false);
          const [failed, setFailed] = useState(false);
          const [chatInfo, setChatInfo] = useState(undefined);
          const creatingRef = useRef(false);
          const [now, setNow] = useState(() => Date.now());

          useLayoutEffect(() => {
            if (!wide) {
              setHost(null);
              return undefined;
            }
            let hostEl = null;
            let root = null;
            let observer = null;
            let stopped = false;
            const attach = () => {
              if (stopped) return true;
              const header = document.querySelector('[data-sidebar-workspace-header]');
              const nextRoot = header && header.parentElement;
              if (!nextRoot) return false;
              if (root !== nextRoot) {
                if (root && root.isConnected) root.removeAttribute('data-dso-chat-ready');
                if (hostEl) hostEl.remove();
                hostEl = document.createElement('div');
                hostEl.className = 'dso-chat-slot';
                hostEl.setAttribute('data-dso-chat-slot', '');
                root = nextRoot;
                setHost(hostEl);
              }
              if (hostEl.parentNode !== root) root.appendChild(hostEl);
              root.setAttribute('data-dso-chat-ready', '');
              return true;
            };
            if (!attach()) {
              observer = new MutationObserver(() => {
                if (attach() && observer) {
                  observer.disconnect();
                  observer = null;
                }
              });
              observer.observe(document.body, { childList: true, subtree: true });
            }
            return () => {
              stopped = true;
              if (observer) observer.disconnect();
              if (hostEl) hostEl.remove();
              if (root && root.isConnected) root.removeAttribute('data-dso-chat-ready');
            };
          }, [wide]);

          useEffect(() => {
            if (!wide) return undefined;
            const timer = setInterval(() => { setNow(Date.now()); }, 60_000);
            return () => { clearInterval(timer); };
          }, [wide]);

          useEffect(() => {
            if (!wide) {
              setChatInfo(undefined);
              return undefined;
            }
            let disposed = false;
            const controller = new AbortController();
            setChatInfo(undefined);
            const load = async () => {
              try {
                const response = await fetch(CHAT_DIRECTORY_ROUTE, { method: 'POST', signal: controller.signal });
                let payload = null;
                try { payload = await response.json(); } catch (_error) { /* non-JSON error response */ }
                if (!response.ok || !payload || typeof payload.path !== 'string' || !payload.path) {
                  throw new Error(`chat directory request failed (${response.status})`);
                }
                if (!disposed) {
                  setChatInfo({
                    path: payload.path,
                    workspaceId: typeof payload.workspaceId === 'string' && payload.workspaceId ? payload.workspaceId : null,
                  });
                }
              } catch (error) {
                if (!disposed && error && error.name !== 'AbortError') {
                  console.warn('[session-overview] could not prepare chats:', error);
                  setChatInfo(null);
                }
              }
            };
            void load();
            return () => {
              disposed = true;
              controller.abort();
            };
          }, [wide]);

          useEffect(() => {
            setFailed(false);
          }, [wide]);

          const currentId = useMemo(() => currentMainSessionId(sessions), [sessions]);
          const chatWorkspaceId = chatInfo && chatInfo.workspaceId ? chatInfo.workspaceId : null;
          const chatDirectory = chatInfo ? chatInfo.path : null;
          const chatWorkspace = useMemo(
            () => chatWorkspaceOf(workspaceSnapshot, chatWorkspaceId, chatDirectory),
            [workspaceSnapshot, chatWorkspaceId, chatDirectory],
          );
          const resolvedChatWorkspaceId = chatWorkspaceId || (chatWorkspace && chatWorkspace.workspaceId) || null;
          const chats = useMemo(
            () => chatSessions(sessions, workspaceSnapshot, currentId, resolvedChatWorkspaceId, chatDirectory),
            [sessions, workspaceSnapshot, currentId, resolvedChatWorkspaceId, chatDirectory],
          );
          const chatSessionIds = useMemo(() => {
            const ids = new Set(chats.map((session) => session.id));
            for (const id of (chatWorkspace && chatWorkspace.sessionIds) || []) ids.add(id);
            return Array.from(ids);
          }, [chats, chatWorkspace]);
          const loading = sessions.phase !== 'ready'
            || !workspaceSnapshot
            || workspaceSnapshot.phase !== 'ready'
            || chatInfo === undefined;

          const openChat = useCallback((session) => {
            try {
              ctx.uiWorkspace.openSession(session.id);
            } catch (error) {
              console.warn('[session-overview] could not open chat:', error);
            }
          }, []);

          const openMenu = useCallback((event, session, title, fromButton) => {
            try {
              event.preventDefault();
              event.stopPropagation();
              const target = { kind: 'session', value: { sessionId: session.id, displayTitle: title } };
              const rect = event.currentTarget.getBoundingClientRect();
              const hasPointer = typeof event.clientX === 'number' && typeof event.clientY === 'number'
                && (event.clientX !== 0 || event.clientY !== 0);
              const point = !fromButton && hasPointer
                ? { x: event.clientX, y: event.clientY }
                : { x: rect.left, y: rect.bottom };
              if (fromButton) {
                const opener = `dso-chat:${session.id}`;
                if (ctx.contextMenus.opener.getSnapshot() === opener) {
                  ctx.contextMenus.close();
                  return;
                }
                ctx.contextMenus.open(target, point, { opener });
              } else {
                ctx.contextMenus.open(target, point);
              }
            } catch (error) {
              console.warn('[session-overview] could not open chat menu:', error);
            }
          }, []);

          const createChat = useCallback(async () => {
            if (creatingRef.current) return;
            creatingRef.current = true;
            setCreating(true);
            setFailed(false);
            try {
              const response = await fetch(CHAT_DIRECTORY_ROUTE, { method: 'POST' });
              let payload = null;
              try { payload = await response.json(); } catch (_error) { /* non-JSON error response */ }
              if (!response.ok || !payload || typeof payload.path !== 'string' || !payload.path) {
                throw new Error(`chat directory request failed (${response.status})`);
              }
              const workspaceId = typeof payload.workspaceId === 'string' && payload.workspaceId ? payload.workspaceId : null;
              setChatInfo({ path: payload.path, workspaceId });
              const snapshot = ctx.sessions.list.getSnapshot();
              const blank = reusableBlankChat(snapshot, workspaceSnapshot, workspaceId, payload.path);
              if (blank) {
                ctx.uiWorkspace.openSession(blank.id);
                return;
              }
              const id = workspaceId
                ? await ctx.sessions.create({ workspaceId })
                : await ctx.sessions.create({ cwd: payload.path });
              ctx.uiWorkspace.openSession(id);
            } catch (error) {
              console.warn('[session-overview] could not start a chat:', error);
              setFailed(true);
            } finally {
              creatingRef.current = false;
              setCreating(false);
            }
          }, [workspaceSnapshot]);

          if (!wide || !host) return null;
          return createPortal(
            h(ChatSection, {
              chats,
              sessions,
              statuses,
              loading,
              currentId,
              now,
              creating,
              error: failed,
              t: translate,
              onNewChat: createChat,
              onOpen: openChat,
              onMenu: openMenu,
              chatWorkspaceId: resolvedChatWorkspaceId,
              chatSessionIds,
            }),
            host,
          );
        }

        ctx.slots.inject(
          'conversation.session.header.utilities',
          () => ctx.slots.register({
            name: 'conversation.session.header.utilities',
            id: 'session-overview-controls',
            order: 100,
            locale: NS,
          }, HeaderControls),
        );

        ctx.slots.inject(
          'conversation.session.panel.section',
          () => ctx.slots.register({
            name: 'conversation.session.panel.section',
            id: 'session-overview',
            order: 10,
            label: () => t('tab.title'),
            locale: NS,
          }, OverviewPanel),
        );

        // The right-sidebar tab chips are capped to roughly three CJK characters
        // by the stylesheet above. After the pointer rests on a truncated title
        // for half a second, show the complete title in a body-level bubble so
        // the sidebar's clipping and stacking contexts cannot hide it.
        ctx.effect(() => {
          const tip = document.createElement('div');
          tip.className = 'dso-tab-tip';
          tip.setAttribute('role', 'tooltip');
          tip.setAttribute('data-dso-tab-tip', '');
          tip.hidden = true;
          document.body.appendChild(tip);
          let anchor = null;
          let timer = 0;

          const titleAt = (target) => (
            target && typeof target.closest === 'function'
              ? target.closest(TAB_TITLE_SELECTOR)
              : null
          );
          const clearTimer = () => {
            if (!timer) return;
            clearTimeout(timer);
            timer = 0;
          };
          const hide = () => {
            clearTimer();
            tip.hidden = true;
          };
          const forget = () => {
            hide();
            anchor = null;
          };
          const place = () => {
            if (!anchor || !anchor.isConnected) {
              forget();
              return;
            }
            const text = (anchor.textContent || '').trim();
            if (!text) {
              forget();
              return;
            }
            const chip = anchor.closest('[data-dockkit-tab]') || anchor;
            tip.textContent = text;
            tip.hidden = false;
            const rect = chip.getBoundingClientRect();
            const box = tip.getBoundingClientRect();
            const margin = 8;
            const gap = 6;
            const left = Math.max(
              margin,
              Math.min(rect.left + rect.width / 2 - box.width / 2, window.innerWidth - box.width - margin),
            );
            let top = rect.bottom + gap;
            if (top + box.height > window.innerHeight - margin) top = rect.top - box.height - gap;
            tip.style.left = `${Math.round(left)}px`;
            tip.style.top = `${Math.round(Math.max(margin, top))}px`;
          };
          const onOver = (event) => {
            if (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents) return;
            const next = titleAt(event.target);
            if (!next || next === anchor) return;
            forget();
            anchor = next;
            timer = setTimeout(() => {
              timer = 0;
              place();
            }, TAB_TIP_DELAY_MS);
          };
          const onOut = (event) => {
            if (!anchor || titleAt(event.relatedTarget) === anchor) return;
            forget();
          };
          const onPointerDown = () => forget();
          const onKeyDown = (event) => {
            if (event.key === 'Escape') forget();
          };
          document.addEventListener('mouseover', onOver, true);
          document.addEventListener('mouseout', onOut, true);
          document.addEventListener('pointerdown', onPointerDown, true);
          document.addEventListener('pointercancel', onPointerDown, true);
          document.addEventListener('scroll', forget, true);
          document.addEventListener('keydown', onKeyDown, true);
          window.addEventListener('resize', forget);
          return () => {
            clearTimer();
            document.removeEventListener('mouseover', onOver, true);
            document.removeEventListener('mouseout', onOut, true);
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('pointercancel', onPointerDown, true);
            document.removeEventListener('scroll', forget, true);
            document.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('resize', forget);
            tip.remove();
          };
        }, 'session-overview: tab title tooltip');

        // Older versions opened Overview as a right-sidebar tab. Remove those
        // persisted tabs as their session comes on screen; the cards now live
        // only in the always-visible session panel.
        ctx.effect(() => {
          const sidebar = ctx.sidebarRight;
          const cleanup = () => {
            try {
              const mounted = sidebar.mounted && typeof sidebar.mounted.getSnapshot === 'function'
                ? sidebar.mounted.getSnapshot()
                : undefined;
              const tabs = sidebar.openTabs && typeof sidebar.openTabs.getSnapshot === 'function'
                ? sidebar.openTabs.getSnapshot()
                : [];
              for (const tab of tabs) {
                if (!tab || tab.kind !== TAB_KIND || tab.sessionId !== mounted) continue;
                try { sidebar.close(tab.tabId); } catch (error) { console.warn('[session-overview] could not close old overview tab:', error); }
              }
            } catch (error) {
              console.warn('[session-overview] could not clean old overview tabs:', error);
            }
          };
          cleanup();
          const timer = setTimeout(cleanup, 400);
          const unsubMounted = sidebar.mounted && typeof sidebar.mounted.subscribe === 'function'
            ? sidebar.mounted.subscribe(cleanup)
            : null;
          const unsubTabs = sidebar.openTabs && typeof sidebar.openTabs.subscribe === 'function'
            ? sidebar.openTabs.subscribe(cleanup)
            : null;
          return () => {
            clearTimeout(timer);
            if (unsubMounted) unsubMounted();
            if (unsubTabs) unsubTabs();
          };
        }, 'session-overview: legacy overview tab cleanup');

        ctx.slots.inject(
          'sidebar.footer.action',
          () => ctx.slots.register({
            name: 'sidebar.footer.action',
            id: 'session-overview-chats',
            order: 40,
            locale: NS,
          }, SidebarChatMount),
        );
      },
    };
  },
});
