// Warm Intro Generator - Bookmarklet Script
// This file is loaded by the bookmarklet and injected into the LinkedIn page

(function () {
  "use strict";

  // ============================================
  // CONFIG - Update this after deploying worker
  // ============================================
  const API_URL = "https://warm-intro.jeremyhuynh42.workers.dev";

  const STORAGE_KEY = "warmIntroProfile";

  // Prevent double-loading
  if (document.getElementById("warm-intro-panel")) {
    document.getElementById("warm-intro-panel").remove();
    return;
  }

  // ============================================
  // LinkedIn Profile Scraper
  // ============================================
  function scrapeLinkedInProfile() {
    // TODO(scraper): LinkedIn class selectors are volatile.
    // Add heading/section text-based fallbacks and keep selector tests in a small fixture.
    const data = {
      name: "",
      title: "",
      company: "",
      summary: "",
    };

    // Name - typically in the main h1
    const nameEl =
      document.querySelector("h1.text-heading-xlarge") ||
      document.querySelector("h1.inline.t-24") ||
      document.querySelector("h1");
    if (nameEl) data.name = nameEl.textContent.trim();

    // Headline/title
    const headlineEl =
      document.querySelector("div.text-body-medium.break-words") ||
      document.querySelector("p.text-body-medium") ||
      document.querySelector(".pv-top-card--list .text-body-medium");
    if (headlineEl) data.title = headlineEl.textContent.trim();

    // Try to extract company from headline or experience
    if (data.title.includes(" at ")) {
      data.company = data.title.split(" at ").pop().trim();
    } else if (data.title.includes(" @ ")) {
      data.company = data.title.split(" @ ").pop().trim();
    } else {
      // Try experience section
      const expEl = document.querySelector(
        '#experience ~ .pvs-list__outer-container .t-bold span[aria-hidden="true"]'
      );
      if (expEl) data.company = expEl.textContent.trim();
    }

    // About/summary section
    const aboutEl = document.querySelector(
      '#about ~ .display-flex .pv-shared-text-with-see-more span[aria-hidden="true"]'
    );
    if (aboutEl) data.summary = aboutEl.textContent.trim().slice(0, 300);

    return data;
  }

  // ============================================
  // User Profile (stored in localStorage)
  // ============================================
  function getUserProfile() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  }

  function saveUserProfile(profile) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  }

  // ============================================
  // UI - Injected Panel
  // ============================================
  function safeSetHTML(el, html) {
    var range = document.createRange();
    range.selectNode(document.body);
    var frag = range.createContextualFragment(html);
    el.appendChild(frag);
  }

  function injectStyles() {
    if (document.getElementById("wi-styles")) return;
    var style = document.createElement("style");
    style.id = "wi-styles";
    style.textContent = [
      "#warm-intro-panel{position:fixed;top:0;right:0;width:420px;height:100vh;background:#fff;border-left:2px solid #e0e0e0;box-shadow:-4px 0 24px rgba(0,0,0,.12);z-index:99999;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;overflow-y:auto;padding:24px;box-sizing:border-box}",
      "#warm-intro-panel *{box-sizing:border-box}",
      ".wi-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;padding-bottom:12px;border-bottom:2px solid #f0f0f0}",
      ".wi-title{font-size:18px;font-weight:700;color:#111}",
      ".wi-close{background:none;border:none;font-size:24px;cursor:pointer;color:#666;padding:4px 8px;border-radius:4px}",
      ".wi-close:hover{background:#f0f0f0}",
      ".wi-label{font-size:12px;font-weight:600;color:#555;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px}",
      ".wi-input,.wi-textarea{width:100%;padding:10px 12px;border:1.5px solid #ddd;border-radius:8px;font-size:14px;margin-bottom:14px;font-family:inherit;transition:border-color .2s}",
      ".wi-input:focus,.wi-textarea:focus{outline:none;border-color:#0a66c2}",
      ".wi-textarea{resize:vertical;min-height:60px}",
      ".wi-btn{padding:10px 20px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;transition:all .2s;width:100%}",
      ".wi-btn-primary{background:#0a66c2;color:#fff}",
      ".wi-btn-primary:hover{background:#004182}",
      ".wi-btn-primary:disabled{background:#ccc;cursor:not-allowed}",
      ".wi-btn-gmail{background:#1a73e8;color:#fff;margin-top:8px;text-decoration:none;display:inline-block;text-align:center}",
      ".wi-btn-gmail:hover{background:#1557b0}",
      ".wi-btn-copy{background:#f0f0f0;color:#333;margin-top:6px;font-size:13px;padding:8px 16px}",
      ".wi-btn-copy:hover{background:#e0e0e0}",
      ".wi-email-block{background:#f8f9fa;border:1px solid #e8e8e8;border-radius:8px;padding:16px;margin-bottom:16px}",
      ".wi-email-label{font-size:11px;font-weight:700;color:#0a66c2;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}",
      ".wi-email-subject{font-size:14px;font-weight:600;color:#111;margin-bottom:6px}",
      ".wi-email-body{font-size:13px;color:#333;line-height:1.5;white-space:pre-wrap}",
      ".wi-status{text-align:center;padding:20px;color:#666;font-size:14px}",
      ".wi-spinner{display:inline-block;width:20px;height:20px;border:2px solid #ddd;border-top:2px solid #0a66c2;border-radius:50%;animation:wi-spin .8s linear infinite;margin-right:8px;vertical-align:middle}",
      "@keyframes wi-spin{to{transform:rotate(360deg)}}",
      ".wi-section{margin-bottom:16px}",
      ".wi-scraped{background:#f0f7ff;border-radius:8px;padding:12px;margin-bottom:16px}",
      ".wi-scraped-name{font-weight:700;font-size:16px;color:#111}",
      ".wi-scraped-detail{font-size:13px;color:#555;margin-top:2px}",
      ".wi-settings-link{font-size:12px;color:#0a66c2;cursor:pointer;text-decoration:underline;margin-top:8px;display:inline-block}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function createPanel() {
    injectStyles();

    var panel = document.createElement("div");
    panel.id = "warm-intro-panel";

    var header = document.createElement("div");
    header.className = "wi-header";

    var title = document.createElement("span");
    title.className = "wi-title";
    title.textContent = "\u{1F91D} Warm Intro";
    header.appendChild(title);

    var closeBtn = document.createElement("button");
    closeBtn.className = "wi-close";
    closeBtn.textContent = "\u00D7";
    closeBtn.onclick = function() { panel.remove(); };
    header.appendChild(closeBtn);

    panel.appendChild(header);

    var content = document.createElement("div");
    content.id = "wi-content";
    panel.appendChild(content);

    document.body.appendChild(panel);

    return panel;
  }

  // ============================================
  // Setup Screen (first time only)
  // ============================================
  function showSetup(target, onComplete) {
    const content = document.getElementById("wi-content");
    const existing = getUserProfile();

    content.textContent = "";
    var section = document.createElement("div");
    section.className = "wi-section";

    var intro = document.createElement("p");
    intro.style.cssText = "font-size:14px;color:#333;margin-bottom:16px";
    intro.textContent = "First time setup \u2014 takes 30 seconds. Saved locally in your browser.";
    section.appendChild(intro);

    function addField(labelText, type, id, placeholder, value) {
      var lbl = document.createElement("div");
      lbl.className = "wi-label";
      lbl.textContent = labelText;
      section.appendChild(lbl);
      var el = document.createElement(type === "textarea" ? "textarea" : "input");
      el.className = type === "textarea" ? "wi-textarea" : "wi-input";
      el.id = id;
      el.placeholder = placeholder;
      if (type === "textarea") { el.rows = 2; el.textContent = value || ""; }
      else { el.value = value || ""; }
      section.appendChild(el);
    }

    addField("Your Name", "input", "wi-user-name", "Jane Smith", existing?.name);
    addField("Your Bio (1-2 sentences)", "textarea", "wi-user-bio", "Consulting pharmacist building AI tools for healthcare admin", existing?.bio);
    addField("Default Goal for Intros", "textarea", "wi-user-goal", "Exploring partnerships in healthcare AI / Looking for pilot customers for my PA automation tool", existing?.goal);

    var saveBtn = document.createElement("button");
    saveBtn.className = "wi-btn wi-btn-primary";
    saveBtn.id = "wi-save-profile";
    saveBtn.textContent = "Save & Continue";
    section.appendChild(saveBtn);

    content.appendChild(section);

    document.getElementById("wi-save-profile").onclick = () => {
      const name = document.getElementById("wi-user-name").value.trim();
      const bio = document.getElementById("wi-user-bio").value.trim();
      const goal = document.getElementById("wi-user-goal").value.trim();

      if (!name || !bio) {
        alert("Please fill in at least your name and bio.");
        return;
      }

      saveUserProfile({ name, bio, goal });
      onComplete({ name, bio, goal });
    };
  }

  // ============================================
  // Main Generation Screen
  // ============================================
  function showMainScreen(target, user) {
    const content = document.getElementById("wi-content");

    content.textContent = "";

    var scraped = document.createElement("div");
    scraped.className = "wi-scraped";
    var sName = document.createElement("div");
    sName.className = "wi-scraped-name";
    sName.textContent = target.name || "Unknown";
    scraped.appendChild(sName);
    var sTitle = document.createElement("div");
    sTitle.className = "wi-scraped-detail";
    sTitle.textContent = target.title || "";
    scraped.appendChild(sTitle);
    if (target.company) {
      var sCo = document.createElement("div");
      sCo.className = "wi-scraped-detail";
      sCo.textContent = "\u{1F3E2} " + target.company;
      scraped.appendChild(sCo);
    }
    content.appendChild(scraped);

    var section = document.createElement("div");
    section.className = "wi-section";

    function addLabel(text) {
      var l = document.createElement("div"); l.className = "wi-label"; l.textContent = text; section.appendChild(l);
    }

    addLabel("Connector's Name (mutual connection)");
    var connInput = document.createElement("input");
    connInput.className = "wi-input"; connInput.id = "wi-connector"; connInput.placeholder = "Alex Johnson";
    section.appendChild(connInput);

    addLabel("Connector's Email");
    var emailInput = document.createElement("input");
    emailInput.className = "wi-input"; emailInput.id = "wi-connector-email"; emailInput.placeholder = "alex@example.com"; emailInput.type = "email";
    section.appendChild(emailInput);

    addLabel("Goal for This Intro (optional override)");
    var goalTA = document.createElement("textarea");
    goalTA.className = "wi-textarea"; goalTA.id = "wi-goal-override"; goalTA.rows = 2;
    goalTA.placeholder = user.goal || "Why do you want this intro?";
    goalTA.textContent = user.goal || "";
    section.appendChild(goalTA);

    var genBtn = document.createElement("button");
    genBtn.className = "wi-btn wi-btn-primary"; genBtn.id = "wi-generate"; genBtn.textContent = "\u26A1 Generate Intro Emails";
    section.appendChild(genBtn);

    var editLink = document.createElement("span");
    editLink.className = "wi-settings-link"; editLink.id = "wi-edit-profile"; editLink.textContent = "Edit your profile";
    section.appendChild(editLink);

    content.appendChild(section);

    var resultsDiv = document.createElement("div");
    resultsDiv.id = "wi-results";
    content.appendChild(resultsDiv);

    document.getElementById("wi-edit-profile").onclick = () => {
      showSetup(target, (updatedUser) => showMainScreen(target, updatedUser));
    };

    document.getElementById("wi-generate").onclick = () => generateEmails(target, user);
  }

  // ============================================
  // Generate Emails via API
  // ============================================
  async function generateEmails(target, user) {
    const connector = document.getElementById("wi-connector").value.trim();
    const connectorEmail = document.getElementById("wi-connector-email").value.trim();
    const goalOverride = document.getElementById("wi-goal-override").value.trim();

    if (!connector) {
      alert("Please enter the connector's name.");
      return;
    }

    const resultsDiv = document.getElementById("wi-results");
    const genBtn = document.getElementById("wi-generate");

    genBtn.disabled = true;
    genBtn.textContent = "Generating...";
    resultsDiv.textContent = "";
    var statusDiv = document.createElement("div");
    statusDiv.className = "wi-status";
    var spinner = document.createElement("span");
    spinner.className = "wi-spinner";
    statusDiv.appendChild(spinner);
    statusDiv.appendChild(document.createTextNode(" Writing your intro emails..."));
    resultsDiv.appendChild(statusDiv);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetName: target.name,
          targetTitle: target.title,
          targetCompany: target.company,
          targetSummary: target.summary,
          connectorName: connector,
          userName: user.name,
          userBio: user.bio,
          userGoal: goalOverride || user.goal,
        }),
      });

      const data = await response.json();

      if (data.error) throw new Error(data.error);

      showResults(data, connector, connectorEmail);
    } catch (err) {
      resultsDiv.textContent = "";
      var errDiv = document.createElement("div");
      errDiv.className = "wi-status";
      errDiv.style.color = "#d32f2f";
      errDiv.textContent = "\u274C Error: " + err.message;
      var errSmall = document.createElement("small");
      errSmall.textContent = "Check that your API proxy is deployed and the URL is correct.";
      errDiv.appendChild(document.createElement("br"));
      errDiv.appendChild(errSmall);
      resultsDiv.appendChild(errDiv);
    } finally {
      genBtn.disabled = false;
      genBtn.textContent = "⚡ Generate Intro Emails";
    }
  }

  // ============================================
  // Show Results with Gmail Links
  // ============================================
  function showResults(emails, connector, connectorEmail) {
    const resultsDiv = document.getElementById("wi-results");

    // TODO(reliability): If composed URL is too long for browser/Gmail, hide link and instruct copy-paste flow.
    const gmailConnectorUrl = buildGmailUrl(
      connectorEmail,
      emails.connectorSubject,
      emails.connectorBody
    );

    resultsDiv.textContent = "";

    function buildEmailBlock(label, subject, body, gmailUrl, copyText) {
      var block = document.createElement("div");
      block.className = "wi-email-block";

      var lbl = document.createElement("div");
      lbl.className = "wi-email-label";
      lbl.textContent = label;
      block.appendChild(lbl);

      var subj = document.createElement("div");
      subj.className = "wi-email-subject";
      subj.textContent = "Subject: " + subject;
      block.appendChild(subj);

      var bd = document.createElement("div");
      bd.className = "wi-email-body";
      bd.textContent = body;
      block.appendChild(bd);

      if (gmailUrl) {
        var gLink = document.createElement("a");
        gLink.className = "wi-btn wi-btn-gmail";
        gLink.href = gmailUrl;
        gLink.target = "_blank";
        gLink.textContent = "Open in Gmail";
        block.appendChild(gLink);
      }

      var copyBtn = document.createElement("button");
      copyBtn.className = "wi-btn wi-btn-copy";
      copyBtn.textContent = "Copy body";
      copyBtn.onclick = function() {
        navigator.clipboard.writeText(copyText).then(function() { copyBtn.textContent = "\u2713 Copied!"; });
      };
      block.appendChild(copyBtn);

      return block;
    }

    resultsDiv.appendChild(
      buildEmailBlock(
        "\u{1F4E7} Email to " + connector,
        emails.connectorSubject,
        emails.connectorBody,
        connectorEmail ? gmailConnectorUrl : null,
        emails.connectorBody
      )
    );

    if (!connectorEmail) {
      var hint = document.createElement("div");
      hint.style.cssText = "font-size:12px;color:#888;margin-top:8px";
      hint.textContent = "Add connector's email above for a Gmail link";
      resultsDiv.appendChild(hint);
    }

    resultsDiv.appendChild(
      buildEmailBlock(
        "\u{1F504} Forwardable Intro",
        emails.forwardableSubject,
        emails.forwardableBody,
        null,
        emails.forwardableBody
      )
    );
  }

  // ============================================
  // Helpers
  // ============================================
  function buildGmailUrl(to, subject, body) {
    const params = new URLSearchParams({
      to: to || "",
      su: subject,
      body: body,
    });
    return `https://mail.google.com/mail/?view=cm&${params.toString()}`;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function escapeAttr(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/'/g, "&#39;")
      .replace(/"/g, "&quot;");
  }

  // ============================================
  // Main Entry Point
  // ============================================
  function init() {
    // TODO(reliability): Require LinkedIn profile URL pattern (/in/ or /pub/) before running scraper.
    // Check if on LinkedIn
    if (!window.location.hostname.includes("linkedin.com")) {
      alert("⚠️ Warm Intro works on LinkedIn profile pages. Navigate to a profile and try again.");
      return;
    }

    const panel = createPanel();
    const target = scrapeLinkedInProfile();
    const user = getUserProfile();

    if (!user) {
      showSetup(target, (newUser) => showMainScreen(target, newUser));
    } else {
      showMainScreen(target, user);
    }
  }

  init();
})();
