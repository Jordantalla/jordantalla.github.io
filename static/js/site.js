/* Site public : menu mobile, palette de recherche (Ctrl+K), sommaire actif, diagrammes. */
(function () {
  "use strict";

  // --- Menu mobile -------------------------------------------------------
  var toggle = document.querySelector("[data-menu-toggle]");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setMenu = function (open) {
      nav.setAttribute("data-open", String(open));
      toggle.setAttribute("aria-expanded", String(open));
    };
    var isOpen = function () { return nav.getAttribute("data-open") === "true"; };
    toggle.addEventListener("click", function () { setMenu(!isOpen()); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (isOpen() && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
  }

  // --- Palette de recherche ---------------------------------------------
  var dialog = document.getElementById("palette");
  var input = document.getElementById("palette-input");
  var list = document.getElementById("palette-results");
  var index = null, results = [], selected = 0;

  function normalize(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function loadIndex() {
    if (index) return Promise.resolve(index);
    return fetch(dialog.getAttribute("data-index"), { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        index = data.items.map(function (it) { it._n = normalize(it.t + " " + it.d + " " + it.k); return it; });
        return index;
      })
      .catch(function () { index = []; return index; });
  }

  function render() {
    list.textContent = "";
    if (!results.length) {
      var empty = document.createElement("li");
      empty.className = "palette__empty";
      empty.textContent = input.value ? "Aucun résultat pour « " + input.value + " »." : "Commencez à saisir pour rechercher.";
      list.appendChild(empty);
      input.removeAttribute("aria-activedescendant");
      return;
    }
    results.forEach(function (it, i) {
      var li = document.createElement("li");
      li.className = "palette__item";
      li.id = "palette-opt-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      var a = document.createElement("a");
      a.href = it.u;
      a.tabIndex = -1;
      var kind = document.createElement("span");
      kind.className = "palette__kind mono";
      kind.textContent = it.k;
      var body = document.createElement("span");
      var title = document.createElement("span");
      title.className = "palette__title";
      title.textContent = it.t;
      body.appendChild(title);
      if (it.d) {
        var desc = document.createElement("span");
        desc.className = "palette__desc";
        desc.textContent = it.d;
        body.appendChild(desc);
      }
      a.appendChild(kind);
      a.appendChild(body);
      li.appendChild(a);
      list.appendChild(li);
    });
    input.setAttribute("aria-activedescendant", "palette-opt-" + selected);
    var current = document.getElementById("palette-opt-" + selected);
    if (current) current.scrollIntoView({ block: "nearest" });
  }

  function search() {
    var q = normalize(input.value.trim());
    var terms = q.split(/\s+/).filter(Boolean);
    results = (index || []).filter(function (it) {
      return terms.every(function (t) { return it._n.indexOf(t) !== -1; });
    });
    if (!terms.length) results = (index || []).filter(function (it) { return it.k !== "Compétence"; }).slice(0, 8);
    results = results.slice(0, 30);
    selected = 0;
    render();
  }

  function openPalette() {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    input.value = "";
    loadIndex().then(search);
  }

  if (dialog) {
    document.querySelectorAll("[data-search-open]").forEach(function (b) { b.addEventListener("click", openPalette); });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
      else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
    });
    input.addEventListener("input", search);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); selected = Math.min(selected + 1, results.length - 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selected = Math.max(selected - 1, 0); render(); }
      else if (e.key === "Enter" && results[selected]) { e.preventDefault(); window.location.href = results[selected].u; }
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  }

  // --- Sommaire actif (projets, articles) --------------------------------
  var tocLinks = document.querySelectorAll("[data-spy] a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[decodeURIComponent(a.getAttribute("href").slice(1))] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && map[entry.target.id]) {
          tocLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
          map[entry.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) observer.observe(el); });
  }

  // --- Diagrammes Mermaid (chargés uniquement si présents) ---------------
  var diagrams = document.querySelectorAll("pre.mermaid");
  var mermaidSrc = document.body.getAttribute("data-mermaid");
  if (diagrams.length && mermaidSrc) {
    var s = document.createElement("script");
    s.src = mermaidSrc;
    s.onload = function () {
      window.mermaid.initialize({
        startOnLoad: false, theme: "base", securityLevel: "strict",
        themeVariables: {
          background: "#121216", primaryColor: "#17171C", primaryTextColor: "#F4F4F6",
          primaryBorderColor: "#3F3F46", lineColor: "#A1A1AA", secondaryColor: "#121216",
          tertiaryColor: "#0E0E11", fontFamily: "Inter, sans-serif", fontSize: "14px"
        }
      });
      window.mermaid.run({ nodes: diagrams });
    };
    document.body.appendChild(s);
  }
})();
