const COMMAND_MODES = {
  "open-chat": "chat",
  "open-caption": "caption",
  "open-programming": "programming",
  "open-testing": "testing"
};

async function openWorkspace(mode, tabId) {
  if (!tabId) return;
  try {
    // Injecting on demand makes the command resilient if the content script was not
    // present when the tab loaded. Chrome/Edge protected pages still block injection.
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"]
    });
    await chrome.tabs.sendMessage(tabId, {
      type: "RK_SMART_GPT_OPEN",
      mode
    });
  } catch (error) {
    console.warn("RK Smart GPT could not open on this page:", error);
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  const mode = COMMAND_MODES[command];
  if (!mode) return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  await openWorkspace(mode, tab?.id);
});

chrome.action.onClicked.addListener(async (tab) => {
  await openWorkspace("chat", tab?.id);
});
