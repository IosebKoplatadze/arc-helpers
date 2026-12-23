importScripts('suspend.js');

// ---- Cmd+Shift+C: copy current URL + Chrome-style "Link copied" toast ----
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['CLIPBOARD'],
    justification: 'Copy the current tab URL',
  });
}

function showToast() {
  const id = 'arc-helpers-toast';
  document.getElementById(id)?.remove();
  const host = Object.assign(document.createElement('div'), { id });
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      .t { position: fixed; left: 50%; bottom: 24px; transform: translate(-50%, 8px);
           z-index: 2147483647; display: flex; align-items: center; gap: 10px;
           padding: 10px 16px; border-radius: 8px; background: #1f1f1f; color: #e3e3e3;
           font: 500 13px/20px system-ui, -apple-system, sans-serif;
           box-shadow: 0 4px 12px rgba(0,0,0,.35); opacity: 0;
           transition: opacity .15s, transform .15s; pointer-events: none; }
      .t.on { opacity: 1; transform: translate(-50%, 0); }
      svg { width: 18px; height: 18px; fill: #a8c7fa; }
    </style>
    <div class="t"><svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>Link copied</div>`;
  document.documentElement.appendChild(host);
  const t = root.querySelector('.t');
  requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => host.remove(), 200); }, 1800);
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'copy-url') return;
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab?.url) return;
  await ensureOffscreen();
  const copied = await chrome.runtime.sendMessage({ type: 'copy', text: tab.url });
  if (!copied) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: showToast });
  } catch {
    // chrome:// and Web Store pages can't be scripted; fall back to a badge.
    await chrome.action.setBadgeText({ text: '✓', tabId: tab.id });
    setTimeout(() => chrome.action.setBadgeText({ text: '', tabId: tab.id }), 1200);
  }
});

// ---- Pinned tabs remember their pinned URL; closing one resets it in place ----
// session: homes { [tabId]: url }, slots { [tabId]: index }, adoptedAt
// local:   order[] — pinned URLs in window/index order, survives restarts
const get = async (k) => (await chrome.storage.session.get(k))[k] ?? {};
const set = (k, v) => chrome.storage.session.set({ [k]: v });

// Handlers read-modify-write the same keys; run them one at a time so none is lost.
let queue = Promise.resolve();
const serial = (fn) => (...args) => (queue = queue.then(() => fn(...args)).catch(console.error));

async function sortedPinned() {
  const pinned = await chrome.tabs.query({ pinned: true });
  return pinned.sort((a, b) => a.windowId - b.windowId || a.index - b.index);
}

// Record every pinned tab's home and slot. A pinned tab we have not seen yet
// (restored after a restart, or present when the extension reloaded) takes its
// home from the saved order while that restore is still arriving.
async function snapshot() {
  const [homes, slots] = [await get('homes'), await get('slots')];
  const { adoptedAt = 0 } = await chrome.storage.session.get('adoptedAt');
  const { order = [] } = await chrome.storage.local.get('order');
  const restoring = Date.now() - adoptedAt < 120_000;
  const pinned = await sortedPinned();
  pinned.forEach((t, i) => {
    // Only tabs that predate this session (restored ones) take a saved home by position.
    const restored = restoring && t.lastAccessed < adoptedAt;
    homes[t.id] ??= (restored && order[i]) || t.pendingUrl || t.url;
    slots[t.id] = t.index;
  });
  await set('homes', homes);
  await set('slots', slots);
  // Windows can arrive one by one after a restart; don't shrink the saved order mid-restore.
  if (!restoring || pinned.length >= order.length) {
    await chrome.storage.local.set({ order: pinned.map((t) => homes[t.id]) });
  }
}

async function adopt() {
  await chrome.storage.session.set({ homes: {}, slots: {}, adoptedAt: Date.now() });
  await snapshot();
}
chrome.runtime.onStartup.addListener(serial(adopt));
chrome.runtime.onInstalled.addListener(serial(adopt));

chrome.tabs.onUpdated.addListener(serial(async (tabId, change, tab) => {
  if (!('pinned' in change)) return;
  if (!change.pinned) {
    // Chrome unpins a pinned tab just before closing it. Forget its home only if the
    // tab is still open a moment later, i.e. the user really unpinned it.
    setTimeout(serial(async () => {
      const t = await chrome.tabs.get(tabId).catch(() => null);
      if (!t || t.pinned) return;
      const [homes, slots] = [await get('homes'), await get('slots')];
      delete homes[tabId];
      delete slots[tabId];
      await set('homes', homes);
      await set('slots', slots);
      await snapshot();
    }), 500);
    return;
  }
  const homes = await get('homes');
  homes[tabId] ??= tab.url;
  await set('homes', homes);
  await snapshot();
}));
chrome.tabs.onMoved.addListener(serial(snapshot));
chrome.tabs.onActivated.addListener(serial(snapshot));
chrome.tabs.onAttached.addListener(serial(snapshot));
chrome.tabs.onCreated.addListener(serial(snapshot));

// Discarding (suspend.js, Memory Saver) can swap a tab's id; carry its home over.
chrome.tabs.onReplaced.addListener(serial(async (addedId, removedId) => {
  const [homes, slots] = [await get('homes'), await get('slots')];
  if (!(removedId in homes)) return;
  homes[addedId] = homes[removedId];
  slots[addedId] = slots[removedId];
  delete homes[removedId];
  delete slots[removedId];
  await set('homes', homes);
  await set('slots', slots);
}));

chrome.tabs.onRemoved.addListener(serial(async (tabId, { windowId, isWindowClosing }) => {
  const [homes, slots] = [await get('homes'), await get('slots')];
  const home = homes[tabId];
  const slot = slots[tabId];
  delete homes[tabId];
  delete slots[tabId];
  await set('homes', homes);
  await set('slots', slots);
  if (!home || isWindowClosing) return;
  // Recreate in its old slot, in the background, like Arc unloading a pinned tab.
  const t = await chrome.tabs.create({ windowId, url: home, pinned: true, active: false, index: slot ?? 0 });
  homes[t.id] = home;
  await set('homes', homes);
  await snapshot();
}));
