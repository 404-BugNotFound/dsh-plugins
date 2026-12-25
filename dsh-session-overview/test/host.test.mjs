import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  normalizeMcpPreferences,
  createMcpPreferenceStore,
  rootSessionId,
  discoverMcpStaticServers,
  discoverMcpServerNames,
  collectMcpToolsByServer,
  readMcpSnapshot,
  createMcpSessionGate,
  createMcpToolGuard,
  ensureChatWorkspace,
} from '../index.js';

const TOOL_NAMES = [
  'mcp__exa__web_search_exa', 'mcp__exa__web_fetch_exa',
  'list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource', 'read', 'write',
];

function makeContext({ enabled = ['exa'] } = {}) {
  const rootA = { id: 'A', header: {} };
  const rootB = { id: 'B', header: {} };
  const child = { id: 'C', header: { parentSession: 'A', origin: 'subagent' } };
  const grandchild = { id: 'C1', header: { parentSession: 'C', origin: 'subagent' } };
  const sessions = new Map([['A', rootA], ['B', rootB], ['C', child], ['C1', grandchild]]);
  const restrictionCalls = [];
  const disposed = [];
  const makeAgent = (id, session) => ({
    id,
    session,
    ctx: {
      tools: {
        restrict(filter) {
          restrictionCalls.push({ id, filter });
          return () => { disposed.push({ id, filter }); };
        },
      },
    },
  });
  const agents = [
    makeAgent('A', rootA),
    makeAgent('B', rootB),
    makeAgent('C', child),
    makeAgent('C1', grandchild),
  ];
  const manager = { list: () => [] };
  const loader = {
    entries: () => [
      { options: { name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'exa' } }, disabled: false },
      { options: { name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'off' } }, disabled: true },
    ],
  };
  const tools = { getAll: () => TOOL_NAMES.map((name) => ({ name })) };
  const ctx = {
    sessions: { get: (id) => sessions.get(id) },
    agents: { list: () => agents, get: (id) => agents.find((agent) => agent.id === id) },
    get(key) {
      if (key === 'tools') return tools;
      if (key === 'loader') return loader;
      if (key === 'mcpManager') return manager;
      return undefined;
    },
  };
  return { ctx, agents, sessions, restrictionCalls, disposed, tools, loader, manager };
}

// Preference normalization, version 1 migration and persistence.
assert.deepEqual(normalizeMcpPreferences({
  version: 2,
  defaults: ['exa', 'exa', '', 7],
  sessions: { A: { exa: false, bad: 'x' }, '': { exa: true }, B: [] },
}), {
  version: 2,
  defaults: ['exa'],
  sessions: { A: { exa: false } },
});
assert.deepEqual(normalizeMcpPreferences({
  sessions: { A: ['exa', 'exa', 7], '': ['x'], B: 'bad' },
}, { availableServers: ['exa'] }), {
  version: 2,
  defaults: ['exa'],
  sessions: {},
});
assert.deepEqual(normalizeMcpPreferences({
  sessions: { A: ['exa'], B: [] },
}, { availableServers: ['exa', 'other'] }), {
  version: 2,
  defaults: ['exa', 'other'],
  sessions: { A: { other: false }, B: { exa: false, other: false } },
});
const dir = await mkdtemp(join(tmpdir(), 'dso-test-'));
const file = join(dir, 'mcp-preferences.json');
const store = createMcpPreferenceStore(file, { availableServers: ['exa'] });
assert.deepEqual(store.getDefaults(), ['exa']);
assert.deepEqual(store.get('A'), ['exa']);
await store.set('A', 'exa', false);
assert.deepEqual(store.get('A'), []);
let parsed = JSON.parse(await readFile(file, 'utf8'));
assert.equal(parsed.version, 2);
assert.deepEqual(parsed.defaults, ['exa']);
assert.deepEqual(parsed.sessions.A, { exa: false });
const reread = createMcpPreferenceStore(file);
assert.deepEqual(reread.get('A'), []);
await reread.set('A', 'exa', true);
parsed = JSON.parse(await readFile(file, 'utf8'));
assert.equal(parsed.sessions.A, undefined);
await reread.setDefault('exa', false);
assert.deepEqual(reread.getDefaults(), []);
assert.deepEqual(reread.get('A'), []);
await reread.setDefault('exa', true);
assert.deepEqual(reread.getDefaults(), ['exa']);
assert.deepEqual(reread.get('A'), ['exa']);
await rm(dir, { recursive: true, force: true });

// Root lineage.
const { ctx } = makeContext();
assert.equal(rootSessionId(ctx, 'A'), 'A');
assert.equal(rootSessionId(ctx, 'B'), 'B');
assert.equal(rootSessionId(ctx, 'C'), 'A');
assert.equal(rootSessionId(ctx, 'C1'), 'A');

// Server discovery includes static rows, tool prefixes, and disabled rows.
assert.deepEqual([...discoverMcpStaticServers(ctx).keys()].sort(), ['exa', 'off']);
assert.deepEqual(discoverMcpServerNames(ctx), ['exa', 'off']);
assert.deepEqual([...collectMcpToolsByServer(ctx, ['exa', 'off']).entries()], [
  ['exa', ['mcp__exa__web_search_exa', 'mcp__exa__web_fetch_exa']],
]);

// Snapshot: static server visible even without manager; enabled reflects session switches.
const snapshot = readMcpSnapshot(undefined, {
  enabled: ['exa'],
  defaultEnabled: ['exa'],
  toolsByServer: collectMcpToolsByServer(ctx, ['exa', 'off']),
  staticServers: discoverMcpStaticServers(ctx),
});
assert.equal(snapshot.available, true);
assert.equal(snapshot.total, 2);
assert.equal(snapshot.enabled, 1);
assert.equal(snapshot.connected, 1);
assert.equal(snapshot.servers.find((row) => row.name === 'exa').enabled, true);
assert.equal(snapshot.servers.find((row) => row.name === 'exa').defaultEnabled, true);
assert.equal(snapshot.servers.find((row) => row.name === 'off').enabled, false);
assert.equal(snapshot.servers.find((row) => row.name === 'off').state, 'disabled');

// Gate: A (and its subagents) enabled; B starts fully off.
const mock = makeContext();
const gateStore = createMcpPreferenceStore(join(tmpdir(), `dso-unused-${Date.now()}.json`), { availableServers: [] });
await gateStore.set('A', 'exa', true);
const gate = createMcpSessionGate(mock.ctx, gateStore);
gate.refreshAll();
assert.deepEqual(mock.restrictionCalls.map((call) => call.id).sort(), ['B']);
assert.deepEqual(mock.restrictionCalls[0].filter.deny, [
  'list_mcp_resources',
  'mcp__exa__web_fetch_exa',
  'mcp__exa__web_search_exa',
  'read_mcp_resource',
  'list_mcp_resource_templates',
].sort());

// Toggle B on: its restriction is lifted immediately.
const before = mock.disposed.length;
await gateStore.set('B', 'exa', true);
gate.refreshSession('B');
assert.ok(mock.disposed.length > before);
assert.equal(mock.restrictionCalls.filter((call) => call.id === 'B').length, 1);
assert.deepEqual(mock.disposed[0].filter.deny.includes('mcp__exa__web_search_exa'), true);

// Toggle B off again: a fresh deny mask is applied.
await gateStore.set('B', 'exa', false);
gate.refreshSession('B');
const bCalls = mock.restrictionCalls.filter((call) => call.id === 'B');
assert.equal(bCalls.length, 2);
assert.ok(bCalls[1].filter.deny.includes('mcp__exa__web_search_exa'));

// Toggle A off: A and its nested subagents all receive the mask.
await gateStore.set('A', 'exa', false);
gate.refreshSession('A');
assert.deepEqual(mock.restrictionCalls.filter((call) => call.id === 'A').length, 1);
assert.deepEqual(mock.restrictionCalls.filter((call) => call.id === 'C').length, 1);
assert.deepEqual(mock.restrictionCalls.filter((call) => call.id === 'C1').length, 1);

// Guard catches disabled servers and shared resource tools for the right session.
const guard = createMcpToolGuard(mock.ctx, gateStore);
const exec = (id, name, args = {}) => ({ agent: { id }, name, arguments: args });
assert.equal(typeof guard(exec('A', 'mcp__exa__web_search_exa')), 'string');
assert.equal(guard(exec('A', 'read')), undefined);
assert.equal(typeof guard(exec('A', 'read_mcp_resource', { server: 'exa', uri: 'x' })), 'string');
assert.equal(guard(exec('A', 'list_mcp_resources', {})), undefined); // no server argument: schema validation owns it
assert.equal(guard({ name: 'mcp__exa__web_search_exa' }), undefined);

// Plugin unload releases every restriction it added.
gate.dispose();
const remaining = mock.disposed.length;
assert.ok(remaining >= 4);

// Chat workspace: create it once and migrate legacy cwd-only chat sessions.
{
  const directory = join(tmpdir(), 'dso-chats');
  const attached = [];
  const created = [];
  const workspace = {
    id: 'chat-workspace',
    title: '聊天',
    defaultEnvironmentId: 'env-chat',
    sessionIds: ['already-there'],
    async attachSession(id) {
      attached.push(id);
      workspace.sessionIds.push(id);
    },
  };
  const registry = {
    environments: { mainDirectory: (id) => (id === 'env-chat' ? directory : '') },
    async create(path, title) {
      created.push({ path, title });
      return workspace;
    },
  };
  const records = [
    { header: { id: 'chat-1', cwd: directory } },
    { header: { id: 'chat-2', cwd: directory.replaceAll('\\', '/') + '/' } },
    { header: { id: 'chat-subagent', cwd: directory, origin: 'subagent' } },
    { header: { id: 'project-session', cwd: join(tmpdir(), 'dso-other-project') } },
    { header: { id: 'already-there', cwd: directory } },
  ];
  const chatCtx = {
    workspaceRegistry: registry,
    get: (key) => (key === 'sessionQuery' ? { listSessions: async () => records } : undefined),
  };
  const result = await ensureChatWorkspace(chatCtx, directory);
  assert.equal(result, workspace);
  assert.deepEqual(created, [{ path: directory, title: '聊天' }]);
  assert.deepEqual(attached, ['chat-1', 'chat-2']);
  assert.equal(await ensureChatWorkspace({ get: () => undefined }, directory), null);
}

console.log('host tests passed');
