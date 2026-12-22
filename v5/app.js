const $ = (s) => document.querySelector(s);
const matchi = "https://www.matchi.se/facilities/valhallpadel";
const sportId = { padel: 5, golf: 10 };
const club = window.club;

document.querySelectorAll("[data-field]").forEach((node) => {
  if (club[node.dataset.field]) node.textContent = club[node.dataset.field];
});

// Alla datum och klockslag räknas i svensk tid (Europe/Stockholm).
function stockholm() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const val = (type) => parts.find((p) => p.type === type).value;
  return {
    date: `${val("year")}-${val("month")}-${val("day")}`,
    time: `${val("hour")}:${val("minute")}`,
  };
}

const atNoon = (date) => new Date(date + "T12:00:00Z");
const addDays = (date, n) => new Date(atNoon(date).getTime() + n * 864e5).toISOString().slice(0, 10);
const format = (date, options) => atNoon(date).toLocaleDateString("sv-SE", { timeZone: "UTC", ...options });

// Helgtider är inte bekräftade av hallen, så visa aldrig "Öppet" på svenska helgdagar.
function holiday(date) {
  const [year, month, day] = date.split("-").map(Number);
  const fixed = {
    "01-01": "Nyårsdagen",
    "01-05": "Trettondagsafton",
    "01-06": "Trettondagen",
    "04-30": "Valborg",
    "05-01": "Första maj",
    "06-06": "Nationaldagen",
    "12-24": "Julafton",
    "12-25": "Juldagen",
    "12-26": "Annandag jul",
    "12-31": "Nyårsafton",
  };
  if (fixed[date.slice(5)]) return fixed[date.slice(5)];
  const weekday = atNoon(date).getUTCDay();
  if (month === 6 && weekday === 5 && day >= 19 && day <= 25) return "Midsommarafton";
  if (month === 6 && weekday === 6 && day >= 20 && day <= 26) return "Midsommardagen";
  if (weekday === 6 && ((month === 10 && day === 31) || (month === 11 && day <= 6))) return "Alla helgons dag";
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const easter = Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1, 12);
  return {
    "-3": "Skärtorsdagen",
    "-2": "Långfredagen",
    "-1": "Påskafton",
    0: "Påskdagen",
    1: "Annandag påsk",
    39: "Kristi himmelsfärdsdag",
    48: "Pingstafton",
    49: "Pingstdagen",
  }[Math.round((atNoon(date) - easter) / 864e5)];
}

const closes = (date) => ([5, 6].includes(atNoon(date).getUTCDay()) ? 20 : 23);

function statusText(date) {
  const now = stockholm();
  const name = holiday(date);
  if (name) return `${name}: öppettiderna kan avvika. Lediga tider visas i MATCHi.`;
  const end = closes(date);
  if (date !== now.date) {
    const day = format(date, { weekday: "long", day: "numeric", month: "long" });
    return `${day[0].toUpperCase() + day.slice(1)}: öppet 05–${end}`;
  }
  const hour = Number(now.time.slice(0, 2));
  if (hour < 5) return "Stängt nu, öppnar 05.00";
  return hour < end ? `Öppet nu, stänger ${end}.00` : "Stängt för i dag, välj en annan dag";
}

// Padel har samma prisgräns alla dagar. Golf har högre pris på helger, vardagsgränsen är obekräftad.
function priceText(sport, date) {
  if (sport === "padel") return `${club.p0low} till kl. 16, sedan ${club.p0high}`;
  const weekend = [0, 6].includes(atNoon(date).getUTCDay());
  return weekend ? `${club.p2high} hela dagen` : `${club.p2}, se priset i MATCHi`;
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
    const dayNum = Number(date.slice(-2));
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "day", value: date });
    input.checked = i === 0;
    input.setAttribute("aria-label", format(date, { weekday: "long", day: "numeric", month: "long" }));
    const face = document.createElement("span");
    const top = document.createTextNode(i === 0 ? "I dag" : format(date, { weekday: "short" }).replace(".", ""));
    const number = document.createElement("b");
    number.textContent = dayNum;
    face.append(top, number);
    if (i === 0 || dayNum === 1) {
      const month = document.createElement("i");
      month.textContent = format(date, { month: "short" }).replace(".", "");
      face.append(month);
    }
    label.append(input, face);
    $("#days").append(label);
  }
  updateDayNav();
}

function updateDayNav() {
  const days = $("#days");
  const wrap = $("#days-wrap");
  const prev = $("#days-prev");
  const next = $("#days-next");
  if (!days || !wrap) return;
  const maxScroll = Math.max(0, days.scrollWidth - days.clientWidth);
  const overflows = maxScroll > 4;
  prev.hidden = !overflows;
  next.hidden = !overflows;
  if (!overflows) {
    wrap.dataset.moreLeft = "false";
    wrap.dataset.moreRight = "false";
    return;
  }
  const left = days.scrollLeft > 4;
  const right = days.scrollLeft < maxScroll - 4;
  wrap.dataset.moreLeft = String(left);
  wrap.dataset.moreRight = String(right);
  prev.disabled = !left;
  next.disabled = !right;
}

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

$("#days")?.addEventListener("scroll", updateDayNav, { passive: true });
window.addEventListener("resize", updateDayNav);
$("#days-prev")?.addEventListener("click", () => {
  $("#days").scrollBy({ left: -210, behavior: reducedMotion() ? "auto" : "smooth" });
});
$("#days-next")?.addEventListener("click", () => {
  $("#days").scrollBy({ left: 210, behavior: reducedMotion() ? "auto" : "smooth" });
});

function setText(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}

function sync() {
  const { date: today } = stockholm();
  const date = picked("day");
  const sport = picked("sport");
  const isToday = date === today;
  const shortDate = format(date, { day: "numeric", month: "short" }).replace(".", "");
  const link = (id) => `${matchi}?date=${date}&sport=${sportId[id]}`;

  document.querySelectorAll("[data-book]").forEach((a) => {
    a.href = link(a.dataset.book);
    const base = a.dataset.book === "padel" ? "Boka padel" : "Boka golf";
    setText(a.querySelector("span"), isToday ? base : `${base} · ${shortDate}`);
  });

  const go = $("#go");
  go.href = link(sport);
  const goLabel = isToday ? `Se ${sport}tider i dag` : `Se ${sport}tider ${shortDate}`;
  setText(go.querySelector("span"), goLabel);

  const peek = priceText(sport, date);
  setText($("#price-peek"), peek);
  setText($("#status"), statusText(date));
}

let shownPasses;
function agenda() {
  const now = stockholm();
  const upcoming = club.events
    .filter(([date, , end]) => date > now.date || (date === now.date && end > now.time))
    .sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]))
    .slice(0, 6);
  if (JSON.stringify(upcoming) === shownPasses) return;
  shownPasses = JSON.stringify(upcoming);
  if (!upcoming.length) {
    $("#agenda").innerHTML = '<li class="empty">Inga pass är inlagda här just nu. Hela schemat finns i MATCHi.</li>';
    return;
  }
  const arrow = $("#ic-out");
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
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "ic");
      svg.setAttribute("aria-hidden", "true");
      if (arrow) {
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        use.setAttribute("href", "#ic-out");
        svg.append(use);
      }
      link.append(when, title, info, svg);
      item.append(link);
      return item;
    }),
  );
}

// Low och Prime, [timmar, är Low].
const weekday = [[11, 1], [6, 0], [1, 1]];
const week = {
  Mån: weekday,
  Tis: weekday,
  Ons: weekday,
  Tor: weekday,
  Fre: [[7, 1], [8, 0]],
  Lör: [[15, 0]],
  Sön: [[18, 0]],
};
$("#week").innerHTML =
  Object.entries(week)
    .map(
      ([day, parts]) =>
        `<b>${day}</b>${parts.map(([hours, low]) => `<i style="grid-column:span ${hours}"${low ? ' class="low"' : ""}></i>`).join("")}`,
    )
    .join("") +
  '<small style="grid-column:2">05</small><small style="grid-column:9">12</small><small style="grid-column:13">16</small><small style="grid-column:17">20</small><small style="grid-column:19;justify-self:end">23</small>';

buildDays();
sync();
agenda();
$("#picker").hidden = false;
$("#plain")?.remove();
requestAnimationFrame(updateDayNav);

$("#picker").addEventListener("change", sync);
$("#picker").addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("pageshow", () => {
  sync();
  updateDayNav();
});

const refresh = () => {
  buildDays();
  sync();
  agenda();
};
setInterval(refresh, 60000);
document.addEventListener("visibilitychange", () => document.hidden || refresh());

// Mobilens snabbokning göms när bokningsraden, företagsblocket eller sidfoten syns.
const covered = new Set([$("#boka")]);
const quick = new IntersectionObserver((entries) => {
  entries.forEach((e) => covered[e.isIntersecting ? "add" : "delete"](e.target));
  $("#quick").classList.toggle("off", covered.size > 0 || scrollY < 200);
});
quick.observe($("#boka"));
quick.observe($("#foretag"));
quick.observe($("#hitta"));

// Takritningen spelas en gång när den syns.
const drawing = $("[data-draw]");
if (drawing && !reducedMotion()) {
  const draw = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      drawing.classList.add("play");
      draw.disconnect();
    },
    { threshold: 0.35 },
  );
  draw.observe(drawing);
}

// Kopiera mejladress vid företagsförfrågan.
let copyTimer;
$("#copy-mail")?.addEventListener("click", async () => {
  const email = $("#copy-mail").dataset.copy;
  try {
    await navigator.clipboard.writeText(email);
    setText($("#copy-status"), "Kopierad");
  } catch {
    setText($("#copy-status"), email);
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => setText($("#copy-status"), ""), 2500);
});
