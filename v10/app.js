const select = selector => document.querySelector(selector);
const format = value => value.toLocaleString("sv-SE");

for (const el of document.querySelectorAll("[data-price], [data-share]")) {
  const { price, share } = el.dataset;
  el.textContent = format(window.club[price || share] / (share ? 4 : 1));
}

function disclosure(trigger, panel) {
  const button = select(trigger);
  const target = select(panel);
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  function setOpen(open) {
    button.setAttribute("aria-expanded", String(open));
    target.classList.toggle("open", open);
    if (panel !== "#nav") target.hidden = !open;
  }
  button.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("click", event => {
    if (!button.contains(event.target) && isOpen()) setOpen(false);
  });
  document.addEventListener("focusin", event => {
    if (isOpen() && !button.contains(event.target) && !target.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
}
disclosure("#menu", "#nav");
disclosure(".book", "#choices");

const photos = [...document.querySelectorAll(".photos img")];
const captions = ["Padel · Exempelbild", "Simulatorgolf · Exempelbild", "Bana 5 · Valhall Padel"];
let index = 0;
function advance(step) {
  index = (index + step + photos.length) % photos.length;
  photos.forEach((photo, i) => {
    photo.classList.toggle("active", i === index);
    photo.setAttribute("aria-hidden", String(i !== index));
  });
  select(".hero").classList.toggle("other", index !== 0);
  select("#caption").textContent = captions[index];
}
select(".controls button:first-of-type").addEventListener("click", () => advance(-1));
select(".controls button:last-of-type").addEventListener("click", () => advance(1));

// Banan: varje steg visar ett slag. Punkterna i "bounce" är studsar i golvet.
const steps = [
  { label: "En padelbana sedd uppifrån, med nät i mitten och fyra spelare, två på varje sida." },
  {
    label: "Serven går snett över nätet och studsar i rutan mittemot.",
    path: "M172 392L745 165L892 128",
    bounce: [745, 165],
  },
  {
    label: "Bollen studsar i golvet, sedan i glasväggen, och spelaren slår tillbaka den.",
    path: "M432 172L860 400L1012 480L900 512L300 250",
    bounce: [860, 400],
    mover: [872, 470],
  },
  { label: "Ställningen 30–15 visas på banan." },
];
const court = select("#court");
const shot = select("#shot");
const ball = select("#ball");
const buttons = [...document.querySelectorAll("#steps button")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let frame;

function show(index) {
  const step = steps[index];
  cancelAnimationFrame(frame);
  court.dataset.step = index;
  court.setAttribute("aria-label", step.label);
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  const [x, y] = step.mover || [700, 410];
  select("#mover").setAttribute("cx", x);
  select("#mover").setAttribute("cy", y);
  const mark = select("#bounce");
  mark.classList.remove("on");
  shot.setAttribute("d", step.path || "");
  if (!step.path) {
    ball.setAttribute("cx", 172);
    ball.setAttribute("cy", 392);
    return;
  }
  mark.setAttribute("transform", `translate(${step.bounce})`);
  const length = shot.getTotalLength();
  const start = shot.getPointAtLength(0);
  const bounceAt = Math.hypot(step.bounce[0] - start.x, step.bounce[1] - start.y);
  const draw = (at) => {
    const point = shot.getPointAtLength(at);
    ball.setAttribute("cx", point.x);
    ball.setAttribute("cy", point.y);
    shot.style.strokeDasharray = `${at} ${length}`;
    mark.classList.toggle("on", at >= bounceAt);
  };
  if (calm.matches) return draw(length);
  const began = performance.now();
  const tick = (now) => {
    const at = Math.min(length, Math.max(0, now - began) * 0.62);
    draw(at);
    if (at < length) frame = requestAnimationFrame(tick);
  };
  draw(0);
  frame = requestAnimationFrame(tick);
}


const notes = [...document.querySelectorAll("#explanation p")];
const lesson = select(".lesson");
buttons.forEach((button, i) => button.addEventListener("click", () => {
  notes.forEach((note, j) => note.hidden = i !== j);
  // Håll både banan och valen i bild innan slaget börjar.
  const rect = lesson.getBoundingClientRect();
  const top = Math.max(0, select("header").getBoundingClientRect().bottom);
  if (rect.top < top || rect.bottom > innerHeight) {
    window.scrollBy({top: rect.top - Math.max(top, (innerHeight - rect.height + top) / 2), behavior: "instant"});
  }
  show(i);
}));
