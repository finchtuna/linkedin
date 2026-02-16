chrome.action.onClicked.addListener(async function(tab) {
  if (!tab || !tab.id) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["warm-intro.js"],
      world: "MAIN"
    });
  } catch (err) {
    console.error("Warm Intro injection failed:", err);
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: function() {
          alert("Warm Intro could not start on this tab. Open a LinkedIn profile and try again.");
        }
      });
    } catch (innerErr) {
      console.error("Warm Intro fallback alert failed:", innerErr);
    }
  }
});
