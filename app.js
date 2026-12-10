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
    input.addEventListener("input", function () { state[k] = input.value; save(); });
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
    update(); say("Progress cleared.");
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
