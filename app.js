(function () {
  var KEY = "layoff-checklist-v1";
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  // Turn each list item into a real checkbox + label, keeping links clickable.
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
    box.addEventListener("change", function () { state[id] = box.checked; save(); update(); });
  });

  document.querySelectorAll("[data-key]").forEach(function (input) {
    var k = input.dataset.key;
    if (state[k]) input.value = state[k];
    var ev = input.tagName === "SELECT" ? "change" : "input";
    input.addEventListener(ev, function () { state[k] = input.value; save(); deadlines(); });
  });

  function update() {
    var all = 0, done = 0;
    document.querySelectorAll(".group").forEach(function (g) {
      var boxes = g.querySelectorAll(".item input");
      var n = 0; boxes.forEach(function (b) { if (b.checked) n++; });
      g.querySelector(".count").textContent = n + "/" + boxes.length;
      g.classList.toggle("complete", n === boxes.length);
      var pip = document.querySelector('.pip[data-for="' + g.id + '"]');
      if (pip) { pip.textContent = n === boxes.length ? "✓" : n + "/" + boxes.length; pip.classList.toggle("done", n === boxes.length); }
      all += boxes.length; done += n;
    });
    var pct = (all ? (done / all) * 100 : 0) + "%";
    document.getElementById("overall-count").textContent = done + " of " + all;
    document.getElementById("overall-bar").style.width = pct;
    document.getElementById("nav-bar").style.width = pct;
  }
  update();

  // ---- Dates -> estimated deadlines ----
  var DAY = 86400000;
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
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
  function nextWeekday(name) {
    var i = DAYS.indexOf(name); if (i < 0) return null;
    var t = today(); return add(t, (i - t.getDay() + 7) % 7);
  }
  function saturdayOf(d) { return add(d, 6 - d.getDay()); }

  function deadlines() {
    var v = function (k) { return parse(state[k]); };
    var worked = v("date-last-worked"), cover = v("date-coverage-ends"),
        sev = v("date-severance-deadline"), filed = v("date-ui-filed"),
        certDay = state["text-cert-day"] || "";
    var events = [];   // {date, text, item}
    var hints = {};    // item id -> [{text, date}]
    function hint(id, text, date) { (hints[id] = hints[id] || []).push({ text: text, date: date }); }
    function ev(date, text, id) { events.push({ date: date, text: text, id: id }); }

    if (sev) {
      ev(sev, "Severance signing deadline", "f5");
      hint("f5", "Your signing deadline is " + fmt(sev) + " (" + rel(sev) + ").", sev);
    }

    if (filed) {
      var firstWeekEnd = saturdayOf(filed);
      hint("u2", "Filed " + fmt(filed) + ". In most states your first claim week ends " + fmt(firstWeekEnd) + ".", null);
      ev(add(firstWeekEnd, 1), "Earliest day to certify for your first week (most states)", "u3");
    } else if (worked) {
      var since = -until(worked);
      if (since >= 0) hint("u2", "Your last day was " + since + (since === 1 ? " day" : " days") + " ago. If you haven't filed, file now.", today());
    }
    if (certDay) {
      var nc = nextWeekday(certDay);
      ev(nc, "Next certification (" + certDay + "s)", "u4");
      hint("u4", "Your next certification is " + fmt(nc) + " (" + rel(nc) + ").", nc);
    } else if (filed) {
      hint("u4", "Pick your certification day above to see the next one here.", null);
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
    list.innerHTML = "";
    events.sort(function (a, b) { return a.date - b.date; });
    var upcoming = events.filter(function (e) { return until(e.date) >= 0; });
    var past = events.filter(function (e) { return until(e.date) < 0; }).slice(-2);
    past.concat(upcoming).forEach(function (e) {
      var li = document.createElement("li");
      li.className = tone(e.date);
      var when = document.createElement("span"); when.className = "when"; when.textContent = fmt(e.date);
      var what = document.createElement("a"); what.href = "#c-" + e.id; what.textContent = e.text;
      var r = document.createElement("span"); r.className = "rel"; r.textContent = rel(e.date);
      li.appendChild(when); li.appendChild(what); li.appendChild(r);
      list.appendChild(li);
    });
    wrap.hidden = events.length === 0;
  }
  deadlines();

  var status = document.getElementById("status");
  function say(msg) { status.textContent = msg; setTimeout(function () { status.textContent = ""; }, 3000); }

  function toMarkdown() {
    var out = ["# " + document.querySelector("h1").textContent, ""];
    var dates = [];
    document.querySelectorAll("[data-key]").forEach(function (i) {
      dates.push("- " + i.parentNode.firstChild.textContent.trim() + ": " + (i.value || "______"));
    });
    out.push("## Your key dates", "");
    out = out.concat(dates, [""]);
    var tl = document.querySelectorAll("#timeline-list li");
    if (tl.length) {
      out.push("## Coming up (estimates)", "");
      tl.forEach(function (li) { out.push("- " + li.querySelector(".when").textContent + ": " + li.querySelector("a").textContent); });
      out.push("");
    }
    document.querySelectorAll(".group").forEach(function (g) {
      out.push("## " + g.querySelector("h2 a").textContent, "");
      g.querySelectorAll(".item").forEach(function (it) {
        var checked = it.querySelector("input").checked;
        out.push("- [" + (checked ? "x" : " ") + "] " + it.querySelector("label").textContent.replace(/\s+/g, " ").trim());
      });
      out.push("");
    });
    out.push("Source: " + location.href.split("#")[0]);
    return out.join("\n");
  }

  document.getElementById("copy-md").addEventListener("click", function () {
    var text = toMarkdown();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { say("Copied. Paste it into Notion, Google Docs, or Notes."); },
        function () { say("Couldn't copy. Try Print instead."); });
    } else {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); say("Copied."); } catch (e) { say("Couldn't copy."); }
      ta.remove();
    }
  });
  document.getElementById("print").addEventListener("click", function () { window.print(); });
  document.getElementById("reset").addEventListener("click", function () {
    state = {}; save();
    document.querySelectorAll(".item input").forEach(function (b) { b.checked = false; });
    document.querySelectorAll("[data-key]").forEach(function (i) { i.value = ""; });
    update(); deadlines(); say("Progress cleared.");
  });

  // Navbar: mobile menu toggle.
  var menuBtn = document.querySelector(".menu-btn");
  var navList = document.getElementById("nav-links");
  function closeMenu() { navList.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", function () {
    var open = navList.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  navList.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); } });
  document.addEventListener("click", function (e) { if (!e.target.closest(".navbar")) closeMenu(); });

  // Highlight the section in view, and keep its link visible in the bar.
  if ("IntersectionObserver" in window) {
    var links = {};
    navList.querySelectorAll("a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && links[e.target.id]) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); links[k].removeAttribute("aria-current"); });
          var a = links[e.target.id];
          a.classList.add("active"); a.setAttribute("aria-current", "true");
          if (!navList.classList.contains("open")) {
            var l = a.offsetLeft, r = l + a.offsetWidth;
            if (l < navList.scrollLeft || r > navList.scrollLeft + navList.clientWidth) navList.scrollTo({ left: l - 16, behavior: "smooth" });
          }
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll("#key-dates, .group").forEach(function (s) { io.observe(s); });
  }
})();
