const $ = (s) => document.querySelector(s);

// Priserna kommer från content.js. data-share är priset delat på fyra.
document.querySelectorAll("[data-price], [data-share]").forEach((node) => {
  const { price, share } = node.dataset;
  node.textContent = (window.club[price || share] / (share ? 4 : 1)).toLocaleString("sv-SE");
});

// Stäng bokningsvalet med Escape eller när man går vidare.
const booking = $(".booking");
const leave = (event) => {
  if (!booking.contains(event.target)) booking.open = false;
};
document.addEventListener("click", leave);
document.addEventListener("focusin", leave);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !booking.open) return;
  booking.open = false;
  booking.querySelector("summary").focus();
});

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
const court = $("#court");
const shot = $("#shot");
const ball = $("#ball");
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
  $("#mover").setAttribute("cx", x);
  $("#mover").setAttribute("cy", y);
  const mark = $("#bounce");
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

// Visa serven en gång när banan syns, om besökaren inte redan har valt ett steg.
const seen = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    show(1);
  },
  { threshold: 0.9 },
);
seen.observe(court);
buttons.forEach((button, i) =>
  button.addEventListener("click", () => {
    seen.disconnect();
    show(i);
  }),
);
