# Session overview sidebar

A local DeepSeek Harness bundle that adds project-less chats to the left sidebar, puts a compact Overview in the always-visible session panel, and replaces the session header's top-right cluster with three icon buttons.

## What it changes

### Left sidebar: Chats

- A **Chats** section sits above the built-in Workspace browser. Its header uses the same font size, weight and line height as DSH's Workspace section label.
- The **+** button creates or reuses a blank Session whose working directory is `~/.dsh/chats`. Chats are attached to a dedicated local Workspace named **聊天** at that directory. DSH only unlocks the composer for a blank Session with a Workspace, so this keeps new chats immediately usable without choosing one of the user's projects. The chat Workspace and its rows are hidden from the built-in Workspace browser (including its single-list view) while this section is active; the built-in “ungrouped” group is hidden too.
- Chat rows show title, relative time and live agent status, highlight the current chat, and open on click, Enter or Space. While the chat session (or one of its child agents) is running, a gray ring spinner is shown in the same position as the Workspace browser's session spinner; after the task ends, no status icon is left in front. The trailing ellipsis, right-click, or Shift+F10 opens DSH's normal Session context menu (rename, pin, archive, and so on).
- Blank chats that are not currently open are kept out of the list and reused by the next **New chat** action.

### Header

- The built-in Session panel toggle, reminder entry, header More menu and right-sidebar corner button are hidden while this plugin is active.
- Three icon buttons remain:
  - **Open in Explorer** — opens the Session's working directory through DSH's `open-in-app/open` route, following the `workingDirectory` projection with the Session-list directory as fallback.
  - **Overview panel** — sits between Explorer and the sidebar toggle and uses the rounded-square, top-right-pane glyph. It toggles the always-visible Session panel open and closed through DSH's own panel state; the icon's label and `aria-expanded` follow the panel.
  - **Open sidebar** — toggles the right sidebar without creating or opening an Overview tab. A small badge shows the running-subagent count.

### Overview cards (always-visible session panel)

The cards live in the always-visible Session panel beside the chat — the spot that previously held DSH's **Environment** section — so they are visible without opening the right sidebar. The plugin registers its own overview section in that panel, hides the built-in Environment and activity sections and the section header, and removes the panel's enclosing rounded surface so each card floats separately instead of being nested in one large box. The old right-sidebar **Overview** tab has been removed; persisted copies of it are closed automatically as their session comes on screen. The panel may grow down to the bottom edge of the input box, and when its content overflows a round down-chevron button at the bottom scrolls further. The duplicate “Overview” toolbar has been removed. The content is a quiet stack of DSH-token cards:

- **Workspace / Git** — folder name, branch, changed-file count with `+added / −deleted` lines, and context occupancy with a slim progress bar. Missing or non-Git directories show a clear message.
- **Usage** — DeepSeek balance (recharge and bonus wallets combined per currency) with a manual refresh icon beside the **用量** heading. That button refreshes only the balance request; the normal snapshot polling is unchanged.
- **Subagents** — running local subagent rows show an animated two-tone spinner ring (which keeps animating even when the system requests reduced motion); completed rows show a green check, and idle rows keep their muted ring glyph. The accessible label names the state. The second line is `名称 · 模型名 / 思考等级` with the raw effort id, for example `ux-reviewer · deepseek-v4.1-flash-1214 / max` (the state stays on the icon and in the accessible label). Live duration is shown at the end of the row. Clicking a local row opens DSH's built-in subagent chat in the right sidebar; the trailing arrow opens it in the main pane. External tasks stay informational.
- **MCP** — each row keeps the original status dot and server name on the left, with the switch on the right. Connection-state labels are intentionally omitted; the dot still follows the server state, the section header count is the number enabled/total, and the tool count remains in the row's tooltip. The section has an **Apply to** scope selector:
  - **This session** (default) changes only the current session's override and applies immediately.
  - **All sessions** changes the saved default for every session, including sessions created later, and clears per-server overrides so the new default is uniform.
  - A new install, or a migration from the old per-session-only file, enables every currently available MCP server by default. Explicit per-session exclusions from the old file are preserved.
  - Toggling a server off hides its `mcp__<server>__*` tools from that session's model (and its subagents) on the next model step. Toggling it on makes them visible again. No Host restart is needed. The switch changes **per-session tool availability**; it does not stop or restart the global MCP connection process.
  - The MCP card lists managed `mcpManager` rows, static `dsh-mcp-client` / manager server rows from the Loader (such as the profile's `mcp-exa`), and any remaining `mcp__…` tool namespaces.
- **Collapsible sections** — click a section heading to fold or unfold its body. Refresh errors keep already-shown data and offer a retry through the stale notice.
- **Long lists** — the Subagents and MCP lists show at most five entries by default. When more exist, **Show more** expands the full list and **Show less** collapses it back to five.

Right-sidebar tab chips size to their titles and wrap onto another row when needed. A long chip is capped at about **three CJK characters** (81px total, 47px title including its 8px fade) and fades out over its last 8px; shorter chips keep their exact content width.

## Data and privacy

- Git facts use the Host's `sessions` + `workingDirectory` services and read-only `git` subprocesses (no shell, optional locks disabled, per-command timeout). `+added / −deleted` come from `git diff HEAD --numstat`; changed files use `git status --porcelain=v1 --untracked-files=all`.
- MCP state comes from `ctx.mcpManager.list()`, static Loader rows, and the tool registry. The preference file is `~/.dsh/session-overview/mcp-preferences.json` (version 2: `defaults` plus per-session boolean overrides). Chat sessions use the directory `~/.dsh/chats` and the hidden **聊天** Workspace registered there; legacy cwd-only chats are attached to it on first load.
- Balance comes only from `ctx.deepseekAccount.getState()` / `getBalance()` when signed in. No credential or token is returned to the browser.
- Owner-authenticated routes on DSH's own web server (all responses `Cache-Control: no-store`):
  - `GET /dsh-session-overview/snapshot?sessionId=…`
  - `GET /dsh-session-overview/account?locale=…&version=…&timezoneOffsetSeconds=…`
  - `POST /dsh-session-overview/chat-directory` — creates the chat directory, ensures the hidden **聊天** Workspace exists, attaches legacy chat sessions, and returns `{ path, workspaceId, workspaceTitle }`.
  - `POST /dsh-session-overview/mcp-preference` — JSON `{ sessionId, server, enabled, scope: "session" | "all" }`.
- The snapshot includes `mcp.servers[].enabled` (effective for the current session), `defaultEnabled` (all-session default) and the resolved root `mcpSessionId`.
- MCP switching is implemented with DSH's agent-scoped `tools.restrict({ deny })` plus a synchronous `tools.guard` fallback for on-demand tools and the shared MCP resource tools. Subagents inherit their root Session's switches. `tools/change` and `agent/created` keep restrictions reconciled with live tool registrations; plugin unload releases every restriction it added.
- The browser polls the snapshot every 20 seconds and the account every 60 seconds, refreshes on window focus, and shows a non-blocking stale notice with Retry when a later refresh fails.
- Subagent membership, timing and model/reasoning details come from the existing Session store and `subagentCatalog`, `subagentTiming` and `modelSelection` projections. No extra session event is written and no model request is made.

## Limits

- Explorer is a Windows action. On other hosts DSH's open-in-app route refuses `explorer`.
- `+added / −deleted` cover tracked changes relative to `HEAD`; changed-file count includes untracked files. A repository without commits has no line counts yet.
- Context occupancy is absent until DSH's token meter has reported usage.
- `git` must be available on the Host's PATH; a non-repository directory shows “Not a Git repository”.
- Subagent rows list reachable descendants of the current root Session. The Overview panel prepares known child catalogs recursively, so deeper levels appear as parent catalogs arrive; a partial-load notice with Retry appears when a child catalog fails. Sidebar opening reuses DSH's built-in subagent chat resource (revealing an already-open tab rather than duplicating it); external task entries are informational.
- MCP switches control model-facing tool visibility per Session; they do not start, stop or reconfigure a global server process. Static MCP rows outside `mcpManager` are shown through Loader/tool discovery and cannot be globally enabled or disabled from this card. All-session defaults apply to new Sessions and to currently live agents immediately; closed Sessions inherit the default when resumed.
- Chat creation is local to the Host account (`~/.dsh/chats`). Its hidden **聊天** Workspace is a real registry entry (so DSH's own composer and Session flow work normally); deleting it from storage simply recreates it on the next load. Blank chats are reusable; they are listed only while current so an empty session does not clutter the sidebar.
- The right-sidebar tab strip wraps chips to a second row. DSH's docking kit measures drag placement along one horizontal row, so drag-to-reorder across wrapped rows is not specially handled.
- The overview cards use DSH's Session panel slot in place of its built-in Environment and activity sections. That panel hides when the layout has no gutter for it (for example while the right sidebar is open). While docked, its maximum height follows the bottom edge of the input box; when the content is taller, a down-chevron button at the bottom of the panel scrolls to more cards. DSH's composer seat is full-width and would otherwise paint over the panel's lower-left cards when the panel reaches the input bottom, so the chat aside layer is raised above the composer seat while the panel is present. Older right-sidebar Overview tabs are closed on load.
- Hiding the built-in Session panel toggle, reminders, More menu and right-sidebar corner button is intentional while this bundle is active. Disable or remove the bundle to restore them.
