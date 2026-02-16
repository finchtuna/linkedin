(function(){
  console.log("=== Test: Click Contact Info on THIS profile ===");
  console.log("Current URL:", window.location.pathname);
  console.log("Page title:", document.title);
  var found = null;
  var all = document.querySelectorAll("a, button, span");
  for (var i = 0; i < all.length; i++) {
    var t = all[i].textContent.trim();
    if (t === "Contact info" || t === "Contact Info") {
      found = all[i];
      break;
    }
  }
  if (!found) {
    console.log("NO Contact Info button found on this profile");
    return;
  }
  console.log("Found Contact Info, clicking...");
  found.click();
  var start = Date.now();
  var poll = setInterval(function(){
    var elapsed = Math.round((Date.now()-start)/1000);
    var mailto = document.querySelector('a[href^="mailto:"]');
    if (mailto) {
      console.log("SUCCESS! Email found at " + elapsed + "s:", mailto.href.replace("mailto:", ""));
      clearInterval(poll);
      var closeBtn = document.querySelector('button[aria-label="Dismiss"]');
      if (!closeBtn) closeBtn = document.querySelector('button[aria-label="Close"]');
      if (closeBtn) { closeBtn.click(); console.log("Overlay closed"); }
    } else if (Date.now()-start > 8000) {
      console.log("TIMEOUT - no mailto found");
      var dialog = document.querySelector('[role="dialog"]');
      console.log("Dialog visible:", !!dialog);
      clearInterval(poll);
    }
  }, 500);
})()
