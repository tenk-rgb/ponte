import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot, restorePlan } from '../src/Ponte/wwwroot/session.js';

const connections = [
  { id: 'a', desktop: 'rdp', ssh: true },
  { id: 'b', desktop: 'none', ssh: true },
  { id: 'c', desktop: 'vnc', ssh: false },
];
const workspaces = [
  { id: 'ws1', connId: 'b', active: 'term', term: { command: 'ignore' } },
  { id: 'ws2', connId: 'a', active: 'files', rdp: {}, term: {}, files: { path: 'private' } },
  { id: 'ws3', connId: 'c', active: 'desktop', vnc: { password: 'private' } },
  { id: 'ws4', agentId: 'agent', active: 'term' },
  { id: 'ws5', local: true, active: 'term' },
];

test('restore order, selected machine, simultaneous sessions and files without secrets', () => {
  const saved = snapshot(workspaces, 'ws2');
  assert.deepEqual(saved, { active: 'a', tabs: [
    { id: 'b', view: 'term', desktop: false, term: true },
    { id: 'a', view: 'files', desktop: true, term: true },
    { id: 'c', view: 'desktop', desktop: true, term: false },
  ] });
  const plan = restorePlan(JSON.stringify(saved), connections);
  assert.equal(plan.active, 'a');
  assert.deepEqual(plan.tabs.map(t => t.connection.id), ['b', 'a', 'c']);
  assert.equal(plan.tabs[1].desktop && plan.tabs[1].term, true);
});

test('ignore invalid, duplicate, removed and disabled connections', () => {
  for (const raw of [null, 'bad', '{}', '{"tabs":{}}']) assert.equal(restorePlan(raw, connections), null);
  const tabs = [null, { id: 'missing', view: 'files' }, { id: 'b', view: 'desktop' },
    { id: 'c', view: 'term' }, { id: 'a', view: 'run' }, { id: 'b', view: 'files', desktop: true },
    { id: 'b', view: 'term' }];
  const plan = restorePlan(JSON.stringify({ tabs }), connections);
  assert.deepEqual(plan.tabs, [{ connection: connections[1], view: 'files', desktop: false, term: false }]);
});

test('remember board and home, forget closed remotes and skip local commands', () => {
  for (const route of ['home', 'board']) assert.equal(snapshot(workspaces, route).active, route);
  assert.deepEqual(snapshot(workspaces.slice(3), 'ws5'), { tabs: [], active: 'home' });
});
