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

  /* ---------- top bar + scroll progress ---------- */
  const bar = $("#topbar"), prog = $("#progress");
  const onScroll = () => {
    bar.classList.toggle("scrolled", scrollY > 10);
    const max = root.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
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

  /* ---------- IS Atlas promo: load near view, play muted while on screen ---------- */
  const vid = $("#atlas-video");
  if (vid) {
    const srcs = $$("source", vid), snd = $(".av-sound");
    let loaded = false;
    const load = () => { if (loaded) return; loaded = true; srcs.forEach(x => x.src = x.dataset.src); vid.load(); };
    if (calm) { vid.controls = true; vid.preload = "metadata"; load(); }
    else {
      new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) load(); }), { rootMargin: "600px 0px" }).observe(vid);
      new IntersectionObserver(es => es.forEach(e => {
        if (e.intersectionRatio >= .5) { load(); vid.play().catch(() => {}); } else vid.pause();
      }), { threshold: [0, .5] }).observe(vid);
    }
    snd.addEventListener("click", () => {
      vid.muted = !vid.muted;
      snd.setAttribute("aria-pressed", String(!vid.muted));
      snd.setAttribute("aria-label", vid.muted ? "Turn sound on" : "Turn sound off");
      if (!vid.muted) { load(); vid.play().catch(() => {}); }
    });
  }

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
})();
