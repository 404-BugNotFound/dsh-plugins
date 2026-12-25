/**
 * Host half of the Session overview bundle.
 *
 * It exposes owner-only routes on DSH's own web server for snapshots, balance,
 * chat preparation and MCP preferences:
 *   GET  /dsh-session-overview/snapshot?sessionId=...
 *   GET  /dsh-session-overview/account?locale=...&version=...&timezoneOffsetSeconds=...
 *   POST /dsh-session-overview/chat-directory
 *   POST /dsh-session-overview/mcp-preference
 *
 * The routes resolve the working directory through the Host's session services,
 * run Git without a shell, and read the existing MCP manager and DeepSeek
 * account services. No credentials or tokens are returned to the browser.
 */
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';

export const name = 'session-overview-sidebar';
export const inject = ['webServer', 'sessions', 'workingDirectory', 'subprocess', 'agents', 'tools', 'workspaceRegistry'];

const SNAPSHOT_PATH = '/dsh-session-overview/snapshot';
const ACCOUNT_PATH = '/dsh-session-overview/account';
const CHAT_DIRECTORY_PATH = '/dsh-session-overview/chat-directory';
const MCP_PREFERENCE_PATH = '/dsh-session-overview/mcp-preference';
const GIT_TIMEOUT_MS = 5_000;
const GIT_MAX_BUFFER = 8 * 1024 * 1024;
const MAX_PARAM_LENGTH = 128;
const MCP_RESOURCE_TOOLS = new Set(['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource']);

/**
 * Dedicated scratch directory for project-less chat sessions. It is registered
 * as the hidden chat Workspace (see ensureChatWorkspace) so DSH unlocks the
 * composer for blank chats, while the client keeps it out of the project list.
 * @param {string} home - host account home (injectable for tests).
 * @returns {string} absolute directory for chat sessions.
 */
export function chatDirectoryPath(home = homedir()) {
  return join(home, '.dsh', 'chats');
}

function sameDirectoryPath(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const normalize = (value) => value.replace(/[\\/]+$/u, '').replaceAll('\\', '/');
  const a = normalize(left);
  const b = normalize(right);
  if (!a || !b) return false;
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/**
 * Ensure the local directory used for project-less chats is registered as a
 * regular Workspace. DSH intentionally disables the composer for a blank
 * session whose Workspace vanished, so the chat workspace is the bridge that
 * lets a cwd-only chat start without asking for one of the user's projects.
 * The client hides this Workspace from the Workspace browser and renders its
 * sessions in the Chats section instead.
 *
 * @param {object} ctx - host context with workspaceRegistry and optional sessionQuery.
 * @param {string} directory - existing chat directory.
 * @returns {Promise<object | null>} the chat Workspace, or null when unavailable.
 */
export async function ensureChatWorkspace(ctx, directory) {
  const registry = ctx.workspaceRegistry || ctx.get?.('workspaceRegistry');
  if (!registry || typeof registry.create !== 'function') return null;
  const workspace = await registry.create(directory, '聊天');
  const workspacePath = typeof registry.environments?.mainDirectory === 'function'
    ? registry.environments.mainDirectory(workspace.defaultEnvironmentId)
    : directory;
  const query = ctx.get?.('sessionQuery');
  if (!query || typeof query.listSessions !== 'function' || typeof workspace.attachSession !== 'function') return workspace;
  try {
    const records = await query.listSessions();
    for (const record of records) {
      const header = record && record.header;
      if (!header || typeof header.id !== 'string' || typeof header.cwd !== 'string') continue;
      if (header.origin !== undefined) continue;
      if (!sameDirectoryPath(header.cwd, directory) && !sameDirectoryPath(header.cwd, workspacePath)) continue;
      if ((workspace.sessionIds || []).includes(header.id)) continue;
      await workspace.attachSession(header.id);
    }
  } catch {
    // Migration is best-effort; the Workspace itself still fixes new chats.
  }
  return workspace;
}

/**
 * Where per-session MCP switches are kept. The file lives beside the other
 * local DSH state and is not a plugin configuration document.
 * @param {string} home - host account home (injectable for tests).
 * @returns {string} absolute preference file path.
 */
export function mcpPreferencesPath(home = homedir()) {
  return join(home, '.dsh', 'session-overview', 'mcp-preferences.json');
}

function normalizeMcpNames(value) {
  if (!Array.isArray(value)) return [];
  const names = [];
  for (const name of value) {
    if (typeof name !== 'string' || !name || name.length > 64 || names.includes(name)) continue;
    names.push(name);
  }
  return names.sort();
}

/**
 * Keep only the durable, JSON-safe shape of the MCP preference file.
 *
 * Version 2 separates the all-session default (`defaults`) from per-session
 * overrides (`sessions[sessionId][serverName]`). Version 1 stored full lists
 * per session; it migrates to "all available servers are on by default" while
 * preserving every old session's explicit exclusions.
 *
 * @param {unknown} value - parsed file content.
 * @param {{ availableServers?: string[] }} [options] - servers available now.
 * @returns {{ version: 2, defaults: string[], sessions: Record<string, Record<string, boolean>> }} normalized state.
 */
export function normalizeMcpPreferences(value, options = {}) {
  const available = normalizeMcpNames(options.availableServers);
  const raw = value && typeof value === 'object' ? value : {};

  if (raw.version === 2) {
    const defaults = normalizeMcpNames(raw.defaults);
    const sessions = {};
    const source = raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {};
    for (const [sessionId, overrides] of Object.entries(source)) {
      if (!sessionId || sessionId.length > 256 || !overrides || typeof overrides !== 'object' || Array.isArray(overrides)) continue;
      const clean = {};
      for (const [name, enabled] of Object.entries(overrides)) {
        if (typeof name !== 'string' || !name || name.length > 64 || typeof enabled !== 'boolean') continue;
        clean[name] = enabled;
      }
      if (Object.keys(clean).length > 0) sessions[sessionId] = clean;
    }
    return { version: 2, defaults, sessions };
  }

  // Version 1 (or a missing/corrupt file): the union of old per-session lists
  // becomes the initial default when no server catalog is available.
  const legacy = raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {};
  const union = new Set();
  const oldSessions = new Map();
  for (const [sessionId, list] of Object.entries(legacy)) {
    if (!sessionId || sessionId.length > 256 || !Array.isArray(list)) continue;
    const enabled = new Set(normalizeMcpNames(list));
    oldSessions.set(sessionId, enabled);
    for (const name of enabled) union.add(name);
  }
  const defaults = available.length > 0 ? [...available].sort() : [...union].sort();
  const sessions = {};
  for (const [sessionId, enabled] of oldSessions) {
    const overrides = {};
    for (const name of defaults) {
      if (!enabled.has(name)) overrides[name] = false;
    }
    for (const name of enabled) {
      if (!defaults.includes(name)) overrides[name] = true;
    }
    if (Object.keys(overrides).length > 0) sessions[sessionId] = overrides;
  }
  return { version: 2, defaults, sessions };
}

/**
 * A small write-through preference store. Reads are synchronous because the
 * tool guard runs synchronously; writes serialize so two quick toggles cannot
 * overwrite each other.
 * @param {string} filePath - absolute JSON file path.
 * @param {{ availableServers?: string[] }} [options] - servers used to seed a
 *   missing file and to migrate version 1 without losing old exclusions.
 */
export function createMcpPreferenceStore(filePath, options = {}) {
  let raw = null;
  let needsPersist = true;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
    needsPersist = !raw || raw.version !== 2;
  } catch {
    needsPersist = true;
  }
  let state = normalizeMcpPreferences(raw, { availableServers: options.availableServers || [] });
  let queue = Promise.resolve();
  const persist = () => {
    const snapshot = state;
    const run = queue.then(async () => {
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    });
    queue = run.catch(() => {});
    return run;
  };
  const getDefaults = () => [...state.defaults];
  const get = (sessionId) => {
    const values = new Set(state.defaults);
    const overrides = state.sessions[sessionId] || {};
    for (const [name, enabled] of Object.entries(overrides)) {
      if (enabled) values.add(name);
      else values.delete(name);
    }
    return [...values].sort();
  };
  const set = (sessionId, serverName, enabled) => {
    const overrides = { ...(state.sessions[sessionId] || {}) };
    if (enabled === state.defaults.includes(serverName)) delete overrides[serverName];
    else overrides[serverName] = enabled;
    const sessions = { ...state.sessions };
    if (Object.keys(overrides).length > 0) sessions[sessionId] = overrides;
    else delete sessions[sessionId];
    state = { ...state, sessions };
    return persist();
  };
  const setDefault = (serverName, enabled) => {
    const defaults = new Set(state.defaults);
    if (enabled) defaults.add(serverName);
    else defaults.delete(serverName);
    const sessions = {};
    for (const [sessionId, overrides] of Object.entries(state.sessions)) {
      const next = { ...overrides };
      delete next[serverName];
      if (Object.keys(next).length > 0) sessions[sessionId] = next;
    }
    state = { version: 2, defaults: [...defaults].sort(), sessions };
    return persist();
  };
  const write = () => persist();
  const flush = () => queue;
  return { get, getDefaults, set, setDefault, write, flush, needsPersist };
}

function getService(ctx, key) {
  try {
    return typeof ctx.get === 'function' ? ctx.get(key) : ctx[key];
  } catch {
    return undefined;
  }
}

function toolDefinitions(ctx) {
  try {
    const tools = getService(ctx, 'tools');
    if (!tools || typeof tools.getAll !== 'function') return [];
    const all = tools.getAll();
    return Array.isArray(all) ? all : [];
  } catch {
    return [];
  }
}

/**
 * Resolve the ordinary Session that owns a subagent or side conversation.
 * Subagents inherit their root session's MCP switches.
 * @param {object} ctx - host context.
 * @param {string} sessionId - any live session id.
 * @returns {string} the root session id.
 */
export function rootSessionId(ctx, sessionId) {
  const lookup = (id) => {
    try {
      return ctx.sessions?.get?.(id) || ctx.agents?.get?.(id)?.session;
    } catch {
      return undefined;
    }
  };
  const seen = new Set();
  let cursor = sessionId;
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const header = lookup(cursor)?.header;
    if (!header || !header.parentSession) break;
    if (header.origin !== 'subagent' && header.origin !== 'side') break;
    if (!lookup(header.parentSession)) break;
    cursor = header.parentSession;
  }
  return cursor || sessionId;
}

/**
 * Read MCP server rows that do not go through the manager: static
 * `dsh-mcp-client` rows and managed server rows in the profile composition.
 * @param {object} ctx - host context with optional loader.
 * @returns {Map<string, { disabled: boolean }>} server name to row facts.
 */
export function discoverMcpStaticServers(ctx) {
  const servers = new Map();
  try {
    const loader = getService(ctx, 'loader');
    if (!loader || typeof loader.entries !== 'function') return servers;
    for (const entry of loader.entries()) {
      const moduleName = entry?.options?.name;
      if (moduleName !== '@deepseek-ai/dsh-mcp-client' && moduleName !== '@deepseek-ai/dsh-mcp-manager/server') continue;
      const config = entry.options.config;
      const serverName = config && typeof config.serverName === 'string' ? config.serverName : '';
      if (!serverName) continue;
      servers.set(serverName, { disabled: entry.disabled === true });
    }
  } catch {
    // The loader is optional for snapshot callers; tool names remain a fallback.
  }
  return servers;
}

/**
 * Resolve a model-facing MCP tool name to its server namespace.
 * @param {string} name - tool name.
 * @param {Iterable<string>} serverNames - known names, longest match wins.
 * @returns {string | undefined} server name.
 */
export function mcpServerFromToolName(name, serverNames = []) {
  if (typeof name !== 'string' || !name.startsWith('mcp__')) return undefined;
  const sorted = [...new Set(serverNames)]
    .filter((server) => typeof server === 'string' && server.length > 0)
    .sort((left, right) => right.length - left.length);
  for (const server of sorted) {
    if (name.startsWith(`mcp__${server}__`)) return server;
  }
  const rest = name.slice('mcp__'.length);
  const separator = rest.indexOf('__');
  return separator > 0 ? rest.slice(0, separator) : undefined;
}

/**
 * Discover every MCP server namespace visible in this Host: managed entries,
 * static client rows and tool prefixes (for servers outside the manager).
 * @param {object} ctx - host context.
 * @returns {string[]} server names.
 */
export function discoverMcpServerNames(ctx) {
  const names = new Set();
  try {
    const manager = getService(ctx, 'mcpManager');
    const rows = manager && typeof manager.list === 'function' ? manager.list() : [];
    for (const item of Array.isArray(rows) ? rows : []) {
      if (item && item.configured !== false && typeof item.name === 'string') names.add(item.name);
    }
  } catch {
    // A broken manager must not prevent static servers from being listed.
  }
  for (const name of discoverMcpStaticServers(ctx).keys()) names.add(name);
  for (const definition of toolDefinitions(ctx)) {
    if (typeof definition?.name === 'string' && definition.name.startsWith('mcp__')) {
      const server = mcpServerFromToolName(definition.name, names);
      if (server) names.add(server);
    }
  }
  return [...names].sort((left, right) => left.localeCompare(right));
}

/**
 * Group visible MCP tool names by server namespace.
 * @param {object} ctx - host context.
 * @param {string[]} serverNames - names discovered for this snapshot.
 * @returns {Map<string, string[]>} server name to tool names.
 */
export function collectMcpToolsByServer(ctx, serverNames = discoverMcpServerNames(ctx)) {
  const grouped = new Map();
  for (const definition of toolDefinitions(ctx)) {
    const name = typeof definition?.name === 'string' ? definition.name : '';
    if (!name.startsWith('mcp__')) continue;
    const server = mcpServerFromToolName(name, serverNames);
    if (!server) continue;
    const list = grouped.get(server) || [];
    list.push(name);
    grouped.set(server, list);
  }
  return grouped;
}

function readJsonBody(req, maxBytes = 4_096) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('request body is too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('request body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

function rejectMethod(res, allow) {
  res.statusCode = 405;
  res.setHeader('allow', allow);
  res.end();
}

function readParam(searchParams, key, fallback, maxLength = MAX_PARAM_LENGTH) {
  const value = searchParams.get(key);
  return value !== null && value.length > 0 && value.length <= maxLength ? value : fallback;
}

async function withTimeout(promise, timeoutMs, fallback) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((resolve) => {
        timer = setTimeout(() => { resolve(fallback); }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run one read-only Git command through DSH's subprocess capability.
 * The capability owns process cleanup and works across local execution
 * providers; no shell is involved and the argv array is never split.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host context with `subprocess`.
 * @param {string} executable - resolved git executable (or `git` for PATH lookup).
 * @param {string} cwd - absolute working directory.
 * @param {readonly string[]} args - git arguments after the global options.
 * @returns {Promise<string>} captured stdout.
 */
export async function runGitWithContext(ctx, executable, cwd, args) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error('git command timed out'));
  }, GIT_TIMEOUT_MS);
  let handle;
  try {
    handle = ctx.subprocess.spawn({
      argv: [executable, '--no-optional-locks', '-c', 'core.quotepath=false', ...args],
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: GIT_MAX_BUFFER },
        stderr: { maxBytes: 64 * 1024 },
      },
      graceMs: 1_000,
      signal: controller.signal,
      env: { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' },
    });
    const outcome = await handle.done;
    if (!outcome || outcome.exitCode !== 0) throw new Error('git command failed');
    const reader = handle.collected && handle.collected.stdout;
    return reader ? reader.readFrom(0).text : '';
  } catch (error) {
    if (controller.signal.aborted) throw new Error('git command timed out');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Read the working tree's current Git facts. This never writes to the index
 * (`--no-optional-locks` plus GIT_OPTIONAL_LOCKS=0) and never blocks the route
 * longer than GIT_TIMEOUT_MS per command.
 *
 * @param {string} cwd - absolute working directory from the Host session.
 * @param {(cwd: string, args: readonly string[]) => Promise<string>} runGit - argv-only command runner.
 * @returns {Promise<object>} A small JSON-safe git summary.
 */
export async function readGitSnapshot(cwd, runGit) {
  if (typeof runGit !== 'function') throw new TypeError('readGitSnapshot requires a git runner');
  let root;
  try {
    root = (await runGit(cwd, ['rev-parse', '--show-toplevel'])).trim();
  } catch {
    return { inRepo: false, name: basename(cwd) || cwd };
  }
  if (!root) return { inRepo: false, name: basename(cwd) || cwd };

  const safe = async (args) => {
    try {
      return await runGit(cwd, args);
    } catch {
      return '';
    }
  };

  const [symbolic, shortSha, status, numstat] = await Promise.all([
    safe(['symbolic-ref', '--quiet', '--short', 'HEAD']),
    safe(['rev-parse', '--short', 'HEAD']),
    safe(['status', '--porcelain=v1', '--untracked-files=all']),
    safe(['diff', 'HEAD', '--numstat']),
  ]);

  const branch = symbolic.trim() || shortSha.trim();
  const changedFiles = status
    .split(/\r?\n/u)
    .filter((line) => line.trim() !== '')
    .length;

  let added = 0;
  let deleted = 0;
  for (const line of numstat.split(/\r?\n/u)) {
    const first = line.indexOf('\t');
    const second = first === -1 ? -1 : line.indexOf('\t', first + 1);
    if (first === -1 || second === -1) continue;
    const add = Number(line.slice(0, first));
    const del = Number(line.slice(first + 1, second));
    if (Number.isFinite(add)) added += add;
    if (Number.isFinite(del)) deleted += del;
  }

  return {
    inRepo: true,
    name: basename(root.replace(/[\\/]+$/u, '')) || basename(cwd) || cwd,
    root,
    branch,
    changedFiles,
    added,
    deleted,
  };
}

/**
 * Summarise the MCP fleet: manager entries, static client rows and tools from
 * namespaces outside the manager. `enabled` is the current session's switch.
 *
 * @param {{ list?: () => unknown[] } | undefined} manager - ctx.mcpManager.
 * @param {object} [extras] - discovered static rows, tools and session switches.
 * @returns {object} JSON-safe MCP summary.
 */
export function readMcpSnapshot(manager, extras = {}) {
  const enabled = extras.enabled instanceof Set
    ? extras.enabled
    : new Set(Array.isArray(extras.enabled) ? extras.enabled : []);
  const defaultEnabled = extras.defaultEnabled === undefined
    ? enabled
    : extras.defaultEnabled instanceof Set
      ? extras.defaultEnabled
      : new Set(Array.isArray(extras.defaultEnabled) ? extras.defaultEnabled : []);
  const toolsByServer = extras.toolsByServer instanceof Map ? extras.toolsByServer : new Map();
  const staticServers = extras.staticServers instanceof Map ? extras.staticServers : new Map();
  const servers = new Map();
  let managerAvailable = false;

  if (manager && typeof manager.list === 'function') {
    managerAvailable = true;
    try {
      const raw = manager.list();
      for (const item of Array.isArray(raw) ? raw : []) {
        if (!item || typeof item !== 'object' || typeof item.name !== 'string') continue;
        if (item.configured === false) continue;
        const state = typeof item.status?.state === 'string' ? item.status.state : 'unknown';
        const toolNames = toolsByServer.get(item.name);
        const toolCount = state === 'connected' && Number.isFinite(item.status?.toolCount)
          ? item.status.toolCount
          : toolNames && toolNames.length > 0 ? toolNames.length : undefined;
        servers.set(item.name, {
          name: item.name,
          state,
          connected: state === 'connected',
          ...(toolCount === undefined ? {} : { toolCount }),
          source: 'manager',
          enabled: enabled.has(item.name),
          defaultEnabled: defaultEnabled.has(item.name),
        });
      }
    } catch {
      // Fall through to static discovery; the manager is optional.
    }
  }

  for (const [name, info] of staticServers) {
    if (servers.has(name)) continue;
    const toolNames = toolsByServer.get(name) || [];
    const state = info && info.disabled ? 'disabled' : toolNames.length > 0 ? 'connected' : 'unknown';
    servers.set(name, {
      name,
      state,
      connected: state === 'connected',
      ...(toolNames.length > 0 ? { toolCount: toolNames.length } : {}),
      source: 'static',
      enabled: enabled.has(name),
      defaultEnabled: defaultEnabled.has(name),
    });
  }

  for (const [name, toolNames] of toolsByServer) {
    if (servers.has(name)) continue;
    servers.set(name, {
      name,
      state: 'connected',
      connected: true,
      toolCount: toolNames.length,
      source: 'tools',
      enabled: enabled.has(name),
      defaultEnabled: defaultEnabled.has(name),
    });
  }

  const rows = [...servers.values()].sort((left, right) => left.name.localeCompare(right.name));
  const available = managerAvailable || rows.length > 0;
  if (!available) return { available: false, total: 0, connected: 0, enabled: 0, servers: [] };
  return {
    available: true,
    total: rows.length,
    connected: rows.filter((server) => server.connected).length,
    enabled: rows.filter((server) => server.enabled).length,
    servers: rows,
  };
}

/**
 * Apply one session's MCP switch set to every live agent in that session's
 * tree. MCP tools are inherited from the global tool layer, so an agent-scoped
 * deny mask hides them on the next model step without touching the server
 * process or any other session. Changes to the tool registry are observed and
 * reconciled with a microtask-style refresh.
 *
 * @param {object} ctx - host context with agents and tools.
 * @param {{ get: (id: string) => string[] }} store - per-session preference store.
 */
export function createMcpSessionGate(ctx, store) {
  const records = new Map();
  let timer = null;
  let stopped = false;
  const warn = (message, error) => {
    try {
      const logger = ctx.logger;
      if (logger && typeof logger.warn === 'function') logger.warn(`[session-overview] ${message}:`, error);
      else console.warn(`[session-overview] ${message}:`, error);
    } catch {
      // Diagnostics must never break a tool restriction update.
    }
  };

  const denyFor = (rootId, definitions, serverNames) => {
    const enabled = new Set(store.get(rootId));
    const deny = new Set();
    for (const definition of definitions) {
      const name = definition && typeof definition.name === 'string' ? definition.name : '';
      if (name.startsWith('mcp__')) {
        const server = mcpServerFromToolName(name, serverNames);
        if (server && !enabled.has(server)) deny.add(name);
      } else if (enabled.size === 0 && MCP_RESOURCE_TOOLS.has(name)) {
        deny.add(name);
      }
    }
    return [...deny].sort();
  };

  const refreshAgent = (agent) => {
    if (stopped || !agent || typeof agent.id !== 'string') return;
    const rootId = rootSessionId(ctx, agent.id);
    const deny = denyFor(rootId, toolDefinitions(ctx), discoverMcpServerNames(ctx));
    const key = deny.join('\u0000');
    const previous = records.get(agent.id);
    if (previous && previous.rootId === rootId && previous.key === key) return;
    if (previous) {
      try {
        if (typeof previous.dispose === 'function') previous.dispose();
      } catch (error) {
        warn('could not lift the previous MCP tool restriction', error);
      }
      records.delete(agent.id);
    }
    let dispose;
    if (deny.length > 0) {
      try {
        const tools = agent.ctx && (agent.ctx.tools
          || (typeof agent.ctx.get === 'function' ? agent.ctx.get('tools') : undefined));
        if (!tools || typeof tools.restrict !== 'function') throw new Error('agent-scoped tools service is unavailable');
        dispose = tools.restrict({ deny });
      } catch (error) {
        warn('could not apply the MCP tool restriction', error);
        return;
      }
    }
    records.set(agent.id, { rootId, key, dispose });
  };

  const refreshAll = () => {
    if (stopped) return;
    try {
      for (const agent of ctx.agents.list()) refreshAgent(agent);
    } catch (error) {
      warn('could not refresh MCP tool restrictions', error);
    }
  };

  const refreshSession = (sessionId) => {
    if (stopped) return;
    const rootId = rootSessionId(ctx, sessionId);
    try {
      for (const agent of ctx.agents.list()) {
        if (rootSessionId(ctx, agent.id) === rootId) refreshAgent(agent);
      }
    } catch (error) {
      warn('could not refresh the session MCP tool restrictions', error);
    }
  };

  const scheduleRefresh = () => {
    if (stopped || timer !== null) return;
    timer = setTimeout(() => {
      timer = null;
      refreshAll();
    }, 0);
    if (timer && typeof timer.unref === 'function') timer.unref();
  };

  const handleCreated = (agent) => {
    refreshAgent(agent);
  };

  const handleDisposed = (agent) => {
    const id = agent && agent.id;
    const record = records.get(id);
    if (!record) return;
    try {
      if (typeof record.dispose === 'function') record.dispose();
    } catch (error) {
      warn('could not release a disposed agent MCP restriction', error);
    }
    records.delete(id);
  };

  const dispose = () => {
    stopped = true;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    for (const [id, record] of records) {
      try {
        if (typeof record.dispose === 'function') record.dispose();
      } catch (error) {
        warn('could not release an MCP restriction during unload', error);
      }
      records.delete(id);
    }
  };

  return { refreshAgent, refreshAll, refreshSession, scheduleRefresh, handleCreated, handleDisposed, dispose };
}

/**
 * Synchronous last-line guard for MCP calls. Restrictions hide inherited tools
 * from the model; this guard also covers per-agent on-demand tools and the
 * shared MCP resource tools, which carry the server name as an argument.
 *
 * @param {object} ctx - host context.
 * @param {{ get: (id: string) => string[] }} store - per-session preference store.
 * @returns {(exec: object) => string | undefined} tools.guard callback.
 */
export function createMcpToolGuard(ctx, store) {
  return (exec) => {
    if (!exec || !exec.agent || typeof exec.agent.id !== 'string') return undefined;
    const name = typeof exec.name === 'string' ? exec.name : '';
    let server;
    if (name.startsWith('mcp__')) {
      server = mcpServerFromToolName(name, discoverMcpServerNames(ctx));
    } else if (MCP_RESOURCE_TOOLS.has(name)) {
      const args = exec.arguments;
      if (args && typeof args === 'object' && typeof args.server === 'string') server = args.server;
    }
    if (!server) return undefined;
    const enabled = store.get(rootSessionId(ctx, exec.agent.id));
    if (enabled.includes(server)) return undefined;
    return `MCP server "${server}" is disabled for this session. Enable it in the Overview MCP section first.`;
  };
}

/**
 * Read the account's current wallet balances through the Host account service.
 * Only public account metadata and wallet strings leave the Host.
 *
 * @param {object | undefined} account - ctx.deepseekAccount.
 * @param {{ version: string, locale: string, timezoneOffsetSeconds: number }} client - UI identity.
 * @returns {Promise<object>} JSON-safe wallet summary.
 */
export async function readAccountSnapshot(account, client) {
  if (!account || typeof account.getState !== 'function') return { status: 'unavailable' };
  let state;
  try {
    state = await account.getState();
  } catch {
    return { status: 'failed' };
  }
  if (!state || state.status !== 'credential-stored') return { status: 'signed-out' };
  let balance;
  try {
    balance = await account.getBalance(client);
  } catch {
    return { status: 'failed' };
  }
  if (balance === null || balance === undefined) return { status: 'signed-out' };
  if (balance.status === 'failed') return { status: 'failed' };
  if (balance.status !== 'ready') return { status: 'failed' };
  return {
    status: 'ready',
    wallets: Array.isArray(balance.value) ? balance.value : [],
    bonusWallets: Array.isArray(balance.bonusWallets) ? balance.bonusWallets : [],
  };
}

/**
 * Mount the read-only routes. All sensitive work happens inside the Host;
 * admission and owner checks are supplied by DSH's web server route API.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 */
export function apply(ctx) {
  let resolvedGit;
  /** Resolve git once; if resolution fails, fall back to PATH lookup by the provider. */
  const executable = async () => {
    if (resolvedGit === undefined) {
      resolvedGit = Promise.resolve(ctx.subprocess.resolveExecutable('git'))
        .then((value) => value || 'git')
        .catch(() => 'git');
    }
    return resolvedGit;
  };
  const gitRunner = async (cwd, args) => runGitWithContext(ctx, await executable(), cwd, args);
  const preferenceFile = mcpPreferencesPath();
  const mcpPreferences = createMcpPreferenceStore(preferenceFile, {
    availableServers: discoverMcpServerNames(ctx),
  });
  const mcpGate = createMcpSessionGate(ctx, mcpPreferences);

  // A missing file starts with every available MCP server on by default; a
  // version 1 file migrates to the same all-session default while preserving
  // each old session's explicit exclusions.
  if (mcpPreferences.needsPersist) void mcpPreferences.write().catch(() => {});

  ctx.effect(() => () => { mcpGate.dispose(); }, 'session-overview: MCP session restrictions');
  ctx.effect(() => ctx.tools.guard(createMcpToolGuard(ctx, mcpPreferences)), 'session-overview: MCP session guard');
  ctx.on('agent/created', ({ agent }) => { mcpGate.handleCreated(agent); });
  ctx.on('agent/disposed', ({ agent }) => { mcpGate.handleDisposed(agent); });
  ctx.on('tools/change', () => { mcpGate.scheduleRefresh(); });
  mcpGate.refreshAll();

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: SNAPSHOT_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') {
        sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
        return;
      }
      if (req.method !== 'GET') {
        rejectMethod(res, 'GET');
        return;
      }
      const url = new URL(String(req.url), 'http://localhost');
      const sessionId = readParam(url.searchParams, 'sessionId', '', 256);
      if (!sessionId) {
        sendJson(res, 400, { code: 'bad-request', message: 'sessionId is required' });
        return;
      }
      const session = ctx.sessions.get(sessionId);
      if (!session) {
        sendJson(res, 404, { code: 'session-not-found', message: 'session is not live on this host' });
        return;
      }
      let cwd;
      try {
        cwd = ctx.workingDirectory.get(session);
      } catch {
        cwd = undefined;
      }
      if (!cwd) {
        sendJson(res, 404, { code: 'no-working-directory', message: 'session has no working directory' });
        return;
      }
      try {
        const rootId = rootSessionId(ctx, sessionId);
        const serverNames = discoverMcpServerNames(ctx);
        const enabled = mcpPreferences.get(rootId);
        const defaultEnabled = mcpPreferences.getDefaults();
        const toolsByServer = collectMcpToolsByServer(ctx, serverNames);
        const staticServers = discoverMcpStaticServers(ctx);
        const [git, mcp] = await Promise.all([
          readGitSnapshot(cwd, gitRunner),
          Promise.resolve(readMcpSnapshot(ctx.get('mcpManager'), { enabled, defaultEnabled, toolsByServer, staticServers })),
        ]);
        sendJson(res, 200, {
          version: 1,
          fetchedAt: Date.now(),
          cwd,
          git,
          mcp,
          mcpSessionId: rootId,
        });
      } catch {
        sendJson(res, 500, { code: 'snapshot-failed', message: 'could not read session overview' });
      }
    },
  }), `session-overview: GET ${SNAPSHOT_PATH}`);

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: ACCOUNT_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') {
        sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
        return;
      }
      if (req.method !== 'GET') {
        rejectMethod(res, 'GET');
        return;
      }
      const url = new URL(String(req.url), 'http://localhost');
      const locale = readParam(url.searchParams, 'locale', 'en', 64) || 'en';
      const version = readParam(url.searchParams, 'version', '0.4.0-alpha.1', 64) || '0.4.0-alpha.1';
      const rawOffset = url.searchParams.get('timezoneOffsetSeconds');
      const parsedOffset = rawOffset === null ? Number.NaN : Number(rawOffset);
      const timezoneOffsetSeconds = Number.isFinite(parsedOffset) && Math.abs(parsedOffset) <= 86_400
        ? Math.trunc(parsedOffset)
        : -new Date().getTimezoneOffset() * 60;
      const account = ctx.get('deepseekAccount');
      const snapshot = await withTimeout(
        readAccountSnapshot(account, { locale, version, timezoneOffsetSeconds }),
        12_000,
        { status: 'failed' },
      );
      sendJson(res, 200, snapshot);
    },
  }), `session-overview: GET ${ACCOUNT_PATH}`);

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: CHAT_DIRECTORY_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') {
        sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
        return;
      }
      if (req.method !== 'POST') {
        rejectMethod(res, 'POST');
        return;
      }
      try {
        const directory = chatDirectoryPath();
        await mkdir(directory, { recursive: true });
        const workspace = await ensureChatWorkspace(ctx, directory);
        sendJson(res, 200, {
          path: directory,
          workspaceId: workspace ? workspace.id : null,
          workspaceTitle: workspace ? workspace.title : null,
        });
      } catch {
        sendJson(res, 500, { code: 'chat-directory-failed', message: 'could not prepare the chat workspace' });
      }
    },
  }), `session-overview: POST ${CHAT_DIRECTORY_PATH}`);

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: MCP_PREFERENCE_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') {
        sendJson(res, 403, { code: 'forbidden', message: 'owner access required' });
        return;
      }
      if (req.method !== 'POST') {
        rejectMethod(res, 'POST');
        return;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        sendJson(res, 400, { code: 'bad-request', message: 'a JSON body is required' });
        return;
      }
      const sessionId = body && typeof body.sessionId === 'string' ? body.sessionId.slice(0, 256) : '';
      const server = body && typeof body.server === 'string' ? body.server : '';
      const enabled = body && body.enabled;
      const scope = body && body.scope === 'all' ? 'all' : 'session';
      if (!sessionId || !server || typeof enabled !== 'boolean' || !/^[A-Za-z0-9_-]{1,64}$/u.test(server)
        || (body.scope !== undefined && body.scope !== 'session' && body.scope !== 'all')) {
        sendJson(res, 400, { code: 'bad-request', message: 'sessionId, server, enabled and scope are required' });
        return;
      }
      let live;
      try {
        live = ctx.sessions.get(sessionId) || ctx.agents.get(sessionId)?.session;
      } catch {
        live = undefined;
      }
      if (!live) {
        sendJson(res, 404, { code: 'session-not-found', message: 'session is not live on this host' });
        return;
      }
      const rootId = rootSessionId(ctx, sessionId);
      if (enabled && !discoverMcpServerNames(ctx).includes(server) && !mcpPreferences.get(rootId).includes(server)) {
        sendJson(res, 404, { code: 'mcp-server-not-found', message: 'MCP server is not available on this host' });
        return;
      }
      const pending = scope === 'all'
        ? mcpPreferences.setDefault(server, enabled)
        : mcpPreferences.set(rootId, server, enabled);
      if (scope === 'all') mcpGate.refreshAll();
      else mcpGate.refreshSession(rootId);
      try {
        await pending;
      } catch {
        sendJson(res, 500, { code: 'mcp-preference-failed', message: 'could not save the MCP switch' });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        sessionId: rootId,
        server,
        enabled,
        scope,
        enabledServers: mcpPreferences.get(rootId),
        defaults: mcpPreferences.getDefaults(),
      });
    },
  }), `session-overview: POST ${MCP_PREFERENCE_PATH}`);
}
