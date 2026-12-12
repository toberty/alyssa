import { AUTHOR, CHAPTERS } from "./content.js";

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
$("[data-socials]").innerHTML = AUTHOR.socials.map((s) => `<li><a href="${esc(s.href)}">${esc(s.label)}</a></li>`).join("");
$("[data-year]").textContent = String(new Date().getFullYear());
$("[data-toc]").innerHTML = CHAPTERS.map(
  (ch, i) => `<li><a href="#chapter-${i + 1}"><span>${ch.numeral}</span> ${esc(ch.title)}</a></li>`
).join("");

$("[data-chapters]").innerHTML = CHAPTERS.map(
  (ch, i) => `
  <section class="stage stage--chapter" id="chapter-${i + 1}" data-stage data-label="${ch.numeral}" aria-labelledby="chapter-title-${i}">
    <article class="panel panel--chapter" style="--accent: ${ch.accent}">
      <p class="eyebrow">Chapter ${ch.numeral} · ${esc(ch.year)}</p>
      <h2 class="panel-title" id="chapter-title-${i}">${esc(ch.title)}</h2>
      <p class="panel-sub">${esc(ch.subtitle)}</p>
      <dl class="meta">
        <div><dt>Role</dt><dd>${esc(ch.role)}</dd></div>
        <div><dt>Medium</dt><dd>${esc(ch.medium)}</dd></div>
      </dl>
      <p class="panel-body">${esc(ch.description[0])}</p>
      <ul class="tags">${ch.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <a class="text-link" href="${esc(ch.link)}">Read the full chapter <span aria-hidden="true">→</span></a>
    </article>
  </section>`
).join("");

const stages = $$("[data-stage]");
$("[data-bookmark-list]").innerHTML = stages.map((s) => `<li>${esc(s.dataset.label)}</li>`).join("");
const bookmarkItems = $$("[data-bookmark-list] li");
const panels = stages.map((s) => $(".panel", s));

/* Split the projected name into letters */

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

/* Smooth scroll */

let lenis = null;
if (motion && Lenis) {
  lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.85 });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

/* Scroll → story progress */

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

// Each stage holds still around its anchor so there's time to read.
const progressAt = (y) => {
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) {
      const f = clamp((y - anchors[i]) / (anchors[i + 1] - anchors[i]), 0, 1);
      return i + smoothstep(0.1, 0.9, f);
    }
  }
  return anchors.length - 1;
};

const header = $("[data-header]");
const ribbon = $("[data-ribbon-fill]");
const pageNo = $("[data-page]");
const navLinks = $$(".nav a");
let world = null;
let introDone = false;

const onScroll = () => {
  const u = progressAt(window.scrollY);
  world?.setProgress(u);
  const last = stages.length - 1;
  if (ribbon) ribbon.style.transform = `scaleY(${u / last})`;
  if (pageNo) pageNo.textContent = String(Math.max(1, Math.round((u / last) * 121))).padStart(3, "0");
  header?.classList.toggle("is-solid", window.scrollY > 40);
  const active = Math.round(u);
  bookmarkItems.forEach((li, i) => li.classList.toggle("is-current", i === active));
  panels.forEach((p, i) => p?.classList.toggle("is-active", introDone && Math.abs(u - i) < 0.32));
  const stageId = stages[active]?.id;
  const group = stageId?.startsWith("chapter") ? "works" : stageId;
  navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${group}`));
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
    if (lenis) lenis.scrollTo(anchors[i], { duration: 2.4 });
    else window.scrollTo({ top: anchors[i], behavior: reduceMotion ? "auto" : "smooth" });
  });
});

/* The library */

const canvas = $("[data-world]");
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
  const [{ createLibrary }, textures] = await Promise.all([import("./library.js"), import("./textures.js")]);
  setLoad(0.25);
  const [photo] = await Promise.all([
    textures.loadImage(AUTHOR.photo),
    Promise.race([textures.loadFonts(), new Promise((r) => setTimeout(r, 3500))]),
  ]);
  setLoad(0.55);
  await new Promise((r) => requestAnimationFrame(r));
  const lib = createLibrary(canvas, {
    author: AUTHOR,
    chapters: CHAPTERS,
    photo,
    reduceMotion,
    compact: window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4,
  });
  setLoad(0.95);
  lib.onFrame(({ name }) => {
    projection.style.setProperty("--x", `${name.x.toFixed(1)}px`);
    projection.style.setProperty("--y", `${name.y.toFixed(1)}px`);
    projection.style.setProperty("--beam", name.opacity.toFixed(3));
  });
  root.classList.add("has-world");
  return lib;
};

if (finePointer) {
  window.addEventListener(
    "pointermove",
    (e) => world?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1)),
    { passive: true }
  );
}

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
  gsap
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
};

buildWorld()
  .catch((err) => {
    console.warn("3D library unavailable, showing the paper edition.", err);
    return null;
  })
  .then(begin);
