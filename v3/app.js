const $ = (s) => document.querySelector(s);
const matchi = "https://www.matchi.se/facilities/valhallpadel";
const sportId = { padel: 5, golf: 10 };
const club = window.club;

document.querySelectorAll("[data-field]").forEach((node) => {
  if (club[node.dataset.field]) node.textContent = club[node.dataset.field];
});

// Alla datum räknas i svensk tid, oberoende av besökarens tidszon.
function stockholm() {
  const [date, time] = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" }).split(" ");
  return { date, time: time.slice(0, 5) };
}
const atNoon = (date) => new Date(date + "T12:00:00Z");
const addDays = (date, n) => new Date(atNoon(date).getTime() + n * 864e5).toISOString().slice(0, 10);
const format = (date, options) => atNoon(date).toLocaleDateString("sv-SE", { timeZone: "UTC", ...options });

// Helgtiderna är inte bekräftade av hallen, så de visas aldrig som säkra.
function holiday(date) {
  const [year, month, day] = date.split("-").map(Number);
  const fixed = {
    "01-01": "Nyårsdagen", "01-05": "Trettondagsafton", "01-06": "Trettondagen", "04-30": "Valborg",
    "05-01": "Första maj", "06-06": "Nationaldagen", "12-24": "Julafton", "12-25": "Juldagen",
    "12-26": "Annandag jul", "12-31": "Nyårsafton",
  };
  if (fixed[date.slice(5)]) return fixed[date.slice(5)];
  const weekday = atNoon(date).getUTCDay();
  if (month === 6 && weekday === 5 && day >= 19 && day <= 25) return "Midsommarafton";
  if (month === 6 && weekday === 6 && day >= 20 && day <= 26) return "Midsommardagen";
  if (weekday === 6 && ((month === 10 && day === 31) || (month === 11 && day <= 6))) return "Alla helgons dag";
  // Påskdagen enligt Meeus/Jones/Butcher.
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const easter = Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1, 12);
  return {
    "-3": "Skärtorsdagen", "-2": "Långfredagen", "-1": "Påskafton", 0: "Påskdagen", 1: "Annandag påsk",
    39: "Kristi himmelsfärdsdag", 48: "Pingstafton", 49: "Pingstdagen",
  }[Math.round((atNoon(date) - easter) / 864e5)];
}
const closes = (date) => ([5, 6].includes(atNoon(date).getUTCDay()) ? 20 : 23);

function statusText(date) {
  const now = stockholm();
  const name = holiday(date);
  if (name) return `${name}. Öppettiderna kan avvika, tiderna du kan boka står i MATCHi.`;
  const end = closes(date);
  if (date !== now.date) {
    const day = format(date, { weekday: "long", day: "numeric", month: "long" });
    return `${day[0].toUpperCase() + day.slice(1)}: öppet 05–${end}`;
  }
  const hour = Number(now.time.slice(0, 2));
  if (hour < 5) return "Stängt nu, öppnar 05";
  return hour < end ? `Öppet nu, stänger ${end}` : "Stängt för i dag, välj en annan dag";
}

const picked = (name) => $(`[name=${name}]:checked`).value;
let shownDate;

function buildDays() {
  const { date: today } = stockholm();
  if (today === shownDate) return;
  shownDate = today;
  $("#days").querySelectorAll("label").forEach((label) => label.remove());
  // MATCHi tar emot bokningar högst 14 dagar framåt.
  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "day", value: date });
    input.checked = i === 0;
    input.setAttribute("aria-label", format(date, { weekday: "long", day: "numeric", month: "long" }));
    const face = document.createElement("span");
    const number = document.createElement("b");
    number.textContent = Number(date.slice(-2));
    face.append(i === 0 ? "I dag" : format(date, { weekday: "short" }).replace(".", ""), number);
    label.append(input, face);
    $("#days").append(label);
  }
}

function sync() {
  const date = picked("day");
  const sport = picked("sport");
  const link = (id) => `${matchi}?date=${date}&sport=${sportId[id]}`;
  document.querySelectorAll("[data-book]").forEach((a) => (a.href = link(a.dataset.book)));
  $("#go").href = link(sport);
  $("#go").textContent = `Se lediga ${sport}tider`;
  const text = statusText(date);
  if ($("#status").textContent !== text) $("#status").textContent = text;
}

let shownPasses;
function agenda() {
  const now = stockholm();
  const upcoming = club.events
    .filter(([date, , end]) => date > now.date || (date === now.date && end > now.time))
    .sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]))
    .slice(0, 4);
  // Rita bara om när listan ändrats, annars tappar den som tabbat hit sin plats.
  if (JSON.stringify(upcoming) === shownPasses) return;
  shownPasses = JSON.stringify(upcoming);
  if (!upcoming.length) {
    $("#agenda").innerHTML = "<li>Inga pass är inlagda här just nu. Hela schemat finns i MATCHi.</li>";
    return;
  }
  $("#agenda").replaceChildren(
    ...upcoming.map(([date, start, end, name]) => {
      const item = document.createElement("li");
      const link = Object.assign(document.createElement("a"), { href: matchi + "#activities" });
      const when = Object.assign(document.createElement("time"), { dateTime: date });
      when.textContent = format(date, { day: "numeric", month: "short" }).replace(".", "");
      const [heading, ...details] = name.split(" · ");
      const title = document.createElement("strong");
      title.textContent = heading;
      const info = document.createElement("span");
      info.textContent = [`${format(date, { weekday: "long" })} ${start}–${end}`, ...details]
        .join(", ")
        .replace("Nivå ", "nivå\u00a0")
        .replaceAll("–", "\u2060–\u2060");
      link.append(when, title, info);
      item.append(link);
      return item;
    }),
  );
}

// Low och Prime, [timmar, är Low]. Samma tider som i texten bredvid.
const weekday = [[11, 1], [6, 0], [1, 1]];
const week = { Mån: weekday, Tis: weekday, Ons: weekday, Tor: weekday, Fre: [[7, 1], [8, 0]], Lör: [[15, 0]], Sön: [[18, 0]] };
$("#week").innerHTML =
  Object.entries(week)
    .map(([day, parts]) => `<b>${day}</b>${parts.map(([hours, low]) => `<i style="grid-column:span ${hours}"${low ? ' class="low"' : ""}></i>`).join("")}`)
    .join("") + '<small style="grid-column:2">05</small><small style="grid-column:9">12</small><small style="grid-column:13">16</small><small style="grid-column:17">20</small><small style="grid-column:19;justify-self:end">23</small>';

buildDays();
sync();
agenda();
$("#picker").hidden = false;
$("#plain").remove();
$("#picker").addEventListener("change", sync);
$("#picker").addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("pageshow", sync);
const refresh = () => {
  buildDays();
  sync();
  agenda();
};
setInterval(refresh, 60000);
document.addEventListener("visibilitychange", () => document.hidden || refresh());

// Snabbknapparna visas när bokningsraden är passerad, men inte där de stör företagsförfrågan.
const covered = new Set([$("#boka")]);
$("#quick").classList.toggle("off", scrollY < 200);
const quick = new IntersectionObserver((entries) => {
  entries.forEach((e) => covered[e.isIntersecting ? "add" : "delete"](e.target));
  $("#quick").classList.toggle("off", covered.size > 0 || scrollY < 200);
});
quick.observe($("#boka"));
quick.observe($("#foretag"));

// Bollbanorna ritas när skissen syns. Utan rörelse visas de färdiga.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const draw = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("play");
        draw.unobserve(e.target);
      }),
    { threshold: 0.35 },
  );
  document.querySelectorAll("[data-draw]").forEach((svg) => draw.observe(svg));
}
