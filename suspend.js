const alarmName = 'suspend-idle-tabs';
const idleMs = 30 * 60_000;

function eligible(tab) {
  if (tab.active || tab.highlighted || tab.audible || tab.discarded ||
      !tab.autoDiscardable || tab.status !== 'complete' || tab.pendingUrl ||
      !/^https?:\/\//.test(tab.url)) return false;

  const { hostname: host, pathname } = new URL(tab.url);
  if (/\.pdf$/i.test(pathname) || /^(\*|●)|\bunsaved\b/i.test(tab.title)) return false;
  return !/(^|\.)((meet|docs)\.google\.com|teams\.microsoft\.com|teams\.live\.com|zoom\.us|zoom\.com|webex\.com|whereby\.com|discord\.com)$/.test(host);
}

async function sweep(startup = false) {
  const now = Date.now();
  const { inactivity = {}, restoreTime } = await chrome.storage.session.get(['inactivity', 'restoreTime']);
  const started = startup ? now : restoreTime;
  const next = {};
  for (const tab of await chrome.tabs.query({})) {
    if (tab.discarded) continue;
    if (tab.active) {
      next[tab.id] = { since: null };
      continue;
    }
    const previous = inactivity[tab.id];
    // lastAccessed records activation, not the end of a long foreground session.
    // Some windows arrive after onStartup. Only fast-track tabs predating this session.
    const restored = !previous && now - started <= 120_000 && tab.lastAccessed < started;
    const since = restored ? now - idleMs :
      previous?.since != null && previous.access === tab.lastAccessed ? previous.since : now;
    next[tab.id] = { access: tab.lastAccessed, since };
    if (now - since < idleMs || !eligible(tab)) continue;
    try {
      const current = await chrome.tabs.get(tab.id);
      if (current.lastAccessed !== tab.lastAccessed || current.url !== tab.url || !eligible(current)) continue;
      await chrome.tabs.discard(tab.id);
      delete next[tab.id];
    } catch {
      // Tabs can close or become ineligible during a sweep. Retry next minute.
    }
  }
  await chrome.storage.session.set({ inactivity: next, restoreTime: started ?? null });
}

async function scheduleSuspension(startup) {
  await chrome.alarms.create(alarmName, { periodInMinutes: 1, persistAcrossSessions: false });
  await sweep(startup);
}
chrome.runtime.onStartup.addListener(() => scheduleSuspension(true));
chrome.runtime.onInstalled.addListener(() => scheduleSuspension(false));
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === alarmName) return sweep();
});
