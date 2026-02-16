(function () {
  "use strict";

  if (!window.location.hostname.includes("linkedin.com")) {
    alert("Warm Intro works on LinkedIn profile pages. Navigate to a profile and try again.");
    return;
  }

  var data = { name: "", title: "", company: "", summary: "", mutuals: [], scanStatus: "loading" };
  var originalUrl = window.location.href;
  var PENDING_KEY = "warmIntroPendingV1";
  var isSearchPage = window.location.pathname.indexOf("/search/") !== -1;

  function readPending() {
    try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null"); } catch (e) { return null; }
  }

  function savePending() {
    try {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({
        data: data,
        originalUrl: originalUrl,
        savedAt: Date.now()
      }));
    } catch (e) {}
  }

  function clearPending() {
    try { sessionStorage.removeItem(PENDING_KEY); } catch (e) {}
  }

  var pending = readPending();
  var usePendingState = isSearchPage && pending && pending.data;

  if (usePendingState) {
    data = pending.data;
    data.scanStatus = "loading";
    if (pending.originalUrl) originalUrl = pending.originalUrl;
  } else {
    var t = document.title || "";
    if (t.indexOf(" | LinkedIn") !== -1) { data.name = t.split(" | LinkedIn")[0].trim(); }

    function cleanText(value) {
      return (value || "").replace(/\s+/g, " ").trim();
    }

    function isTitleNoise(text) {
      if (!text) return true;
      if (/^you both\s/i.test(text)) return true;
      if (/followers|connections|mutual|premium|try |people also viewed|open to work|hiring|message|connect/i.test(text)) return true;
      if (/^see (all|more)\s/i.test(text)) return true;
      return false;
    }

    function getAbsoluteTop(el) {
      if (!el || !el.getBoundingClientRect) return 99999;
      var rect = el.getBoundingClientRect();
      return rect.top + window.scrollY;
    }

    function inHeaderZone(el) {
      return getAbsoluteTop(el) < 700;
    }

    function isLikelyLocation(text) {
      if (!text) return false;
      if (/ area$|, united states$|, usa$| county$| metropolitan/i.test(text)) return true;
      if (text.indexOf(",") !== -1 && text.length < 90 && !/( at | @ |student|candidate|founder|ceo|cto|coo|cfo|director|manager|engineer|architect|lead|specialist|consultant|analyst|partner|pharmacist|physician|professor|president|vp\b|intern|resident|owner|developer|researcher|nurse|attorney|scientist|sales|marketing|finance)/i.test(text)) {
        return true;
      }
      return false;
    }

    function looksLikeTitle(text) {
      if (!text || text.length < 3 || text.length > 220) return false;
      return (
        text.indexOf(" at ") !== -1 ||
        text.indexOf(" @ ") !== -1 ||
        /ceo|founder|director|manager|engineer|architect|lead|specialist|consultant|analyst|partner|pharmacist|physician|professor|president|vp\b|student|candidate|intern|resident|owner|developer|researcher|nurse|attorney|scientist|sales|marketing|finance/i.test(text)
      );
    }

    function scoreTitle(text) {
      if (!text || text.length < 3 || text.length > 220) return -999;
      var score = 0;
      if (text.indexOf(" at ") !== -1 || text.indexOf(" @ ") !== -1) score += 5;
      if (/ceo|founder|director|manager|engineer|architect|lead|specialist|consultant|analyst|partner|pharmacist|physician|professor|president|vp\b|student|candidate|intern|resident|owner|developer|researcher|nurse|attorney|scientist|sales|marketing|finance/i.test(text)) score += 4;
      if (text.length >= 12 && text.length <= 120) score += 2;
      if (text.indexOf("|") !== -1) score += 1;
      if (/open to work|looking for/i.test(text)) score -= 2;
      if (isLikelyLocation(text)) score -= 4;
      return score;
    }

    var titleCandidates = [];
    var seenTitles = {};

    function addTitleCandidates(selector, sourceBonus, maxNodes) {
      var nodes = document.querySelectorAll(selector);
      for (var i = 0; i < nodes.length && i < maxNodes; i++) {
        var text = cleanText(nodes[i].textContent);
        if (!text || text === data.name) continue;
        if (seenTitles[text]) continue;
        if (!inHeaderZone(nodes[i])) continue;
        if (isTitleNoise(text)) continue;
        var score = scoreTitle(text) + sourceBonus;
        if (score < 1 && !looksLikeTitle(text)) continue;
        seenTitles[text] = true;
        titleCandidates.push({
          text: text,
          score: score,
          top: getAbsoluteTop(nodes[i])
        });
      }
    }

    addTitleCandidates("main .text-body-medium.break-words", 5, 20);
    addTitleCandidates("main .text-body-medium", 3, 30);
    addTitleCandidates("main p", 0, 40);

    if (titleCandidates.length > 0) {
      titleCandidates.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.top - b.top;
      });
      data.title = titleCandidates[0].text;
    }

    if (!data.title) {
      var allP = document.querySelectorAll("p");
      for (var j = 0; j < allP.length && j < 40; j++) {
        var ptxt = cleanText(allP[j].textContent);
        if (!ptxt || ptxt === data.name) continue;
        if (!inHeaderZone(allP[j])) continue;
        if (isTitleNoise(ptxt)) continue;
        if (ptxt.length >= 3 && ptxt.length < 220) {
          data.title = ptxt;
          break;
        }
      }
    }
  }

  if (data.title.indexOf(" at ") !== -1) { data.company = data.title.split(" at ").pop().trim(); }
  else if (data.title.indexOf(" @ ") !== -1) { data.company = data.title.split(" @ ").pop().trim(); }

  var popup = window.open("about:blank", "WarmIntro", "width=460,height=700,scrollbars=yes,resizable=yes");
  var popupUrl = "https://warm-intro-assets.pages.dev/";
  var popupFeatures = "width=460,height=700,scrollbars=yes,resizable=yes";

  function openNamedPopup(url) {
    try {
      var w = window.open(url, "WarmIntro", popupFeatures);
      if (w) popup = w;
      return w;
    } catch (e) {
      return null;
    }
  }

  function setPopupStatus(message) {
    if (!popup || popup.closed) return;
    try {
      var pdoc = popup.document;
      if (!pdoc) return;
      if (!pdoc.body) {
        pdoc.open();
        pdoc.write("<!doctype html><html><head><meta charset=\"utf-8\"><title>Warm Intro</title></head><body></body></html>");
        pdoc.close();
      }
      var root = pdoc.getElementById("wi-loading-root");
      if (!root) {
        root = pdoc.createElement("div");
        root.id = "wi-loading-root";
        root.setAttribute("style", "margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111");
        var title = pdoc.createElement("div");
        title.setAttribute("style", "font-size:18px;font-weight:700;margin-bottom:8px");
        title.textContent = "Warm Intro";
        var desc = pdoc.createElement("div");
        desc.id = "wi-loading-msg";
        desc.setAttribute("style", "font-size:14px;color:#555;line-height:1.4");
        root.appendChild(title);
        root.appendChild(desc);
        pdoc.body.textContent = "";
        pdoc.body.appendChild(root);
      }
      var msg = pdoc.getElementById("wi-loading-msg");
      if (msg) msg.textContent = message;
    } catch (e) {}
  }

  setPopupStatus("Starting scan...");

  function syncPopup(forceNavigate) {
    var payload = JSON.stringify(data);
    var hash = encodeURIComponent(payload);
    var hashUrl = popupUrl + "#" + hash;
    setPopupStatus(forceNavigate ? "Opening composer..." : "Updating popup...");
    if (popup && !popup.closed) {
      try { popup.name = "warmIntroPayload:" + encodeURIComponent(payload); } catch (e) {}
      try { popup.postMessage({ type: "warmIntroUpdate", payload: payload }, "*"); } catch (e2) {}
      if (forceNavigate) {
        try { popup.location.href = hashUrl; } catch (e4) { openNamedPopup(hashUrl); }
      } else if (data.scanStatus === "done") {
        openNamedPopup(hashUrl);
      }
    } else {
      var newPopup = openNamedPopup(hashUrl);
      if (newPopup) {
        try { newPopup.name = "warmIntroPayload:" + encodeURIComponent(payload); } catch (e) {}
        try { newPopup.postMessage({ type: "warmIntroUpdate", payload: payload }, "*"); } catch (e3) {}
      }
    }
  }

  syncPopup(true);

  if (isSearchPage && usePendingState) {
    setPopupStatus("Scanning search results...");
  }

  var mutualsLink = null;
  if (!isSearchPage) {
    var allAnchors = document.querySelectorAll("a");
    for (var k = 0; k < allAnchors.length; k++) {
      var elText = allAnchors[k].textContent || "";
      if (/\d+\s+(?:other\s+)?mutual\s+connection/i.test(elText)) {
        mutualsLink = allAnchors[k];
        break;
      }
    }
  }

  if (!isSearchPage && !mutualsLink) {
    data.scanStatus = "done";
    setPopupStatus("No mutual link detected. Opening composer without mutuals...");
    syncPopup(false);
    return;
  }

  var toast = document.createElement("div");
  toast.setAttribute("style", "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0a66c2;color:#fff;padding:12px 24px;border-radius:8px;font-size:14px;font-family:sans-serif;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,0.3)");
  toast.textContent = "Scanning mutual connections...";

  function ensureToast() {
    if (!toast.parentNode && document.body) {
      document.body.appendChild(toast);
    }
  }

  ensureToast();

  if (!isSearchPage && mutualsLink) {
    savePending();
    setPopupStatus("Opening mutual connections...");
    mutualsLink.click();
  }

  var waitStart = Date.now();
  var lastCount = 0;
  var stableChecks = 0;
  var scanMaxMs = 30000;
  var scrollChecks = 0;
  var noGrowthChecks = 0;
  var maxScrollChecks = 40;
  var pollInterval = setInterval(function () {
    ensureToast();
    var scraped = scrapeSearchResults();
    var prevCount = lastCount;
    if (scraped.length > 0 && scraped.length === prevCount) {
      stableChecks++;
    } else {
      stableChecks = 0;
    }
    if (scraped.length > prevCount) {
      noGrowthChecks = 0;
    }
    lastCount = scraped.length;

    toast.textContent = "Scanning mutual connections... " + scraped.length + " found";
    setPopupStatus("Scanning mutual connections... " + scraped.length + " found");

    attemptLoadMoreResults(scraped.length, prevCount);

    var timedOut = Date.now() - waitStart > scanMaxMs;
    var stabilized = scraped.length > 0 && stableChecks >= 6 && noGrowthChecks >= 4;
    var exhaustedScrollChecks = scrollChecks >= maxScrollChecks && stableChecks >= 4;

    if (stabilized || exhaustedScrollChecks || timedOut) {
      clearInterval(pollInterval);
      data.mutuals = scraped;
      toast.textContent = "Found " + scraped.length + " mutuals. Fetching emails...";
      setPopupStatus("Found " + scraped.length + " mutuals. Collecting emails...");
      fetchEmails(0, 0);
    }
  }, 500);

  function attemptLoadMoreResults(currentCount, previousCount) {
    scrollChecks++;

    var clickedMore = false;
    var moreBtns = document.querySelectorAll("button, a");
    for (var i = 0; i < moreBtns.length && i < 300; i++) {
      var bt = (moreBtns[i].textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (!bt) continue;
      if (bt.indexOf("show more") !== -1 || bt.indexOf("see more") !== -1 || bt.indexOf("more results") !== -1) {
        try { moreBtns[i].click(); clickedMore = true; break; } catch (e) {}
      }
    }

    var scroller = document.scrollingElement || document.documentElement || document.body;
    var before = scroller ? scroller.scrollTop : 0;
    var maxTop = scroller ? scroller.scrollHeight : document.body.scrollHeight;
    try { window.scrollTo(0, maxTop); } catch (e2) {}
    var after = scroller ? scroller.scrollTop : before;

    if (!clickedMore && currentCount === previousCount && after === before) {
      noGrowthChecks++;
    }
  }

  function scrapeSearchResults() {
    var results = [];
    var seen = {};
    var links = document.querySelectorAll("a[href*=\"/in/\"]");
    for (var s = 0; s < links.length && results.length < 500; s++) {
      var raw = links[s].textContent.trim();
      if (raw.length < 3 || raw.length > 60) continue;
      if (!/^[A-Z]/.test(raw)) continue;
      if (raw.indexOf(" ") === -1) continue;
      if (raw === data.name) continue;
      if (/mutual|connection|follow|message|search|network|premium|business/i.test(raw)) continue;
      var hrefMatch = links[s].href.match(/\/in\/([^\/\?]+)/);
      if (!hrefMatch) continue;
      var name = raw.indexOf(",") !== -1 ? raw.split(",")[0].trim() : raw;
      if (name.length < 3) continue;
      var key = hrefMatch[1] || name;
      if (seen[key]) continue;
      seen[key] = true;
      results.push({ name: name, publicId: hrefMatch[1], email: "" });
    }
    return results;
  }

  function normalizeEmail(raw) {
    if (!raw) return "";
    var email = raw.replace(/^mailto:/i, "").split("?")[0].trim();
    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) return "";
    return email;
  }

  function extractEmailFromPage() {
    var mailtos = document.querySelectorAll("a[href^=\"mailto:\"]");
    for (var i = 0; i < mailtos.length; i++) {
      var e = normalizeEmail(mailtos[i].getAttribute("href") || "");
      if (e) return e;
    }

    var containers = document.querySelectorAll(".pv-contact-info, .artdeco-modal, .artdeco-modal__content, [aria-label*=\"Contact Info\"], [aria-label*=\"Contact info\"]");
    var emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig;
    for (var c = 0; c < containers.length; c++) {
      var txt = containers[c].textContent || "";
      var matches = txt.match(emailRegex);
      if (matches && matches.length > 0) {
        var parsed = normalizeEmail(matches[0]);
        if (parsed) return parsed;
      }
    }
    return "";
  }

  function closeContactPanel() {
    var closeBtn = document.querySelector("button[aria-label=\"Dismiss\"]");
    if (!closeBtn) closeBtn = document.querySelector("button[aria-label=\"Close\"]");
    if (!closeBtn) closeBtn = document.querySelector("button[aria-label*=\"Dismiss\"]");
    if (!closeBtn) closeBtn = document.querySelector("button[aria-label*=\"Close\"]");
    if (closeBtn) closeBtn.click();
  }

  function findContactButton() {
    var direct = document.querySelector("a[data-control-name*=\"contact_see_more\"], button[aria-label*=\"Contact info\"], button[aria-label*=\"Contact Info\"], a[aria-label*=\"Contact info\"], a[aria-label*=\"Contact Info\"]");
    if (direct) return direct;

    var els = document.querySelectorAll("a, button, span, div");
    for (var n = 0; n < els.length && n < 800; n++) {
      var et = (els[n].textContent || "").replace(/\s+/g, " ").trim();
      if (/^contact info$/i.test(et)) {
        return els[n];
      }
    }
    return null;
  }

  function findProfileLink(publicId) {
    var links = document.querySelectorAll("a[href*=\"/in/" + publicId + "\"]");
    for (var f = 0; f < links.length; f++) {
      var lt = links[f].textContent.trim();
      if (lt.length >= 3 && lt.length <= 60 && /^[A-Z]/.test(lt)) {
        return links[f];
      }
    }
    return links.length > 0 ? links[0] : null;
  }

  function fetchEmails(idx, findRetry) {
    if (typeof findRetry !== "number") findRetry = 0;
    ensureToast();

    if (idx >= data.mutuals.length) {
      data.scanStatus = "done";
      setPopupStatus("Done. Syncing popup...");
      syncPopup(false);
      clearPending();
      toast.textContent = "Done. Returning to original profile...";
      setTimeout(function () {
        window.location.href = originalUrl;
      }, 400);
      return;
    }

    var emailCount = 0;
    for (var c = 0; c < idx; c++) { if (data.mutuals[c].email) emailCount++; }
    toast.textContent = "Fetching emails... " + (idx + 1) + "/" + data.mutuals.length + " (" + emailCount + " found)";
    setPopupStatus("Fetching emails... " + (idx + 1) + "/" + data.mutuals.length + " (" + emailCount + " found)");

    var targetId = data.mutuals[idx].publicId;
    var profileLink = findProfileLink(targetId);

    if (!profileLink) {
      if (findRetry < 4) {
        window.scrollBy(0, 500);
        setTimeout(function () { fetchEmails(idx, findRetry + 1); }, 500);
      } else {
        fetchEmails(idx + 1, 0);
      }
      return;
    }

    profileLink.click();

    var navStart = Date.now();
    var navPoll = setInterval(function () {
      ensureToast();
      var contactBtn = findContactButton();

      if (contactBtn && window.location.pathname.indexOf(targetId) !== -1) {
        clearInterval(navPoll);
        contactBtn.click();

        var emailStart = Date.now();
        var emailPoll = setInterval(function () {
          ensureToast();
          var emailFound = extractEmailFromPage();
          if (emailFound) {
            clearInterval(emailPoll);
            data.mutuals[idx].email = emailFound;
            closeContactPanel();
            setTimeout(function () {
              window.history.back();
              waitForSearchResults(function () { fetchEmails(idx + 1, 0); });
            }, 300);
          } else if (Date.now() - emailStart > 7000) {
            clearInterval(emailPoll);
            closeContactPanel();
            window.history.back();
            waitForSearchResults(function () { fetchEmails(idx + 1, 0); });
          }
        }, 300);
      } else if (Date.now() - navStart > 7000) {
        clearInterval(navPoll);
        window.history.back();
        waitForSearchResults(function () { fetchEmails(idx + 1, 0); });
      }
    }, 500);
  }

  function waitForSearchResults(callback) {
    var srStart = Date.now();
    var srPoll = setInterval(function () {
      ensureToast();
      var links = document.querySelectorAll("a[href*=\"/in/\"]");
      if (links.length >= 3 && window.location.pathname.indexOf("/search/") !== -1) {
        clearInterval(srPoll);
        setTimeout(callback, 300);
      } else if (Date.now() - srStart > 8000) {
        clearInterval(srPoll);
        callback();
      }
    }, 500);
  }
})();
