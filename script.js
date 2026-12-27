// Phone menu
const menu = document.querySelector(".menu"), nav = document.getElementById("nav");
const open = (on) => { nav.classList.toggle("open", on); menu.setAttribute("aria-expanded", on); };
menu.addEventListener("click", () => open(!nav.classList.contains("open")));
nav.addEventListener("click", () => open(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { open(false); menu.focus(); } });

// Mark the section being read
const links = [...nav.querySelectorAll("a")];
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    if (isIntersecting) for (const a of links) a.hash === "#" + target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}, { rootMargin: "-40% 0px -55%" });
document.querySelectorAll("section[id], footer[id]").forEach((s) => seen.observe(s));

// Small project illustrations
const bars = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");
document.querySelector(".ticks").innerHTML = bars(30, (i) => `<i${i > 17 && i < 21 ? ' class="bad"' : ""}></i>`);

// Achievements slider: moves on every 4 seconds and starts again after the last one
const slides = document.querySelector(".slides"), [pause, back, next] = document.querySelectorAll(".arrows button");
const still = matchMedia("(prefers-reduced-motion:reduce)").matches, canHover = matchMedia("(hover:hover)").matches;
let playing = !still, onScreen = false, touched = 0;
const go = (left) => slides.scrollTo({ left, behavior: still ? "auto" : "smooth" });
const step = (way) => { // the photos have different widths, so look up where the next one starts
  const starts = [...slides.children].map((f) => f.offsetLeft - slides.children[0].offsetLeft), now = slides.scrollLeft;
  go(way > 0 ? starts.find((x) => x > now + 4) ?? now : starts.findLast((x) => x < now - 4) ?? 0);
};
const atEnd = () => slides.scrollLeft + slides.clientWidth > slides.scrollWidth - 4;
const ends = () => { back.disabled = slides.scrollLeft < 4; next.disabled = atEnd(); };
const show = () => { pause.classList.toggle("off", !playing); pause.setAttribute("aria-label", playing ? "Pause the slideshow" : "Play the slideshow"); };
pause.addEventListener("click", () => { playing = !playing; touched = 0; show(); });
back.addEventListener("click", () => { touched = Date.now(); step(-1); });
next.addEventListener("click", () => { touched = Date.now(); step(1); });
slides.addEventListener("keydown", (e) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way) { e.preventDefault(); step(way); } });
for (const kind of ["touchmove", "wheel"]) slides.addEventListener(kind, () => (touched = Date.now()), { passive: true });
slides.addEventListener("scroll", ends, { passive: true });
new ResizeObserver(ends).observe(slides);
new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.4 }).observe(slides);
setInterval(() => {
  // wait while someone is looking closely: mouse over a photo, keyboard on the slider, or just moved it by hand
  const busy = (canHover && slides.matches(":hover")) || slides.matches(":focus-visible") || Date.now() - touched < 6000;
  if (playing && onScreen && !document.hidden && !busy) atEnd() ? go(0) : step(1);
}, 4000);
show();

// Certificates: a pile on a table. Throw the top one to the bottom, or pull one out by its name
const names = [...document.querySelectorAll(".certificates li a")], deck = document.querySelector(".deck"), viewer = document.querySelector("dialog");
const cards = names.map((a) => a.querySelector("img"));
const LEAN = [-2, 5, -7, 3, -4, 7, -5, 4]; // degrees, so that the pile looks hand-made
let pile = cards.map((_, i) => i); // the first is on top
deck.append(...cards);
const lay = () => {
  pile.forEach((n, place) => {
    const card = cards[n], lean = place ? LEAN[n % LEAN.length] : 0;
    card.style.zIndex = cards.length - place;
    card.style.transform = `translate(${Math.min(place, 4) * (place % 2 ? 1.6 : -1.6)}%, ${Math.min(place, 4) * -1.8}%) rotate(${lean}deg)`;
    card.style.opacity = place > 4 ? 0 : 1;
    card.classList.toggle("top", !place);
    place ? names[n].removeAttribute("aria-current") : names[n].setAttribute("aria-current", "true");
  });
};
const slide = (card, x, then) => {
  if (still) return then();
  card.style.opacity = 1;
  card.style.transform = `translate(${x}%, -4%) rotate(${x / 9}deg)`;
  setTimeout(then, 260);
};
const bury = (way = 1) => { const [n] = pile; slide(cards[n], way * 95, () => { if (pile[0] === n) pile.push(pile.shift()); lay(); }); };
const pull = (n) => slide(cards[n], 95, () => { pile = [n, ...pile.filter((m) => m !== n)]; lay(); });
const view = (src, alt, text, resume = false) => {
  const image = viewer.querySelector("img");
  viewer.classList.toggle("resume", resume);
  image.src = src;
  image.alt = alt;
  viewer.querySelector("p").textContent = text;
  viewer.showModal();
};
const enlarge = () => {
  const name = names[pile[0]].querySelector("b").textContent;
  view(names[pile[0]].href, "Certificate: " + name, name);
};
document.querySelectorAll("[data-resume]").forEach((a) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  view("img/resume.webp", "Resume of Mohammed Imad", "", true);
}));
names.forEach((a, n) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  if (pile[0] === n) return enlarge();
  deck.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  pull(n);
}));
document.querySelector(".pile p").addEventListener("click", ({ target }) => { if (target.dataset.do === "next") bury(); if (target.dataset.do === "open") enlarge(); });
let from = null;
deck.addEventListener("pointerdown", (e) => {
  if (e.target !== cards[pile[0]] || e.button) return;
  from = { x: e.clientX, y: e.clientY };
  e.target.setPointerCapture(e.pointerId);
});
deck.addEventListener("pointermove", (e) => {
  if (!from) return;
  const x = e.clientX - from.x, card = cards[pile[0]];
  card.classList.add("held");
  card.style.transform = `translate(${x}px, ${(e.clientY - from.y) / 3}px) rotate(${x / 28}deg)`;
});
const release = (e) => {
  if (!from) return;
  const x = e.clientX - from.x, moved = Math.hypot(x, e.clientY - from.y);
  from = null;
  cards[pile[0]].classList.remove("held");
  if (e.type === "pointerup" && moved < 6) { lay(); enlarge(); }
  else if (e.type === "pointerup" && Math.abs(x) > 70) bury(Math.sign(x));
  else lay();
};
deck.addEventListener("pointerup", release);
deck.addEventListener("pointercancel", release);
viewer.addEventListener("click", (e) => { if (e.target === viewer || e.target.closest("button")) viewer.close(); });
lay();
