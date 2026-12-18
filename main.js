import { AUTHOR, CHAPTERS, NEWS } from "./content.js?v=10";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const { gsap, Lenis } = window;
const motion = Boolean(gsap) && !reduceMotion;

const $ = (sel, scope = document) => scope.querySelector(sel);
const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);
if (motion) root.classList.add("has-motion");

/* Content */

$("[data-tagline]").textContent = AUTHOR.tagline;
$("[data-bio]").innerHTML = AUTHOR.bio.map((p) => `<p>${esc(p)}</p>`).join("");
const blurb = AUTHOR.blurbs[0];
$("[data-blurb]").innerHTML = `<p>“${esc(blurb.quote)}”</p><cite>— ${esc(blurb.by)}</cite>`;
const mail = $("[data-email]");
mail.href = `mailto:${AUTHOR.email}`;
mail.textContent = AUTHOR.email;
$("[data-socials]").innerHTML = AUTHOR.socials
  .map((s) => {
    const external = /^https?:/i.test(s.href) || /\.pdf$/i.test(s.href);
    const extra = external ? ` target="_blank" rel="noopener noreferrer"` : "";
    return `<li><a href="${esc(s.href)}"${extra}>${esc(s.label)}</a></li>`;
  })
  .join("");
$("[data-year]").textContent = String(new Date().getFullYear());
$("[data-toc]").innerHTML = CHAPTERS.map(
  (ch, i) =>
    `<li><button type="button" data-open-book="${i}"><span>${ch.numeral}</span> ${esc(ch.title)}</button></li>`
).join("");

const chapterPanel = $("[data-chapter-panel]");
const chapterSheet = $("[data-chapter-sheet]");
const specialSheet = $("[data-special-sheet]");
const specialPanel = $("[data-special-panel]");

const linkLabel = (url, custom) => {
  if (custom) return custom;
  if (/\.pdf$/i.test(url)) return "View résumé";
  if (/docs\.google|drive\.google|sites\.google/i.test(url)) return "Open exemplar";
  if (/github/i.test(url)) return "Code";
  return "Open link";
};

const embedFor = (url = "") => {
  const doc = url.match(/docs\.google\.com\/document\/d\/([\w-]+)/);
  if (doc) return { kind: "doc", src: `https://docs.google.com/document/d/${doc[1]}/preview` };
  const slides = url.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/);
  if (slides) return { kind: "slides", src: `https://docs.google.com/presentation/d/${slides[1]}/embed?start=false&loop=false&delayms=60000` };
  return null;
};

// The Lessons page on her Google Sites hosts the exemplars inline, so that book embeds them.
const embedsFor = (ch) =>
  (ch.embeds || [])
    .map((e) => ({ ...embedFor(e.link), title: e.title, subtitle: e.subtitle }))
    .filter((e) => e.src);

const embedFigure = (e) => `
  <figure class="embed embed--${e.kind}">
    <figcaption>
      <span>${esc(e.subtitle || e.title)}</span>
      <button type="button" class="embed-expand" data-expand-embed="${esc(e.src)}" data-embed-title="${esc(e.title)}">Expand <span aria-hidden="true">⤢</span></button>
    </figcaption>
    <iframe src="${esc(e.src)}" title="${esc(e.title)} — embedded Google ${e.kind === "doc" ? "Doc" : "Slides"}" loading="lazy" allowfullscreen></iframe>
  </figure>`;

const reader = document.createElement("div");
reader.className = "embed-reader";
reader.hidden = true;
reader.innerHTML = `<div class="embed-reader-bar"><span data-reader-title></span><button type="button" data-reader-close>Close <span aria-hidden="true">×</span></button></div><iframe title="Embedded document" allowfullscreen></iframe>`;
document.body.appendChild(reader);
const closeReader = () => {
  reader.hidden = true;
  $("iframe", reader).src = "about:blank";
};
document.addEventListener("click", (e) => {
  const btn = e.target.closest?.("[data-expand-embed]");
  if (btn) {
    $("[data-reader-title]", reader).textContent = btn.dataset.embedTitle;
    $("iframe", reader).src = btn.dataset.expandEmbed;
    reader.hidden = false;
  } else if (e.target.closest?.("[data-reader-close]") || e.target === reader) closeReader();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !reader.hidden) closeReader();
});

const renderChapter = (ch) => {
  chapterPanel.style.setProperty("--accent", ch.accent);
  const body = (ch.description || []).map((p, i) => `<p class="panel-body" data-para="${i}">${esc(p)}</p>`).join("");
  const embeds = embedsFor(ch);
  chapterPanel.classList.toggle("has-embed", embeds.length > 0);
  chapterPanel.scrollTop = 0;
  chapterPanel.innerHTML = `
    <p class="eyebrow">Chapter ${ch.numeral} · ${esc(ch.year)}</p>
    <h2 class="panel-title">${esc(ch.title)}</h2>
    <p class="panel-sub">${esc(ch.subtitle)}</p>
    <dl class="meta">
      <div><dt>Role</dt><dd>${esc(ch.role)}</dd></div>
      <div><dt>Medium</dt><dd>${esc(ch.medium)}</dd></div>
    </dl>
    ${embeds.map(embedFigure).join("")}
    ${body}
    <ul class="tags">${ch.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    <div class="chapter-links">
      ${ch.link ? `<a class="text-link" href="${esc(ch.link)}" target="_blank" rel="noopener noreferrer">${esc(linkLabel(ch.link, ch.linkLabel))} <span aria-hidden="true">↗</span></a>` : ""}
      ${ch.code && ch.code !== ch.link ? `<a class="text-link" href="${esc(ch.code)}" target="_blank" rel="noopener noreferrer">${esc(linkLabel(ch.code, ch.codeLabel))} <span aria-hidden="true">↗</span></a>` : ""}
    </div>
  `;
};

const renderEncyclopedia = () => {
  let n = 0;
  const para = () => `data-para="${n++}"`;
  specialPanel.scrollTop = 0;
  specialPanel.innerHTML = `
    <p class="eyebrow">Encyclopædia</p>
    <h2 class="panel-title">The Trail So Far</h2>
    <p class="panel-sub">Work experience from Alyssa_Merkley_Resume.</p>
    <ol class="trail-list">
      ${AUTHOR.trail
        .map(
          (t, i) => `
        <li ${para()}>
          <p class="trail-when">${String(i + 1).padStart(2, "0")} · ${esc(t.when)}</p>
          <h3>${esc(t.title)}</h3>
          <p class="trail-role">${esc(t.role)}</p>
          <p>${esc(t.body)}</p>
        </li>`
        )
        .join("")}
    </ol>
    <div class="education">
      <p class="eyebrow">Education</p>
      ${AUTHOR.education
        .map(
          (e) => `
        <div class="education-row" ${para()}>
          <div>
            <h3>${esc(e.school)}</h3>
            <p>${esc(e.detail)}</p>
          </div>
          <p class="education-meta">${esc(e.when)}</p>
        </div>`
        )
        .join("")}
    </div>
    ${
      AUTHOR.certifications?.length
        ? `<div class="education">
      <p class="eyebrow">Certifications</p>
      ${AUTHOR.certifications
        .map(
          (c) => `
        <div class="education-row" ${para()}>
          <div>
            <h3>${esc(c.name)}</h3>
          </div>
          <p class="education-meta">${esc(c.when)}</p>
        </div>`
        )
        .join("")}
    </div>`
        : ""
    }
    ${
      AUTHOR.skills?.length
        ? `<div class="education" ${para()}>
      <p class="eyebrow">Skills</p>
      <ul class="tags">${AUTHOR.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    </div>`
        : ""
    }
    ${AUTHOR.resume ? `<p><a class="text-link" href="${esc(AUTHOR.resume)}" target="_blank" rel="noopener noreferrer">Download the 2026 résumé <span aria-hidden="true">↗</span></a></p>` : ""}
  `;
};

const stages = $$("[data-stage]");
$("[data-bookmark-list]").innerHTML = stages.map((s) => `<li>${esc(s.dataset.label)}</li>`).join("");
const bookmarkItems = $$("[data-bookmark-list] li");
const panels = stages.map((s) => $(".panel", s));

const splitChars = [];
$$("[data-split]").forEach((el) => {
  const text = el.textContent.trim();
  el.textContent = "";
  for (const ch of text) {
    const s = document.createElement("span");
    s.className = "char";
    s.textContent = ch;
    el.appendChild(s);
    splitChars.push(s);
  }
});

let lenis = null;
if (motion && Lenis) {
  lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.85 });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

let anchors = stages.map(() => 0);
const measure = () => {
  const vh = window.innerHeight;
  const max = Math.max(1, root.scrollHeight - vh);
  anchors = stages.map((el, i) => {
    if (i === 0) return 0;
    if (i === stages.length - 1) return max;
    const r = el.getBoundingClientRect();
    return clamp(r.top + window.scrollY + r.height / 2 - vh / 2, 0, max);
  });
  for (let i = 1; i < anchors.length; i++) if (anchors[i] <= anchors[i - 1]) anchors[i] = anchors[i - 1] + 1;
};

// 6 stages → camera segments 0..5
const progressAt = (y) => {
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) {
      const f = smoothstep(0.08, 0.92, clamp((y - anchors[i]) / (anchors[i + 1] - anchors[i]), 0, 1));
      return i + f;
    }
  }
  return anchors.length - 1;
};

const header = $("[data-header]");
const ribbon = $("[data-ribbon-fill]");
const pageNo = $("[data-page]");
const navLinks = $$(".nav a");
const hint = $("[data-cursor-hint]");
let world = null;
let introDone = false;
let lastInfo = { canPick: false, openIndex: -1, openProgress: 0, openKind: null, u: 0 };

const isUiTarget = (el) =>
  Boolean(el?.closest("a, button, .panel, .nav, .logo-mark, .chapter-sheet, .special-sheet, .skip-link"));

const closeAll = () => {
  world?.closeBook();
  chapterSheet.hidden = true;
  chapterSheet.classList.remove("is-open", "is-readable");
  specialSheet.hidden = true;
  specialSheet.classList.remove("is-open", "is-readable");
  root.classList.remove("book-open", "special-open");
};

const markReadableSoon = (sheet) => {
  const tick = () => {
    if (!root.classList.contains("book-open") && !root.classList.contains("special-open")) return;
    if (lastInfo.openProgress > 0.55 || reduceMotion) {
      sheet.classList.add("is-readable");
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.setTimeout(() => sheet.classList.add("is-readable"), 1400);
};

const scrollToStage = (id, duration = 1.4) => {
  const i = stages.findIndex((s) => s.id === id);
  if (i < 0) return;
  if (lenis) lenis.scrollTo(anchors[i], { duration });
  else window.scrollTo({ top: anchors[i], behavior: reduceMotion ? "auto" : "smooth" });
};

const openChapter = (i) => {
  if (i < 0 || i >= CHAPTERS.length) return;
  closeAll();
  renderChapter(CHAPTERS[i]);
  world?.openBook(i);
  chapterSheet.hidden = false;
  chapterSheet.classList.add("is-open");
  root.classList.add("book-open");
  markReadableSoon(chapterSheet);
  if (lastInfo.u < 1.7 || lastInfo.u > 3.2) scrollToStage("works");
};

const openEncyclopediaUI = () => {
  closeAll();
  renderEncyclopedia();
  world?.openEncyclopedia();
  specialSheet.hidden = false;
  specialSheet.classList.add("is-open");
  root.classList.add("special-open");
  markReadableSoon(specialSheet);
  if (lastInfo.u < 2.7 || lastInfo.u > 3.4) scrollToStage("trail");
};

const onScroll = () => {
  const u = progressAt(window.scrollY);
  world?.setProgress(u);
  const last = stages.length - 1;
  if (ribbon) ribbon.style.transform = `scaleY(${clamp(u / last, 0, 1)})`;
  if (pageNo) pageNo.textContent = String(Math.max(1, Math.round((u / last) * 121))).padStart(3, "0");
  header?.classList.toggle("is-solid", window.scrollY > 40);

  let active = 0;
  for (let i = 0; i < anchors.length; i++) {
    if (window.scrollY + window.innerHeight * 0.35 >= anchors[i]) active = i;
  }
  bookmarkItems.forEach((li, i) => li.classList.toggle("is-current", i === active));
  const overlayOpen = root.classList.contains("book-open") || root.classList.contains("special-open");
  panels.forEach((p, i) => p?.classList.toggle("is-active", introDone && i === active && !overlayOpen));

  const stageId = stages[active]?.id;
  navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${stageId}`));

  if (overlayOpen) {
    const kind = lastInfo.openKind;
    if (kind === "chapter" && (u < 1.5 || u > 3.3)) closeAll();
    if (kind === "encyclopedia" && (u < 2.5 || u > 3.6)) closeAll();
  }
};

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  measure();
  onScroll();
});

$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.getAttribute("href").slice(1);
    const i = stages.findIndex((s) => s.id === id);
    if (i < 0) return;
    event.preventDefault();
    closeAll();
    if (lenis) lenis.scrollTo(anchors[i], { duration: 2.2 });
    else window.scrollTo({ top: anchors[i], behavior: reduceMotion ? "auto" : "smooth" });
  });
});

const canScroll = (el, dy) =>
  dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : dy < 0 && el.scrollTop > 0;

$$(".panel").forEach((panel) => {
  panel.addEventListener(
    "wheel",
    (e) => {
      if (canScroll(panel, e.deltaY)) e.stopPropagation();
    },
    { passive: true }
  );
});

const openPanel = () =>
  chapterSheet.classList.contains("is-readable")
    ? chapterPanel
    : specialSheet.classList.contains("is-readable")
      ? specialPanel
      : null;

// While a volume is open, wheeling anywhere reads through it before the stage moves on.
window.addEventListener(
  "wheel",
  (e) => {
    const panel = openPanel();
    if (!panel || panel.contains(e.target) || !canScroll(panel, e.deltaY)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    panel.scrollTop += e.deltaY * (e.deltaMode === 1 ? 32 : 1);
  },
  { passive: false, capture: true }
);

// Reports which item of a panel sits at its reading line so the open book can turn to it.
const readingPosition = (panel, set) => {
  const paras = $$("[data-para]", panel);
  const max = panel.scrollHeight - panel.clientHeight;
  if (!paras.length || panel.scrollTop < 4) return set(-1);
  if (panel.scrollTop >= max - 4) return set(paras.length);
  const box = panel.getBoundingClientRect();
  const readY = box.top + box.height * 0.35;
  for (let i = 0; i < paras.length; i++) {
    const r = paras[i].getBoundingClientRect();
    if (r.bottom < readY) continue;
    if (r.top > readY) return set(i, 0);
    return set(i, (readY - r.top) / Math.max(1, r.height));
  }
  set(paras.length);
};
chapterPanel.addEventListener(
  "scroll",
  () => {
    if (world?.setReading && root.classList.contains("book-open")) readingPosition(chapterPanel, world.setReading);
  },
  { passive: true }
);
specialPanel.addEventListener(
  "scroll",
  () => {
    if (world?.setEncyclopediaReading && root.classList.contains("special-open"))
      readingPosition(specialPanel, world.setEncyclopediaReading);
  },
  { passive: true }
);

$$("[data-open-book]").forEach((btn) => {
  btn.addEventListener("click", () => openChapter(Number(btn.dataset.openBook)));
});
$("[data-open-encyclopedia]")?.addEventListener("click", openEncyclopediaUI);
$("[data-chapter-close]")?.addEventListener("click", closeAll);
$("[data-special-close]")?.addEventListener("click", closeAll);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAll();
});

/* 3D picking — listen on window so overlays with pointer-events:none don't block */

const canvas = $("[data-world]");
let pointerDown = null;

window.addEventListener("pointerdown", (e) => {
  if (isUiTarget(e.target)) {
    pointerDown = null;
    return;
  }
  pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() };
});

window.addEventListener("pointerup", (e) => {
  if (!pointerDown || !world) return;
  if (isUiTarget(e.target)) {
    pointerDown = null;
    return;
  }
  const dx = e.clientX - pointerDown.x;
  const dy = e.clientY - pointerDown.y;
  const dt = performance.now() - pointerDown.t;
  pointerDown = null;
  if (dt > 550 || dx * dx + dy * dy > 140) return;

  const hit = world.pickObject?.(e.clientX, e.clientY);
  if (!hit) {
    if (lastInfo.openProgress > 0.5) closeAll();
    return;
  }
  if (lastInfo.openKind === hit.kind && lastInfo.openProgress > 0.5 && (hit.kind !== "chapter" || hit.index === lastInfo.openIndex)) {
    closeAll();
    return;
  }
  if (hit.kind === "chapter") openChapter(hit.index);
  else if (hit.kind === "encyclopedia") openEncyclopediaUI();
});

if (finePointer) {
  window.addEventListener(
    "pointermove",
    (e) => {
      world?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      if (!hint || !world || isUiTarget(e.target)) {
        if (hint) hint.hidden = true;
        root.classList.remove("is-hovering-book");
        return;
      }
      const hit = lastInfo.canPick || lastInfo.openProgress < 0.2 ? world.pickObject?.(e.clientX, e.clientY) : null;
      if (hit) {
        hint.hidden = false;
        const label = hit.kind === "chapter" ? `Open ${CHAPTERS[hit.index].title}` : "Open encyclopedia";
        hint.textContent = label;
        hint.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY + 14}px, 0)`;
        root.classList.add("is-hovering-book");
      } else {
        hint.hidden = true;
        root.classList.remove("is-hovering-book");
      }
    },
    { passive: true }
  );
}

const supportsWebGL = (() => {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
})();

const loaderBar = $("[data-loader-bar]");
const loaderCount = $("[data-loader-count]");
const setLoad = (p) => {
  if (loaderBar) loaderBar.style.transform = `scaleX(${p})`;
  if (loaderCount) loaderCount.textContent = String(Math.round(p * 121)).padStart(3, "0");
};
setLoad(0.05);

const projection = $("[data-projection]");

const buildWorld = async () => {
  if (!supportsWebGL) throw new Error("WebGL unavailable");
  const [{ createLibrary }, textures] = await Promise.all([import("./library.js?v=10"), import("./textures.js?v=10")]);
  setLoad(0.25);
  const [photo] = await Promise.all([
    textures.loadImage(AUTHOR.photo),
    Promise.race([textures.loadFonts(), new Promise((r) => setTimeout(r, 3500))]),
  ]);
  setLoad(0.55);
  await new Promise((r) => requestAnimationFrame(r));
  const compact = window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
  let lib;
  try {
    lib = await createLibrary(canvas, {
      author: AUTHOR,
      chapters: CHAPTERS,
      news: NEWS,
      photo,
      reduceMotion,
      compact,
      onProgress: (p) => setLoad(0.55 + p * 0.4),
    });
  } catch (err) {
    console.error("createLibrary failed", err);
    throw err;
  }
  setLoad(0.95);
  lib.onFrame((info) => {
    lastInfo = info;
    projection.style.setProperty("--x", `${info.name.x.toFixed(1)}px`);
    projection.style.setProperty("--y", `${info.name.y.toFixed(1)}px`);
    projection.style.setProperty("--beam", info.name.opacity.toFixed(3));
  });
  root.classList.add("has-world");
  return lib;
};

const finishIntro = () => {
  introDone = true;
  root.classList.add("is-loaded");
  lenis?.start();
  measure();
  onScroll();
};

const begin = (lib) => {
  world = lib;
  window.scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true, force: true });
  measure();
  setLoad(1);

  if (!lib) {
    root.classList.add("no-world");
    finishIntro();
    return;
  }
  lib.start();
  onScroll();

  if (!motion) {
    Object.assign(lib.intro, { cam: 1, open: 1, flip: 1, beam: 1 });
    finishIntro();
    return;
  }

  gsap.set(splitChars, { opacity: 0, yPercent: 60, scaleY: 0.2, filter: "blur(8px)" });
  gsap.set(".projection-kicker", { opacity: 0, y: 10 });
  const introTl = gsap
    .timeline({ onComplete: finishIntro })
    .to(".loader", { opacity: 0, duration: 0.9, ease: "power2.inOut" }, 0.15)
    .set(".loader", { display: "none" })
    .to(lib.intro, { cam: 1, duration: 3.4, ease: "power2.inOut" }, 0.1)
    .to(lib.intro, { open: 1, duration: 1.5, ease: "power3.inOut" }, 1.9)
    .to(lib.intro, { flip: 1, duration: 1.3, ease: "power2.inOut" }, 2.9)
    .to(lib.intro, { beam: 1, duration: 1.6, ease: "power2.out" }, 3.7)
    .to(splitChars, { opacity: 1, yPercent: 0, scaleY: 1, filter: "blur(0px)", duration: 1.1, ease: "expo.out", stagger: 0.05 }, 3.95)
    .to(".projection-kicker", { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" }, 4.3)
    .call(() => {
      introDone = true;
      onScroll();
    }, null, 4.5);

  window.setTimeout(() => {
    if (introDone) return;
    introTl.progress(1);
    Object.assign(lib.intro, { cam: 1, open: 1, flip: 1, beam: 1 });
    finishIntro();
  }, 9000);
};

buildWorld()
  .catch((err) => {
    console.warn("3D library unavailable, showing the paper edition.", err);
    return null;
  })
  .then(begin);
