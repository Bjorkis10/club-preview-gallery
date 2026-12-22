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
    target.hidden = !open;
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
