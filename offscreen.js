chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type !== 'copy') return;
  const t = document.getElementById('t');
  t.value = msg.text;
  t.select();
  sendResponse(document.execCommand('copy'));
});
