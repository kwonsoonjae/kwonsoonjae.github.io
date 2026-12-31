/* kwonsoonjae.github.io — nav, motion, IS Atlas live data. */
(() => {
  /* old one-page links (/#research, ...) lead to the new pages */
  const moved = { "#research": "research.html", "#projects": "projects.html", "#atlas": "is-atlas.html", "#record": "research.html#record" };
  if (/\/(index\.html)?$/.test(location.pathname) && moved[location.hash]) { location.replace(moved[location.hash]); return; }
  const root = document.documentElement;
  root.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  /* ---------- top bar ---------- */
  const bar = $("#topbar");
  const onScroll = () => {
    bar.classList.toggle("scrolled", scrollY > 10);
  };
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------- reveal + stagger (first time a block is seen) ---------- */
  const reveal = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
  }), { threshold: .06 });
  $$(".reveal").forEach(el => reveal.observe(el));
  $$(".stag").forEach(g => {
    [...g.children].forEach((c, k) => c.style.transitionDelay = Math.min(k, 8) * 60 + "ms");
    if (!g.closest(".reveal")) reveal.observe(g);
  });

  /* ---------- figures draw themselves when they come into view ---------- */
  if (!calm) {
    const drawn = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      drawn.unobserve(e.target);
      e.target.classList.add("go");
      setTimeout(() => { /* back to the plain svg */
        e.target.classList.remove("draw", "go");
        $$(".dl,.df", e.target).forEach(x => { x.classList.remove("dl", "df"); x.style.removeProperty("--n"); x.style.removeProperty("--d"); x.style.removeProperty("--o"); });
      }, 2600);
    }), { threshold: .35 });
    $$(".fig > svg").forEach(s => {
      const parts = $$("path,line,polyline,rect,circle,ellipse,text", s).filter(x => !x.closest("clipPath,defs"));
      parts.forEach((x, k) => {
        const open = /^(path|line|polyline)$/.test(x.nodeName) && x.getAttribute("fill") !== "none" ? x.nodeName === "line" : /^(path|line|polyline)$/.test(x.nodeName);
        const stroke = x.getAttribute("stroke");
        x.style.setProperty("--d", Math.round(k / parts.length * 1100) + "ms");
        if (open && stroke && stroke !== "none" && !x.hasAttribute("stroke-dasharray")) {
          x.style.setProperty("--n", Math.ceil(x.getTotalLength()) + 8); x.classList.add("dl");
        } else { x.classList.add("df"); if (x.hasAttribute("opacity")) x.style.setProperty("--o", x.getAttribute("opacity")); }
      });
      s.classList.add("draw");
      drawn.observe(s);
    });
  }

  /* ---------- headline: words rise in ---------- */
  const h1 = $(".hero h1");
  if (h1 && !calm) {
    let i = 0;
    [...h1.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const w = document.createElement("span"); w.className = "w"; w.textContent = t;
          w.style.transitionDelay = (i++ * 70) + "ms"; frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeName === "EM") {
        n.classList.add("w"); n.style.transitionDelay = (i++ * 70) + "ms";
      }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add("go")));
  }

  /* ---------- nav: current page + sliding underline ---------- */
  const nav = $("#nav");
  const links = $$("a", nav);
  const ink = document.createElement("span"); ink.className = "nav-ink"; nav.appendChild(ink);
  const moveInk = a => {
    if (!a || !a.offsetWidth) { ink.style.opacity = 0; return; }
    ink.style.opacity = 1; ink.style.width = a.offsetWidth + "px";
    ink.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const rest = () => moveInk($("a.on", nav));
  links.forEach(a => { a.addEventListener("mouseenter", () => moveInk(a)); a.addEventListener("mouseleave", rest); });
  addEventListener("resize", rest);
  if (document.fonts) document.fonts.ready.then(rest);
  rest();
  onScroll();

  const yr = $("#year");
  if (yr) yr.textContent = Math.max(2026, new Date().getFullYear());

  /* ---------- IS Atlas promo: load near view, play muted while on screen ---------- */
  const vid = $("#atlas-video");
  if (vid) {
    const srcs = $$("source", vid), snd = $(".av-sound"), tog = $(".av-play");
    let loaded = false, held = false; /* held: the visitor stopped it, so scrolling must not restart it */
    const hold = on => { held = on; tog.classList.toggle("held", on); tog.setAttribute("aria-label", on ? "Play video" : "Pause video"); };
    const play = () => { load(); vid.play().catch(e => { if (e.name === "NotAllowedError") hold(true); }); };
    const load = () => { if (loaded) return; loaded = true; srcs.forEach(x => x.src = x.dataset.src); vid.load(); };
    if (calm) { snd.hidden = tog.hidden = true; vid.controls = true; vid.preload = "metadata"; load(); }
    else {
      new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) load(); }), { rootMargin: "600px 0px" }).observe(vid);
      new IntersectionObserver(es => es.forEach(e => {
        if (e.intersectionRatio >= .5) { if (!held) play(); } else vid.pause();
      }), { threshold: [0, .5] }).observe(vid);
    }
    tog.addEventListener("click", () => { hold(!held); if (held) vid.pause(); else play(); });
    snd.addEventListener("click", () => {
      vid.muted = !vid.muted;
      snd.setAttribute("aria-pressed", String(!vid.muted));
      snd.setAttribute("aria-label", vid.muted ? "Turn sound on" : "Turn sound off");
      if (!vid.muted) { hold(false); play(); }
    });
  }

  /* ---------- abstracts: a second way to close, at the end of the text ---------- */
  $$(".abs-close").forEach(b => b.addEventListener("click", () => {
    const d = b.closest("details"), s = $("summary", d);
    d.open = false;
    s.focus({ preventScroll: true });
    if (s.getBoundingClientRect().top < bar.offsetHeight + 12) s.scrollIntoView({ block: "center", behavior: "instant" });
  }));

  /* ---------- turn pages: arrow keys, or a sideways swipe on touch screens ---------- */
  const order = ["./", ...links.map(a => a.getAttribute("href"))];
  const here = links.findIndex(a => a.classList.contains("on")) + 1;
  const turn = step => {
    const to = order[here + step];
    if (!to) return;
    try { sessionStorage.setItem("turn", step > 0 ? "fwd" : "back"); } catch (e) { /* no slide */ }
    location.href = to;
  };
  [order[here - 1], order[here + 1]].forEach(h => {
    if (h) document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: h }));
  });
  addEventListener("keydown", e => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest("input,textarea,select,video,[contenteditable]")) return;
    if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1);
  });
  /* leave alone: two fingers, zoomed-in pages, the browser's own edge swipe, blocks that scroll sideways */
  const sideways = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
  let sw = null;
  addEventListener("touchstart", e => {
    const p = e.touches[0];
    sw = e.touches.length === 1 && p.clientX > 24 && p.clientX < innerWidth - 24 && !(window.visualViewport && visualViewport.scale > 1.05) && !e.target.closest("video[controls]") && !sideways(e.target) ? { x: p.clientX, y: p.clientY, t: e.timeStamp } : null;
  }, { passive: true });
  addEventListener("touchmove", e => { if (e.touches.length > 1) sw = null; }, { passive: true });
  addEventListener("touchcancel", () => sw = null, { passive: true });
  addEventListener("touchend", e => {
    if (!sw) return;
    const p = e.changedTouches[0], dx = p.clientX - sw.x, dy = p.clientY - sw.y, quick = e.timeStamp - sw.t < 700;
    sw = null;
    if (quick && Math.abs(dx) > 64 && Math.abs(dx) > 2 * Math.abs(dy) && !String(getSelection())) turn(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- IS Atlas: saved copy first, then live data (isatlas.org/showcase.json, CORS for this site only) ---------- */
  if ($("#atlas-data")) (async () => {
    const saved = JSON.parse($("#atlas-data").textContent);
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const mon = x => x ? new Date(x + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
    const draw = list => {
      $("#atlas-latest").innerHTML = list.map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener"><span class="v">${esc(p.venue)}</span><span class="t">${esc(p.title)}</span><span class="d">${mon(p.date)}</span></a></li>`).join("");
    };
    draw(saved.latest);
    try {
      const r = await fetch("https://isatlas.org/showcase.json", { mode: "cors" });
      if (!r.ok) return;
      const d = await r.json();
      $$(".atlas-stats dd[data-k]").forEach(el => { if (d[el.dataset.k]) el.textContent = Number(d[el.dataset.k]).toLocaleString("en-US"); });
      if (d.latest && d.latest.length) draw(d.latest);
    } catch (e) { /* the saved copy stays */ }
  })();
  /* ---------- IS Atlas search box: suggestions from isatlas.org while typing; the form still works without them ---------- */
  const find = $(".find");
  if (find) {
    const inp = $("input", find), HOST = "https://isatlas.org";
    const box = Object.assign(document.createElement("ul"), { className: "find-sg", id: "find-sg", hidden: true });
    box.setAttribute("role", "listbox"); box.setAttribute("aria-label", "Suggestions");
    find.append(box);
    Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-controls": "find-sg", "aria-expanded": "false" }).forEach(a => inp.setAttribute(...a));
    let at = -1, timer, ctl, off = false;
    const seen = new Map();
    const shut = () => { box.hidden = true; at = -1; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); };
    const pick = i => {
      const rows = [...box.children]; at = i;
      rows.forEach((r, k) => r.setAttribute("aria-selected", String(k === i)));
      inp.setAttribute("aria-activedescendant", rows[i].id); rows[i].scrollIntoView({ block: "nearest" });
    };
    const show = rows => {
      box.replaceChildren(...rows.map((r, i) => {
        const li = document.createElement("li"), a = document.createElement("a"), n = document.createElement("span"), m = document.createElement("i");
        li.id = "find-sg-" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
        a.href = HOST + r.href; a.target = "_blank"; a.rel = "noopener"; a.tabIndex = -1;
        n.textContent = r.label; m.textContent = r.meta; a.append(n, m); li.append(a);
        return li;
      }));
      at = -1; inp.removeAttribute("aria-activedescendant");
      box.hidden = !rows.length; inp.setAttribute("aria-expanded", String(!!rows.length)); if (rows.length) box.scrollIntoView({ block: "nearest" });
    };
    const ask = async () => {
      const q = inp.value.trim(), key = q.toLowerCase();
      if (ctl) ctl.abort();
      if (off || q.length < 2) return shut();
      if (seen.has(key)) return show(seen.get(key));
      const mine = ctl = new AbortController();
      try {
        const r = await fetch(`${HOST}/frag/suggest?lang=en&m=all&q=${encodeURIComponent(q)}`, { credentials: "omit", signal: mine.signal });
        if (!r.ok) return shut();
        const doc = new DOMParser().parseFromString(await r.text(), "text/html");
        const rows = $$("li a", doc).map(a => ({ href: a.getAttribute("href") || "", label: ($("span", a) || a).textContent, meta: ($("i", a) || { textContent: "" }).textContent })).filter(x => /^\/[a-z]/.test(x.href));
        seen.set(key, rows);
        if (mine === ctl && document.activeElement === inp) show(rows);
      } catch (e) { if (e.name !== "AbortError") { off = true; shut(); } }
    };
    inp.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(ask, 150); });
    inp.addEventListener("focus", () => { if (inp.value.trim().length > 1) ask(); });
    inp.addEventListener("keydown", e => {
      if (e.isComposing) return;
      const n = box.hidden ? 0 : box.children.length;
      if (n && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); pick(e.key === "ArrowDown" ? (at + 1) % n : (at <= 0 ? n : at) - 1); }
      else if (e.key === "Enter" && n && at >= 0) { e.preventDefault(); $("a", box.children[at]).click(); shut(); }
      else if (e.key === "Escape" && n) { e.preventDefault(); shut(); }
    });
    find.addEventListener("submit", () => { clearTimeout(timer); if (ctl) ctl.abort(); shut(); });
    find.addEventListener("focusout", e => { if (!find.contains(e.relatedTarget)) shut(); });
    box.addEventListener("mousedown", e => e.preventDefault()); /* keep focus so the click lands */
    box.addEventListener("click", shut);
  }
})();
