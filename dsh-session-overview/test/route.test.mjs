import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

const tempHome = await mkdtemp(join(tmpdir(), 'dso-home-'));
process.env.USERPROFILE = tempHome;
process.env.HOME = tempHome;
const { apply, mcpPreferencesPath } = await import('../index.js');
assert.equal(mcpPreferencesPath(), join(tempHome, '.dsh', 'session-overview', 'mcp-preferences.json'));

const TOOL_NAMES = [
  'mcp__exa__web_search_exa', 'mcp__exa__web_fetch_exa',
  'list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource', 'read',
];

const sessions = new Map([
  ['A', { id: 'A', header: {} }],
  ['B', { id: 'B', header: {} }],
]);
const restrictionCalls = [];
const disposals = [];
const makeAgent = (id) => ({
  id,
  session: sessions.get(id),
  ctx: {
    tools: {
      restrict(filter) {
        restrictionCalls.push({ id, deny: filter.deny });
        return () => { disposals.push({ id, deny: filter.deny }); };
      },
    },
  },
});
const agents = [makeAgent('A'), makeAgent('B')];
const tools = {
  getAll: () => TOOL_NAMES.map((name) => ({ name })),
  guard: () => () => {},
};
const loader = {
  entries: () => [
    { options: { name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'exa' } }, disabled: false },
  ],
};
const manager = { list: () => [] };
const routes = new Map();
const listeners = new Map();
const chatDirectory = join(tempHome, '.dsh', 'chats');
const chatCreated = [];
const chatAttached = [];
const chatWorkspace = {
  id: 'chat-workspace',
  title: '聊天',
  defaultEnvironmentId: 'env-chat',
  sessionIds: [],
  async attachSession(id) {
    chatAttached.push(id);
    chatWorkspace.sessionIds.push(id);
  },
};
const workspaceRegistry = {
  environments: { mainDirectory: () => chatDirectory },
  async create(path, title) {
    chatCreated.push({ path, title });
    return chatWorkspace;
  },
};
const sessionQuery = {
  async listSessions() {
    return [
      { header: { id: 'legacy-chat', cwd: chatDirectory } },
      { header: { id: 'project', cwd: join(tempHome, 'project') } },
    ];
  },
};
const ctx = {
  webServer: { register(route) { routes.set(route.path, route); return () => routes.delete(route.path); } },
  subprocess: { resolveExecutable: async () => 'git' },
  workingDirectory: { get: () => 'D:\\work' },
  sessions: { get: (id) => sessions.get(id) },
  agents: { list: () => agents, get: (id) => agents.find((agent) => agent.id === id) },
  tools,
  workspaceRegistry,
  effect(fn) { return fn(); },
  on(event, fn) {
    const list = listeners.get(event) || [];
    list.push(fn);
    listeners.set(event, list);
    return () => {};
  },
  get(key) {
    if (key === 'mcpManager') return manager;
    if (key === 'loader') return loader;
    if (key === 'tools') return tools;
    if (key === 'sessionQuery') return sessionQuery;
    return undefined;
  },
  logger: { warn() {} },
};

apply(ctx);

// A missing file starts with every available server enabled by default.
assert.deepEqual(restrictionCalls, []);
const preferenceFile = mcpPreferencesPath();
await new Promise((resolve) => { setTimeout(resolve, 50); });
const before = JSON.parse(await (await import('node:fs/promises')).readFile(preferenceFile, 'utf8'));
assert.equal(before.version, 2);
assert.deepEqual(before.defaults, ['exa']);
assert.deepEqual(before.sessions, {});

const route = routes.get('/dsh-session-overview/mcp-preference');
assert.ok(route, 'preference route registered');
const chatRoute = routes.get('/dsh-session-overview/chat-directory');
assert.ok(chatRoute, 'chat directory route registered');

// The chat directory route prepares the hidden chat Workspace and migrates old chats.
{
  const req = Readable.from([]);
  req.method = 'POST';
  req.url = '/dsh-session-overview/chat-directory';
  req.headers = {};
  const res = {
    statusCode: 0,
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    end(chunk) { this.body = chunk === undefined ? '' : String(chunk); },
  };
  await chatRoute.handler(req, res, { principal: { kind: 'owner' } });
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.path, chatDirectory);
  assert.equal(json.workspaceId, 'chat-workspace');
  assert.equal(json.workspaceTitle, '聊天');
  assert.equal(existsSync(chatDirectory), true);
  assert.deepEqual(chatCreated, [{ path: chatDirectory, title: '聊天' }]);
  assert.deepEqual(chatAttached, ['legacy-chat']);
}

async function call(body, peer = { principal: { kind: 'owner' } }, raw) {
  const req = Readable.from([Buffer.from(raw !== undefined ? raw : JSON.stringify(body))]);
  req.method = 'POST';
  req.url = '/dsh-session-overview/mcp-preference';
  req.headers = {};
  const res = {
    statusCode: 0,
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    end(chunk) { this.body = chunk === undefined ? '' : String(chunk); },
  };
  await route.handler(req, res, peer);
  return { status: res.statusCode, json: res.body ? JSON.parse(res.body) : null };
}

// Non-owner and malformed requests are rejected.
assert.equal((await call({ sessionId: 'A', server: 'exa', enabled: false }, { principal: { kind: 'guest' } })).status, 403);
assert.equal((await call(null, undefined, 'not-json')).status, 400);
assert.equal((await call({ sessionId: 'A', server: 'exa' })).status, 400);
assert.equal((await call({ sessionId: 'missing', server: 'exa', enabled: false })).status, 404);
assert.equal((await call({ sessionId: 'A', server: 'unknown', enabled: true })).status, 404);
assert.equal((await call({ sessionId: 'A', server: 'exa', enabled: false, scope: 'bad' })).status, 400);

// Disable exa only in A: A gets a per-session override and mask, B is untouched.
let response = await call({ sessionId: 'A', server: 'exa', enabled: false });
assert.equal(response.status, 200);
assert.equal(response.json.scope, 'session');
assert.deepEqual(response.json.enabledServers, []);
assert.deepEqual(response.json.defaults, ['exa']);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'A').length, 1);
assert.ok(restrictionCalls.find((entry) => entry.id === 'A').deny.includes('mcp__exa__web_search_exa'));
assert.equal(restrictionCalls.filter((entry) => entry.id === 'B').length, 0);

// Enable exa in A again: the old mask is lifted immediately.
response = await call({ sessionId: 'A', server: 'exa', enabled: true });
assert.equal(response.status, 200);
assert.deepEqual(response.json.enabledServers, ['exa']);
assert.equal(disposals.filter((entry) => entry.id === 'A').length, 1);

// Disable exa only in B: A stays enabled.
response = await call({ sessionId: 'B', server: 'exa', enabled: false });
assert.equal(response.status, 200);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'B').length, 1);
assert.equal(disposals.filter((entry) => entry.id === 'A').length, 1);

// A newly created session inherits the all-session default (enabled).
sessions.set('C', { id: 'C', header: {} });
const agentC = makeAgent('C');
agents.push(agentC);
for (const listener of listeners.get('agent/created') || []) listener({ agent: agentC });
assert.equal(restrictionCalls.filter((entry) => entry.id === 'C').length, 0);

// A per-session override can still disable exa for C alone.
response = await call({ sessionId: 'C', server: 'exa', enabled: false });
assert.equal(response.status, 200);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'C').length, 1);

// "All sessions" off removes the default and every per-session exa override.
response = await call({ sessionId: 'A', server: 'exa', enabled: false, scope: 'all' });
assert.equal(response.status, 200);
assert.deepEqual(response.json.defaults, []);
assert.deepEqual(response.json.enabledServers, []);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'A').length, 2);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'B').length, 1);
assert.equal(restrictionCalls.filter((entry) => entry.id === 'C').length, 1);

// New sessions now inherit the all-session off default.
sessions.set('D', { id: 'D', header: {} });
const agentD = makeAgent('D');
agents.push(agentD);
for (const listener of listeners.get('agent/created') || []) listener({ agent: agentD });
assert.equal(restrictionCalls.filter((entry) => entry.id === 'D').length, 1);

// "All sessions" on restores the default and lifts every live agent's mask.
response = await call({ sessionId: 'A', server: 'exa', enabled: true, scope: 'all' });
assert.equal(response.status, 200);
assert.deepEqual(response.json.defaults, ['exa']);
assert.deepEqual(response.json.enabledServers, ['exa']);
assert.equal(disposals.filter((entry) => entry.id === 'A').length, 2);
assert.equal(disposals.filter((entry) => entry.id === 'B').length, 1);
assert.equal(disposals.filter((entry) => entry.id === 'C').length, 1);
assert.equal(disposals.filter((entry) => entry.id === 'D').length, 1);

// A session created after the default change inherits exa enabled.
sessions.set('E', { id: 'E', header: {} });
const agentE = makeAgent('E');
agents.push(agentE);
for (const listener of listeners.get('agent/created') || []) listener({ agent: agentE });
assert.equal(restrictionCalls.filter((entry) => entry.id === 'E').length, 0);

// The preference file is the durable source for a fresh store.
const after = JSON.parse(await (await import('node:fs/promises')).readFile(preferenceFile, 'utf8'));
assert.equal(after.version, 2);
assert.deepEqual(after.defaults, ['exa']);
assert.deepEqual(after.sessions, {});

await rm(tempHome, { recursive: true, force: true });
console.log('route tests passed');
