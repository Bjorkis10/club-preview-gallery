const get = (id) => document.getElementById(id);
const menu = get("menu");
function toggleMenu(show) {
  get("nav").classList.toggle("show", show);
  menu.setAttribute("aria-expanded", String(show));
}
menu.onclick = () => {
  const opening = menu.getAttribute("aria-expanded") !== "true";
  toggleMenu(opening);
  if (opening) get("nav").querySelector("a").focus({ preventScroll: true });
};
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
function expandSport(hash) {
  const panel = get(hash.slice(1));
  if (panel?.tagName !== "DETAILS") return;
  document.querySelectorAll("details").forEach((el) => (el.open = el === panel));
}

window.addEventListener("hashchange", () => expandSport(location.hash));
expandSport(location.hash);
function updateHours() {
  const time = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    weekday: "long",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (type) => time.find((part) => part.type === type).value;
  const end = ["fredag", "lördag"].includes(value("weekday")) ? 20 : 23;
  const hour = Number(value("hour"));
  const open = hour >= 5 && hour < end;
  get("hours").querySelector("span").textContent = open
    ? "Öppet idag till " + end + ".00"
    : "Idag 05.00–" + end + ".00";
}
if (get("hours")) {
  updateHours();
  setInterval(updateHours, 60000);
}
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const content = window.club;
document
  .querySelectorAll("[data-field]")
  .forEach((node) => (node.textContent = content[node.dataset.field]));
const video = document.querySelector("video");
const play = get("play");
if (video && play) {
  const sync = () => {
    play.textContent = video.paused ? "▶" : "Ⅱ";
    play.setAttribute("aria-label", video.paused ? "Spela film" : "Pausa film");
  };
  video.onplay = video.onpause = sync;
  video.ontimeupdate = () => {
    document.querySelector("progress").value = video.currentTime;
    document.querySelector(".movie span").textContent = video.currentTime < 7 ? "01" : "02";
  };
  play.onclick = () => (video.paused ? video.play().catch(sync) : video.pause());
  if (!motion.matches && !navigator.connection?.saveData) video.play().catch(sync);
  motion.onchange = () => {
    if (motion.matches) video.pause();
  };
}
const shots = [...document.querySelectorAll(".photos img")];
const modal = document.querySelector("dialog");
if (shots.length && modal) {
  let current = 0;
  function show(n) {
    current = (n + shots.length) % shots.length;
    const photo = shots[current];
    modal.querySelector("img").src = photo.src;
    modal.querySelector("img").alt = photo.alt;
    modal.querySelector("span").textContent =
      current + 1 + " / " + shots.length + " · " + photo.alt;
    if (!modal.open) modal.showModal();
  }
  shots.forEach((img, n) => (img.parentElement.onclick = () => show(n)));
  get("next").onclick = () => show(current + 1);
  get("prev").onclick = () => show(current - 1);
  get("close").onclick = () => modal.close();
  modal.onkeydown = (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  };
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
}
// MATCHi dates are local Stockholm dates. Always use noon UTC for month arithmetic.
const agenda = get("agenda");
if (agenda) {
  const zone = { timeZone: "Europe/Stockholm" };
  const day = () => new Date().toLocaleDateString("sv-SE", zone);
  const month = new Date(day().slice(0, 7) + "-01T12:00:00Z");
  const events = [...content.events].sort(
    ([dateA, startA], [dateB, startB]) =>
      dateA.localeCompare(dateB) || startA.localeCompare(startB),
  );
  function render() {
    const today = day();
    const now = new Date().toLocaleTimeString("sv-SE", zone).slice(0, 5);
    if (month.toISOString().slice(0, 7) < today.slice(0, 7))
      month.setTime(Date.parse(today.slice(0, 7) + "-01T12:00:00Z"));
    const key = month.toLocaleDateString("sv-SE", zone).slice(0, 7);
    get("month").textContent = month.toLocaleDateString("sv-SE", {
      ...zone,
      month: "long",
      year: "numeric",
    });
    get("back").disabled = key <= today.slice(0, 7);
    agenda.replaceChildren();
    for (const [date, start, end, name] of events) {
      if (!date.startsWith(key) || date < today || (date === today && end <= now)) continue;
      const link = document.createElement("a");
      link.href = "https://www.matchi.se/facilities/valhallpadel#activities";
      const when = document.createElement("time");
      when.dateTime = date;
      when.textContent = date.slice(-2);
      const info = document.createElement("div");
      info.textContent = name;
      const time = document.createElement("span");
      time.textContent =
        new Date(date + "T12:00:00Z").toLocaleDateString("sv-SE", { ...zone, weekday: "long" }) +
        " · " +
        start +
        "–" +
        end;
      info.append(time);
      link.append(when, info, "↗");
      agenda.append(link);
    }
    if (!agenda.children.length)
      agenda.textContent = "Inga fler pass visas för månaden. Se hela schemat i MATCHi.";
  }
  get("forward").onclick = () => {
    month.setUTCMonth(month.getUTCMonth() + 1);
    render();
  };
  get("back").onclick = () => {
    month.setUTCMonth(month.getUTCMonth() - 1);
    render();
  };
  render();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });
}
if (!motion.matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (items) =>
      items.forEach((item) => {
        if (item.isIntersecting) {
          item.target.animate(
            [
              { opacity: 0, transform: "translateY(25px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 780, easing: "cubic-bezier(.2,.7,.25,1)" },
          );
          observer.unobserve(item.target);
        }
      }),
    { rootMargin: "0px 0px 30px" },
  );
  document
    .querySelectorAll(".block h2,.tile,.photos button")
    .forEach((node) => observer.observe(node));
}
