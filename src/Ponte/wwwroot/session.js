// Only remember references to saved connections. Never serialize a workspace,
// credentials, terminal contents, commands or file paths.
export function snapshot(workspaces, route) {
  const tabs = [];
  let active = route === 'board' ? 'board' : 'home';
  for (const ws of workspaces) {
    if (!ws.connId || !ws.active) continue;
    if (ws.id === route) active = ws.connId;
    tabs.push({ id: ws.connId, view: ws.active, desktop: !!(ws.rdp || ws.vnc), term: !!ws.term });
  }
  return { tabs, active };
}

export function restorePlan(raw, connections) {
  let saved;
  try { saved = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(saved?.tabs)) return null;
  const available = new Map(connections.map(c => [c.id, c]));
  const tabs = [];
  for (const item of saved.tabs) {
    const c = available.get(item?.id);
    if (!c) continue;
    const desktop = c.desktop === 'rdp' || c.desktop === 'vnc';
    const shell = c.ssh === true;
    if (item.view === 'desktop' ? !desktop : !shell || !['term', 'files'].includes(item.view)) continue;
    tabs.push({ connection: c, view: item.view, desktop: desktop && item.desktop === true, term: shell && item.term === true });
    available.delete(c.id);
  }
  if (!tabs.length) return null;
  return { tabs, active: saved.active };
}
