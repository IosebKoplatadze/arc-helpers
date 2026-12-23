# Arc Helpers

A small Chrome extension that brings a few Arc browser habits to Chrome.

- **⌘⇧C / Ctrl+Shift+C** copies the current tab's URL and shows a "Link copied" toast.
- **Pinned tabs keep their pinned URL.** Closing a pinned tab brings it back in the same
  slot, at the URL it was pinned with, in the background. Unpin a tab to really close it.
  Pinned URLs survive a browser restart.
- **Idle tabs are suspended.** Tabs left inactive for 30 minutes are discarded to free memory,
  and tabs restored after a restart that you haven't opened yet are discarded right away.
  Tabs playing audio, video calls, Google Docs, PDFs and pages with unsaved changes are skipped.

## Install

1. Clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the cloned folder.
4. Check the copy shortcut at `chrome://extensions/shortcuts`.

## Notes

- Chrome asks you to press ⌘W twice to close a pinned tab; extensions can't change that.
- ⌘⇧C replaces DevTools' inspect-element shortcut; ⌘⌥C still opens it.

## License

MIT — see [LICENSE](LICENSE).
