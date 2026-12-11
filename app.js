(function () {
  var KEY = "layoff-checklist-v1";
  var DATA = window.LAYOFF_DATA || { topics: [] };
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  // Which topic page holds each item (for timeline links).
  var PAGE_OF = {};
  DATA.topics.forEach(function (t) { t.items.forEach(function (it) { if (!PAGE_OF[it.id]) PAGE_OF[it.id] = t.slug + ".html"; }); });

  // Checklist items -> checkbox + label. Same id on every page, so progress syncs.
  document.querySelectorAll(".checks li").forEach(function (li) {
    var id = "c-" + li.dataset.id;
    var wrap = document.createElement("div");
    wrap.className = "item";
    var box = document.createElement("input");
    box.type = "checkbox"; box.id = id; box.checked = !!state[id];
    var label = document.createElement("label");
    label.htmlFor = id;
    while (li.firstChild) label.appendChild(li.firstChild);
    wrap.appendChild(box); wrap.appendChild(label);
    li.appendChild(wrap);
    box.addEventListener("change", function () {
      state[id] = box.checked; save(); update();
      wrap.classList.remove("just"); void wrap.offsetWidth; if (box.checked) wrap.classList.add("just");
      pageDone(true); saved();
    });
  });

  document.querySelectorAll("[data-key]").forEach(function (input) {
    var k = input.dataset.key;
    if (state[k]) input.value = state[k];
    var ev = input.tagName === "SELECT" ? "change" : "input";
    input.addEventListener(ev, function () { state[k] = input.value; save(); deadlines(true); saved(); });
  });

  // "Saved on this device" reassurance.
  var savedEl = document.createElement("div");
  savedEl.className = "saved"; savedEl.setAttribute("aria-hidden", "true");
  savedEl.textContent = "Saved on this device ✓";
  document.body.appendChild(savedEl);
  var savedTimer;
  function saved() {
    clearTimeout(savedTimer);
    savedEl.classList.add("show");
    savedTimer = setTimeout(function () { savedEl.classList.remove("show"); }, 1600);
  }

  // When every item in a list is checked, a quiet line appears.
  function pageDone(animate) {
    document.querySelectorAll(".group").forEach(function (g) {
      var boxes = g.querySelectorAll(".item input"), n = 0;
      boxes.forEach(function (b) { if (b.checked) n++; });
      var msg = g.querySelector(".page-done");
      if (!msg) {
        msg = document.createElement("p"); msg.className = "page-done";
        msg.setAttribute("role", "status");
        var under = g.querySelector(".clear-under");
        if (under) g.insertBefore(msg, under); else g.appendChild(msg);
      }
      var all = boxes.length && n === boxes.length;
      if (all && !msg.classList.contains("show")) {
        msg.textContent = "That's this list done. One less thing on your plate. 🌱";
        msg.classList.toggle("animate", !!animate);
        msg.classList.add("show");
      } else if (!all) { msg.classList.remove("show", "animate"); msg.textContent = ""; }
    });
  }

  function update() {
    var all = 0, done = 0;
    DATA.topics.forEach(function (t) {
      var n = 0;
      t.items.forEach(function (it) { if (state["c-" + it.id]) n++; });
      all += t.items.length; done += n;
      var badge = document.querySelector('.topic-count[data-topic="' + t.slug + '"]');
      if (badge) { badge.textContent = n === t.items.length ? "All done" : n + " of " + t.items.length + " done"; badge.classList.toggle("done", n === t.items.length); }
    });
    document.querySelectorAll(".group").forEach(function (g) {
      var boxes = g.querySelectorAll(".item input"), n = 0;
      boxes.forEach(function (b) { if (b.checked) n++; });
      var c = g.querySelector(".count");
      if (c) c.textContent = n + " of " + boxes.length;
    });
    var bar = document.getElementById("nav-bar");
    if (bar) bar.style.width = (all ? (done / all) * 100 : 0) + "%";
  }
  update();
  pageDone(false);

  // Landing: welcome back, with progress made visible.
  var welcome = document.getElementById("welcome");
  if (welcome) {
    var uniq = Object.keys(state).filter(function (k) { return k.indexOf("c-") === 0 && state[k]; }).length;
    if (uniq > 0) {
      welcome.innerHTML = "Welcome back. You've already done <strong>" + uniq + (uniq === 1 ? " thing" : " things") + '</strong>. <a href="resources.html">Pick up where you left off <span class="arrow" aria-hidden="true">→</span></a>';
      welcome.hidden = false;
    }
  }

  // Landing: tap the hug for a kind word.
  var hug = document.querySelector(".hug"), hugLine = document.querySelector(".hug-line");
  if (hug && hugLine) {
    var KIND = [
      "This isn't a verdict on you.",
      "Drink some water. Seriously.",
      "You're allowed to take today off from all of this.",
      "One small thing is enough for today.",
      "Other people have been here, and they're OK now.",
      "Go outside for ten minutes, if you can.",
      "You've gotten back up before. You will again.",
      "It's OK to be angry, sad, or relieved. Or all three.",
      "Your worth was never your job title.",
      "Text someone you like. Not about this, just to say hi."
    ];
    var ki = -1;
    hug.addEventListener("click", function () {
      var n; do { n = Math.floor(Math.random() * KIND.length); } while (n === ki && KIND.length > 1);
      ki = n;
      hug.classList.remove("squeeze"); void hug.offsetWidth; hug.classList.add("squeeze");
      hugLine.classList.remove("fresh"); void hugLine.offsetWidth;
      hugLine.textContent = KIND[n];
      hugLine.classList.add("fresh", "said");
    });
  }

  // ---- Dates -> estimated deadlines ----
  var DAY = 86400000;
  function parse(v) { if (!v) return null; var p = v.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function fmt(d) {
    var o = { weekday: "short", month: "short", day: "numeric" };
    if (d.getFullYear() !== today().getFullYear()) o.year = "numeric";
    return d.toLocaleDateString(undefined, o);
  }
  function until(d) { return Math.round((d - today()) / DAY); }
  function rel(d) {
    var n = until(d);
    if (n === 0) return "today";
    if (n === 1) return "tomorrow";
    if (n > 0) return "in " + n + " days";
    return n === -1 ? "yesterday" : Math.abs(n) + " days ago";
  }
  function tone(d) { var n = until(d); return n < 0 ? "past" : n <= 7 ? "soon" : "later"; }

  function deadlines(reveal) {
    var v = function (k) { return parse(state[k]); };
    var worked = v("date-last-worked"), cover = v("date-coverage-ends"),
        sev = v("date-severance-deadline");
    var events = [];   // {date, text, item}
    var hints = {};    // item id -> [{text, date}]
    function hint(id, text, date) { (hints[id] = hints[id] || []).push({ text: text, date: date }); }
    function ev(date, text, id) { events.push({ date: date, text: text, id: id }); }

    if (sev) {
      ev(sev, "Severance signing deadline", "f5");
      hint("f5", "Your signing deadline is " + fmt(sev) + " (" + rel(sev) + ").", sev);
    }

    if (worked) {
      var since = -until(worked);
      if (since >= 0) hint("u2", "Your last day was " + since + (since === 1 ? " day" : " days") + " ago. If you haven't filed for unemployment, file now.", null);
    }

    if (cover) {
      var sep = add(cover, 60), early = add(cover, -60);
      ev(cover, "Health coverage ends", "h1");
      ev(sep, "Last day to enroll in a Marketplace plan (Special Enrollment)", "h3");
      ev(sep, "Earliest COBRA election cutoff. Your notice may give you longer", "h2");
      hint("h1", "Coverage ends " + fmt(cover) + " (" + rel(cover) + ").", cover);
      hint("h2", "You have until at least " + fmt(sep) + " to elect COBRA. If your notice arrives later, the 60 days start from the notice.", sep);
      hint("h3", "Enroll by " + fmt(sep) + ". Enroll before " + fmt(cover) + " for no gap. You can apply as early as " + fmt(early) + ".", sep);
      hint("h6", "Book anything you need before " + fmt(cover) + ".", cover);
      if (until(cover) >= 0) ev(add(cover, -1), "Last day for appointments and refills on your current plan", "h6");
    }

    if (worked) {
      var opt = add(worked, 90);
      ev(opt, "Typical stock option exercise cutoff (90 days). Check your plan", "m5");
      hint("m5", "Many plans give 90 days after your last day: about " + fmt(opt) + ". Check yours.", opt);
      hint("m7", "Your W-2 for " + worked.getFullYear() + " should arrive by Jan 31, " + (worked.getFullYear() + 1) + ".", null);
    }

    // Inline hints under checklist items.
    document.querySelectorAll(".hint").forEach(function (h) { h.remove(); });
    Object.keys(hints).forEach(function (id) {
      var box = document.getElementById("c-" + id); if (!box) return;
      hints[id].forEach(function (hn) {
        var p = document.createElement("p");
        p.className = "hint" + (hn.date ? " " + tone(hn.date) : "");
        p.textContent = hn.text;
        box.parentNode.appendChild(p);
      });
    });

    // "Coming up" timeline: upcoming first, then the last few that passed.
    var wrap = document.getElementById("timeline"), list = document.getElementById("timeline-list");
    if (!wrap) return;
    list.innerHTML = "";
    events.sort(function (a, b) { return a.date - b.date; });
    var upcoming = events.filter(function (e) { return until(e.date) >= 0; });
    var past = events.filter(function (e) { return until(e.date) < 0; }).slice(-2);
    var rows = past.slice();
    if (past.length && upcoming.length) rows.push("today");
    rows = rows.concat(upcoming);
    rows.forEach(function (e, i) {
      var li = document.createElement("li");
      if (reveal) { li.classList.add("reveal"); li.style.setProperty("--i", i); }
      if (e === "today") {
        li.classList.add("today-mark");
        li.innerHTML = '<span class="when">' + fmt(today()) + '</span><span class="you"><span class="dot" aria-hidden="true"></span>Today</span><span class="rel"></span>';
        list.appendChild(li); return;
      }
      li.classList.add(tone(e.date));
      var when = document.createElement("span"); when.className = "when"; when.textContent = fmt(e.date);
      var what = document.createElement("a"); what.href = (PAGE_OF[e.id] || "") + "#c-" + e.id; what.textContent = e.text;
      var r = document.createElement("span"); r.className = "rel"; r.textContent = rel(e.date);
      li.appendChild(when); li.appendChild(what); li.appendChild(r);
      list.appendChild(li);
    });
    wrap.hidden = events.length === 0;
  }
  deadlines();


  var status = document.getElementById("status");
  function say(msg) { if (!status) return; status.textContent = msg; setTimeout(function () { status.textContent = ""; }, 6000); }

  // ---- State picker ----
  var STATES = DATA.states || {};
  function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
  function stateOptions(sel) {
    var html = '<option value="">Choose your state</option>';
    Object.keys(STATES).sort(function (a, b) { return STATES[a].name.localeCompare(STATES[b].name); })
      .forEach(function (k) { html += '<option value="' + k + '">' + esc(STATES[k].name) + "</option>"; });
    sel.innerHTML = html;
    sel.value = state.state || "";
  }
  function picker() {
    var sel = document.createElement("select");
    sel.className = "state-select"; sel.setAttribute("aria-label", "Your state");
    stateOptions(sel);
    sel.addEventListener("change", function () { setState(sel.value); });
    return sel;
  }
  function setState(v) {
    state.state = v; save();
    document.querySelectorAll(".state-select").forEach(function (s) { s.value = v; });
    renderState();
  }
  function uiLink(st) { return '<a href="' + st.ui + '" target="_blank" rel="noopener">' + esc(st.name) + "'s unemployment office</a>"; }
  function mktLine(st) {
    return st.mkt
      ? esc(st.name) + ' runs its own marketplace: <a href="' + st.mkt[1] + '" target="_blank" rel="noopener">' + esc(st.mkt[0]) + "</a>."
      : esc(st.name) + ' uses <a href="https://www.healthcare.gov/" target="_blank" rel="noopener">HealthCare.gov</a>.';
  }
  function renderState() {
    var st = STATES[state.state];
    document.querySelectorAll("[data-state-box]").forEach(function (box) {
      box.innerHTML = "";
      var lab = document.createElement("label"); lab.className = "state-label"; lab.textContent = "Your state";
      var sel = picker(); lab.appendChild(sel); box.appendChild(lab);
      var out = document.createElement("p"); out.className = "state-out";
      if (st) out.innerHTML = box.dataset.stateBox === "health" ? mktLine(st) : "File and certify with " + uiLink(st) + ".";
      else out.textContent = box.dataset.stateBox === "health" ? "Pick your state to see where you'd enroll." : "Pick your state to get a direct link to your unemployment office.";
      box.appendChild(out);
    });
    document.querySelectorAll(".hint.state").forEach(function (h) { h.remove(); });
    function add(id, html, withPicker) {
      var box = document.getElementById("c-" + id); if (!box) return;
      var p = document.createElement("p"); p.className = "hint state";
      p.innerHTML = html;
      if (withPicker) { p.appendChild(document.createTextNode(" ")); p.appendChild(picker()); }
      box.parentNode.appendChild(p);
    }
    var hasBox = document.querySelector("[data-state-box]");
    if (hasBox) return;
    if (st) {
      add(document.getElementById("c-u1") ? "u1" : "u2", "Your state: " + uiLink(st) + ".");
      add("h3", mktLine(st));
    } else {
      add(document.getElementById("c-u1") ? "u1" : "u2", "Your state: ", true);
    }
  }
  document.querySelectorAll("select[data-key=state]").forEach(function (sel) {
    stateOptions(sel);
    sel.addEventListener("change", function () { setState(sel.value); });
  });
  renderState();

  // ---- Export page ----
  var exDates = document.getElementById("ex-dates");
  if (exDates) {
    var labels = [["state", "Your state"], ["date-last-worked", "Last day worked"], ["date-coverage-ends", "Health coverage ends"], ["date-severance-deadline", "Severance signing deadline"]];
    labels.forEach(function (l) {
      var v = state[l[0]];
      if (l[0] === "state" && v && STATES[v]) v = STATES[v].name;
      else if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = fmt(parse(v));
      var dt = document.createElement("dt"); dt.textContent = l[1];
      var dd = document.createElement("dd"); dd.textContent = v || "______________";
      exDates.appendChild(dt); exDates.appendChild(dd);
    });
  }
  var pdfBtn = document.getElementById("ex-pdf");
  if (pdfBtn) pdfBtn.addEventListener("click", function () { window.print(); });
  var gBtn = document.getElementById("ex-gdocs");
  if (gBtn) gBtn.addEventListener("click", function () {
    var src = document.getElementById("printable").cloneNode(true);
    // Real bulleted lists, so Google Docs can turn them into checklists in one step.
    src.querySelectorAll(".hint").forEach(function (h) { h.remove(); });
    src.querySelectorAll("ul.checks").forEach(function (ul) {
      var out = document.createElement("ul");
      ul.querySelectorAll(".item").forEach(function (it) {
        var li = document.createElement("li");
        li.setAttribute("role", "checkbox");
        var on = it.querySelector("input").checked;
        li.setAttribute("aria-checked", on ? "true" : "false");
        var txt = it.querySelector("label").textContent.replace(/\s+/g, " ").trim();
        if (on) { var st = document.createElement("s"); st.textContent = txt; li.appendChild(st); }
        else li.textContent = txt;
        out.appendChild(li);
      });
      ul.parentNode.replaceChild(out, ul);
    });
    var htmlDoc = "<html><body>" + src.innerHTML + "</body></html>";
    var text = src.innerText || src.textContent;
    var done = function (ok) {
      if (!status) return;
      if (ok) {
        var t = gBtn.querySelector(".ex-t");
        gBtn.classList.add("copied"); t.textContent = "Copied ✓";
        setTimeout(function () { gBtn.classList.remove("copied"); t.textContent = "Google Docs"; }, 2500);
      }
      if (ok) status.innerHTML = 'Copied. <a href="https://docs.new" target="_blank" rel="noopener">Open a new Google Doc</a> and paste. Then select all and press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>9</kbd> (<kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>9</kbd> on Mac) to turn the bullets into checkboxes.';
      else status.textContent = "Couldn't copy automatically. Try the Word file and upload it to Google Drive.";
    };
    try {
      if (window.ClipboardItem && navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([htmlDoc], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" })
        })]).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
    } catch (e) { done(false); }
  });


  function strip(h) { var d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); }
  function toMarkdown() {
    var out = ["# Laid off? A first-month checklist", ""];
    var labels = { "date-last-worked": "Last day worked", "date-coverage-ends": "Health coverage ends", "date-severance-deadline": "Severance signing deadline" };
    out.push("## Your key dates", "");
    Object.keys(labels).forEach(function (k) { out.push("- " + labels[k] + ": " + (state[k] || "______")); });
    out.push("");
    DATA.topics.forEach(function (t) {
      out.push("## " + t.title, "");
      t.items.forEach(function (it) { out.push("- [" + (state["c-" + it.id] ? "x" : " ") + "] " + strip(it.text)); });
      out.push("");
    });
    out.push("Source: " + location.href.replace(/[^/]*$/, ""));
    return out.join("\n");
  }

  var copyBtn = document.getElementById("copy-md");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var text = toMarkdown();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { say("Copied."); }, function () { say("Couldn't copy."); });
    } else {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); say("Copied."); } catch (e) { say("Couldn't copy."); }
      ta.remove();
    }
  });
  // Clear: checklist (all pages), dates, or just this page's items. Undo for a few seconds.
  var toast = document.createElement("div");
  toast.className = "toast"; toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var toastTimer;
  function refreshAll() {
    document.querySelectorAll(".item input").forEach(function (b) { b.checked = !!state[b.id]; });
    document.querySelectorAll("[data-key]").forEach(function (i) { i.value = state[i.dataset.key] || ""; });
    update(); pageDone(false); deadlines(); renderState();
  }
  function clearKeys(test, msg) {
    var before = JSON.parse(JSON.stringify(state)), n = 0;
    Object.keys(state).forEach(function (k) { if (test(k)) { delete state[k]; n++; } });
    save(); refreshAll();
    clearTimeout(toastTimer);
    toast.innerHTML = "";
    toast.appendChild(document.createTextNode(n ? msg + " " : "Nothing to clear."));
    if (n) {
      var u = document.createElement("button"); u.type = "button"; u.className = "link-btn"; u.textContent = "Undo";
      u.addEventListener("click", function () { state = before; save(); refreshAll(); toast.classList.remove("show"); });
      toast.appendChild(u);
    }
    toast.classList.add("show");
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 8000);
  }
  document.querySelectorAll("[data-clear]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.dataset.clear;
      if (kind === "checks") clearKeys(function (k) { return k.indexOf("c-") === 0; }, "Checklist cleared.");
      else if (kind === "dates") clearKeys(function (k) { return k.indexOf("date-") === 0; }, "Dates cleared.");
      else {
        var ids = {};
        (btn.closest(".group") || document).querySelectorAll(".item input").forEach(function (b) { ids[b.id] = 1; });
        clearKeys(function (k) { return ids[k]; }, "Unchecked.");
      }
    });
  });

  // Mobile menu.
  var menuBtn = document.querySelector(".menu-btn"), navList = document.getElementById("nav-links");
  if (menuBtn && navList) {
    var close = function () { navList.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = navList.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".navbar")) close(); });
  }
})();
