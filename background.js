chrome.runtime.onMessage.addListener((message) => {
  if (message && message.type === "SET_BADGE" && message.tabId) {
    chrome.action.setBadgeText({ tabId: message.tabId, text: String(message.score) });
    chrome.action.setBadgeBackgroundColor({ tabId: message.tabId, color: message.color || "#665cf6" });
  }
});
