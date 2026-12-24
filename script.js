(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  var themeToggle = document.getElementById("themeToggle");
  function showTheme(theme) {
    if (!themeToggle) { return; }
    var dark = theme === "dark";
    themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
    themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  }
  /* Follow the system light/dark setting live until the visitor picks one. */
  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  function onSystemTheme(event) {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    if (saved) { return; }
    var theme = event.matches ? "dark" : "light";
    root.setAttribute("data-theme", theme);
    showTheme(theme);
  }
  if (systemDark.addEventListener) { systemDark.addEventListener("change", onSystemTheme); }
  else if (systemDark.addListener) { systemDark.addListener(onSystemTheme); }
  if (themeToggle) {
    showTheme(root.getAttribute("data-theme") || "light");
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      function apply() {
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch (e) {}
        showTheme(next);
      }
      /* Where supported, the new theme spreads out in a circle from the button. */
      if (!document.startViewTransition || reduceMotion) { apply(); return; }
      var rect = themeToggle.getBoundingClientRect();
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;
      var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.classList.add("theme-vt");
      var transition = document.startViewTransition(apply);
      transition.ready.then(function () {
        root.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
          { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
      transition.finished.then(function () { root.classList.remove("theme-vt"); }, function () { root.classList.remove("theme-vt"); });
    });
  }

  /* ---------- Easter egg: the Case File skin ----------
     Triple-tap the portrait, or type "casefile" anywhere. */
  function openCaseFile(origin) {
    if (window.LBEggs) { window.LBEggs.found("casefile", false); }
    if (window.LBSkin) { window.LBSkin.go("casefile", { origin: origin }); }
    else { try { localStorage.setItem("lb-skin", "casefile"); } catch (e) {} window.location.href = "casefile.html"; }
  }
  var photoCard = document.getElementById("photoCard");
  if (photoCard) {
    var tapCount = 0;
    var tapTimer = null;
    photoCard.addEventListener("click", function () {
      tapCount += 1;
      window.clearTimeout(tapTimer);
      if (tapCount >= 3) { tapCount = 0; openCaseFile(photoCard.querySelector(".photo-frame")); return; }
      tapTimer = window.setTimeout(function () { tapCount = 0; }, 1200);
    });
  }
  var typedEgg = "";
  document.addEventListener("keydown", function (event) {
    if (event.metaKey || event.ctrlKey || event.altKey) { return; }
    var tag = (event.target && event.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") { return; }
    if (typeof event.key !== "string" || event.key.length !== 1) { return; }
    typedEgg = (typedEgg + event.key.toLowerCase()).slice(-8);
    if (typedEgg === "casefile") { typedEgg = ""; openCaseFile(); }
  });

  /* ---------- Copy to clipboard, with a short confirmation ---------- */
  var copyToast = document.getElementById("copyToast");
  var toastTimer = null;
  function announce(message) {
    if (!copyToast) { return; }
    copyToast.textContent = message;
    copyToast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      copyToast.classList.remove("show");
      window.setTimeout(function () { if (!copyToast.classList.contains("show")) { copyToast.textContent = ""; } }, 350);
    }, 2200);
  }
  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.className = "sr-only";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    area.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  document.querySelectorAll(".copy-email").forEach(function (button) {
    button.addEventListener("click", function () {
      var text = button.getAttribute("data-copy");
      copyText(text).then(function () {
        button.classList.add("copied");
        window.setTimeout(function () { button.classList.remove("copied"); }, 2200);
        announce(button.getAttribute("data-copied") || "Copied");
      }, function () { announce("Couldn't copy. The address is " + text); });
    });
  });

  /* A copy-link button beside each section heading, for sharing a section. */
  document.querySelectorAll("section[id] .section-title").forEach(function (title) {
    var section = title.closest("section[id]");
    var label = title.textContent.trim();
    var button = document.createElement("button");
    button.type = "button";
    button.className = "section-link";
    button.setAttribute("aria-label", "Copy link to " + label);
    button.title = "Copy link to this section";
    button.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-link"/></svg>';
    button.addEventListener("click", function () {
      var url = location.origin + location.pathname + "#" + section.id;
      copyText(url).then(function () {
        try { history.replaceState(null, "", "#" + section.id); } catch (e) {}
        announce("Link to " + label + " copied");
      }, function () { announce("Couldn't copy the link"); });
    });
    title.appendChild(button);
  });

  /* ---------- On phones, show the highlighted certifications first ----------
     Certs marked highlight in _data/resume.yml show; the rest wait behind
     "Show all". The CSS applies this on narrow screens only, so on wider
     screens, in print and without JavaScript every cert shows. */
  var certList = document.getElementById("certList");
  if (certList) {
    var certTotal = certList.querySelectorAll(".cert").length;
    var certLeads = certList.querySelectorAll(".cert[data-highlight]").length;
    if (certLeads > 0 && certLeads < certTotal) {
      var certBtn = document.createElement("button");
      var showCerts = function (all) {
        certList.classList.toggle("is-collapsed", !all);
        certBtn.setAttribute("aria-expanded", all ? "true" : "false");
        certBtn.textContent = all ? "Show fewer" : "Show all " + certTotal + " certifications";
      };
      certBtn.type = "button";
      certBtn.className = "cert-more";
      certBtn.setAttribute("aria-controls", certList.id);
      certBtn.addEventListener("click", function () {
        var before = certBtn.getBoundingClientRect().top;
        var all = certList.classList.contains("is-collapsed");
        showCerts(all);
        /* When folding back up, keep the button where it was on screen. */
        if (!all) { window.scrollBy(0, certBtn.getBoundingClientRect().top - before); }
      });
      showCerts(false);
      certList.parentNode.insertBefore(certBtn, certList.nextSibling);
    }
  }

  /* ---------- On phones, hide the nav while scrolling down ----------
     It comes back as soon as the visitor scrolls up, nears the top, opens
     the menu, or tabs into it. */
  var topNav = document.getElementById("topNav");
  var narrow = window.matchMedia("(max-width: 860px)");
  var lastNavY = window.scrollY || 0;
  function updateNav() {
    if (!topNav) { return; }
    var y = window.scrollY || 0;
    if (!narrow.matches || y < 120 || topNav.classList.contains("menu-open") || topNav.contains(document.activeElement)) {
      topNav.classList.remove("nav-hidden");
      lastNavY = y;
      return;
    }
    if (y > lastNavY + 10) { topNav.classList.add("nav-hidden"); lastNavY = y; }
    else if (y < lastNavY - 10) { topNav.classList.remove("nav-hidden"); lastNavY = y; }
  }
  if (topNav) {
    window.addEventListener("scroll", updateNav, { passive: true });
    topNav.addEventListener("focusin", function () { topNav.classList.remove("nav-hidden"); });
  }

  /* ---------- How long each role lasted, e.g. "2 yrs 1 mo" ---------- */
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  var nowDate = new Date();
  var thisMonth = nowDate.getFullYear() * 12 + nowDate.getMonth();
  function monthIndex(text) {
    if (/present/i.test(text)) { return thisMonth; }
    var match = /([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})/.exec(text);
    if (!match || !(match[1].toLowerCase() in MONTHS)) { return null; }
    return parseInt(match[2], 10) * 12 + MONTHS[match[1].toLowerCase()];
  }
  function formatMonths(total) {
    var years = Math.floor(total / 12);
    var months = total % 12;
    var parts = [];
    if (years) { parts.push(years + (years === 1 ? " yr" : " yrs")); }
    if (months) { parts.push(months + (months === 1 ? " mo" : " mos")); }
    return parts.join(" ");
  }
  document.querySelectorAll(".role-dates").forEach(function (el) {
    var ends = (el.getAttribute("data-dates") || "").split(/\s+-\s+/);
    if (ends.length !== 2) { return; }
    var start = monthIndex(ends[0]);
    var end = monthIndex(ends[1]);
    if (start === null || end === null || end < start) { return; }
    var label = formatMonths(end - start + 1);
    if (label) { el.textContent += (el.textContent.trim() ? ", " : "") + label; }
  });

  /* ---------- "Now" dates also say how long ago ---------- */
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  document.querySelectorAll(".now-date time[datetime]").forEach(function (time) {
    var parts = time.getAttribute("datetime").split("-");
    if (parts.length !== 3) { return; }
    var then = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    var days = Math.round((today - then) / 86400000);
    if (isNaN(days) || days < 0) { return; }
    var label;
    if (days === 0) { label = "today"; }
    else if (days === 1) { label = "yesterday"; }
    else if (days < 14) { label = days + " days ago"; }
    else if (days < 60) { label = Math.round(days / 7) + " weeks ago"; }
    else if (days < 365) { label = Math.round(days / 30.44) + " months ago"; }
    else { var yrs = Math.round(days / 365.25); label = yrs + (yrs === 1 ? " year ago" : " years ago"); }
    var ago = document.createElement("span");
    ago.className = "now-ago";
    ago.textContent = label;
    time.parentNode.appendChild(document.createTextNode(" "));
    time.parentNode.appendChild(ago);
  });

  /* ---------- On phones, fold long bullet lists behind "Show more" ----------
     Each list in a job or project keeps its first two bullets; the rest wait
     behind a button. An entry is only folded when that hides at least two
     bullets. The CSS applies the folding on narrow screens only, so on wider
     screens, in print and without JavaScript every bullet shows. */
  var FOLD_KEEP = 2;
  document.querySelectorAll("[data-fold]").forEach(function (card) {
    var extras = [];
    card.querySelectorAll("ul").forEach(function (list) {
      [].slice.call(list.children).forEach(function (item, i) {
        if (i >= FOLD_KEEP) { extras.push(item); }
      });
    });
    if (extras.length < 2) { return; }
    extras.forEach(function (item) { item.classList.add("fold-extra"); });
    card.classList.add("is-folded");
    var foldBtn = document.createElement("button");
    foldBtn.type = "button";
    foldBtn.className = "fold-toggle";
    foldBtn.setAttribute("aria-expanded", "false");
    var moreLabel = "Show " + extras.length + " more";
    foldBtn.textContent = moreLabel;
    foldBtn.addEventListener("click", function () {
      var before = foldBtn.getBoundingClientRect().top;
      var open = card.classList.toggle("is-folded") === false;
      foldBtn.setAttribute("aria-expanded", open ? "true" : "false");
      foldBtn.textContent = open ? "Show less" : moreLabel;
      /* When folding back up, keep the button where it was on screen. */
      if (!open) { window.scrollBy(0, foldBtn.getBoundingClientRect().top - before); }
    });
    var link = card.querySelector(".text-link");
    if (link) { card.insertBefore(foldBtn, link); } else { card.appendChild(foldBtn); }
  });
})();
