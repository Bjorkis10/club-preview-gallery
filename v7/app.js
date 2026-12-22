const $ = (s) => document.querySelector(s);
const club = window.club;
const kr = (n) => `${Math.round(n).toLocaleString("sv-SE")} kr`;

document.querySelectorAll("[data-price]").forEach((node) => {
  node.textContent = kr(club[node.dataset.price]);
});

// Prisräknaren
function count() {
  const { sport, when, people } = Object.fromEntries(new FormData($("#calc")));
  const [day, time] = when.split("-");
  const price = sport === "golf" && day === "helg" ? club.golfHelg : time === "dag" ? club.dagtid : club.kvall;
  $("#each").textContent = people === "1" ? kr(price) : `${kr(price / people)} var`;
  const book = $("#calc-book");
  book.textContent = `Boka ${sport}`;
  book.href = `https://www.matchi.se/facilities/valhallpadel?sport=${sport === "golf" ? 10 : 5}`;
  $("#total").textContent = `för en timme. ${sport === "golf" ? "Simulatorn" : "Banan"} kostar ${kr(price)}.`;
}
// Padel spelas av två eller fyra, så de andra valen visas bara för golf.
const people = $("#calc").elements.people;
const all = [...people.options];
$("#calc").addEventListener("change", (event) => {
  if (event.target.name === "sport") {
    const chosen = people.value;
    const golf = event.target.value === "golf";
    people.replaceChildren(...all.filter((option) => golf || option.value % 2 === 0));
    people.value = [...people.options].some((option) => option.value === chosen) ? chosen : "4";
  }
  count();
});
people.replaceChildren(...all.filter((option) => option.value % 2 === 0));
people.value = "4";
count();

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
