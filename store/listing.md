# Chrome Web Store listing — copy into the developer dashboard

## Store listing tab
**Summary** (≤132 chars):
Arc-style habits for Chrome: ⌘⇧C copies the URL, pinned tabs keep their URL when closed, idle tabs are suspended.

**Category:** Productivity → Workflow & planning (or "Tools")

**Description:**
Moving from Arc to Chrome? Arc Helpers brings back the small habits you miss, with no account and no tracking.

• ⌘⇧C (Ctrl+Shift+C on Windows/Linux) copies the current tab's URL and shows a "Link copied" toast.
• Pinned tabs stay home: close a pinned tab and it comes back in the same spot, at the URL you pinned it with. Unpin a tab to really close it. Pinned URLs survive a browser restart.
• Idle tabs sleep: tabs you haven't used for 30 minutes are suspended to free memory, and tabs restored after a restart are suspended until you open them. Tabs playing audio, video calls, Google Docs, PDFs and pages with unsaved changes are never suspended.

Open source (MIT): https://github.com/IosebKoplatadze/arc-helpers
Not affiliated with The Browser Company.

**Graphics:** icon = icons/icon128.png · screenshot = store/screenshot-1280x800.png · small promo tile = store/promo-440x280.png

## Privacy tab
**Single purpose:** Adds Arc-style tab conveniences to Chrome: copying the current URL with a shortcut, resetting pinned tabs to their pinned URL when closed, and suspending idle tabs.

**Permission justifications:**
- tabs: read tab URLs and pinned state to remember each pinned tab's URL, restore it in place when closed, and find idle tabs to suspend.
- activeTab: access the current tab when the copy shortcut is pressed.
- scripting: show the "Link copied" toast on the current page after copying.
- offscreen: write the URL to the clipboard from the background service worker.
- clipboardWrite: copy the current tab URL to the clipboard.
- storage: save pinned tab URLs and idle timers locally.
- alarms: check once a minute for tabs that have been idle long enough to suspend.

**Remote code:** No, I am not using remote code.
**Data usage:** collects none of the listed data types. Tick the three certification boxes.
**Privacy policy URL:** https://github.com/IosebKoplatadze/arc-helpers/blob/main/PRIVACY.md
