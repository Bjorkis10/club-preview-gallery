const $ = (s) => document.querySelector(s);
const matchi = "https://www.matchi.se/facilities/valhallpadel";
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

const OPENS = 5;
const PRICE_CHANGE = 16;
const isWeekend = (date) => [0, 6].includes(atNoon(date).getUTCDay());
const hours = (time) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60;
const clock = (time) => time.replace(":", ".").replace(/^0/, "");
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

function statusText(now) {
  const name = holiday(now.date);
  if (name) return `${name}. Andra öppettider kan gälla, se MATCHi.`;
  const end = closes(now.date);
  const hour = hours(now.time);
  if (hour < OPENS) return "Stängt just nu. Vi öppnar kl. 5.";
  if (hour >= end) return `Stängt för i dag.${holiday(addDays(now.date, 1)) ? "" : " Vi öppnar kl. 5 i morgon."}`;
  return `Öppet nu, till kl. ${end} i kväll.`;
}

function priceBlock(kind, length, price) {
  const block = el("i", kind);
  block.style.setProperty("--h", length);
  // För smala block får bara färgen, priset står i radens etikett och i prislistan.
  if (price && length >= 2) {
    const [amount, unit] = price.split(" ");
    block.append(amount, el("span", "kr", ` ${unit}`));
  }
  return block;
}

const sport = () => $("[name=sport]:checked").value;
const prices = () =>
  sport() === "padel" ? [club.p0low, club.p0high] : [club.p2low, club.p2high];

// Timmar till lägre och högre pris, från och med nu om det är i dag.
function split(date, now) {
  const from = date === now.date ? Math.max(OPENS, hours(now.time)) : OPENS;
  const end = closes(date);
  const change = sport() === "golf" && isWeekend(date) ? OPENS : PRICE_CHANGE;
  return {
    gone: from - OPENS,
    low: Math.max(0, change - from),
    high: end - Math.max(change, from),
    shut: 23 - end,
  };
}

function fill(row, date, now) {
  const [low, high] = prices();
  const name = holiday(date);
  const link = row.querySelector("a");
  const day = format(date, { weekday: "long", day: "numeric", month: "long" });
  link.href = `${matchi}?date=${date}&sport=${sport() === "padel" ? 5 : 10}`;
  const bar = row.querySelector(".bar");
  if (name) {
    link.setAttribute("aria-label", `Boka ${sport()} ${day}, ${name}. Se tiderna i MATCHi`);
    const unsure = el("i", "unsure", `${name}, tider i MATCHi`);
    unsure.style.setProperty("--h", 18);
    bar.replaceChildren(unsure);
    return;
  }
  const part = split(date, now);
  const cost = [part.low && `${low} per timme till kl. 16`, part.high && (part.low ? `sedan ${high}` : `${high} per timme`)];
  link.setAttribute("aria-label", `Boka ${sport()} ${day}, öppet till kl. ${closes(date)}, ${cost.filter(Boolean).join(", ")}`);
  const blocks = [
    priceBlock("gone", part.gone, ""),
    priceBlock("low", part.low, low),
    priceBlock("high", part.high, high),
    priceBlock("shut", part.shut, ""),
  ];
  if (bar.childElementCount === 4) {
    // Behåll elementen så att staplarna glider när man byter sport.
    blocks.forEach((block, i) => {
      bar.children[i].style.setProperty("--h", block.style.getPropertyValue("--h"));
      bar.children[i].replaceChildren(...block.childNodes);
    });
  } else bar.replaceChildren(...blocks);
}

let expanded = false;
let drawn = "";
function draw() {
  const now = stockholm();
  $("#status").textContent = statusText(now);
  const first = !holiday(now.date) && hours(now.time) >= closes(now.date) ? 1 : 0;
  // MATCHi tar emot bokningar högst 14 dagar framåt.
  const dates = Array.from({ length: 14 - first }, (_, i) => addDays(now.date, i + first));
  if (drawn !== dates.join()) {
    drawn = dates.join();
    $("#days").replaceChildren(
      ...dates.map((date) => {
        const row = el("li");
        const link = el("a");
        const label = el("span", "date");
        const weekday = date === now.date ? "I dag" : format(date, { weekday: "short" }).replace(".", "");
        label.append(
          el("b", "", weekday[0].toUpperCase() + weekday.slice(1)),
          " ",
          el("span", "", format(date, { day: "numeric", month: "short" }).replace(".", "")),
        );
        link.append(label, el("span", "bar"), el("span", "go", "Boka"));
        row.append(link);
        return row;
      }),
    );
  }
  [...$("#days").children].forEach((row, i) => {
    const date = dates[i];
    row.hidden = i > 6 && !expanded;
    fill(row, date, now);
    row.querySelectorAll(".event").forEach((node) => node.remove());
    if (sport() !== "padel") return;
    upcoming(now).filter((event) => event[0] === date).forEach(([, start, end, name]) => {
      const at = hours(start) - OPENS;
      const note = el("p", at > 9 ? "event late" : "event", `${clock(start)}–${clock(end)} ${name.split(" · ")[0]}`);
      note.style.setProperty("--at", at);
      row.append(note);
    });
  });
}

const upcoming = (now) =>
  club.events
    .filter(([date, , end]) => date > now.date || (date === now.date && end > now.time))
    .sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));

function agenda() {
  const list = upcoming(stockholm()).slice(0, 6);
  $("#agenda").replaceChildren(
    ...(list.length ? list : [null]).map((event) => {
      if (!event) return el("li", "", "Inga pass är inlagda här just nu. Titta i MATCHi.");
      const [date, start, end, name] = event;
      const [title, level] = name.split(" · ");
      const item = el("li");
      const day = format(date, { weekday: "long", day: "numeric", month: "long" });
      const time = el("time", "", `${day[0].toUpperCase() + day.slice(1)}, ${clock(start)}–${clock(end)}`);
      time.dateTime = date;
      item.append(time, el("span", "", level ? `${title}, ${level.toLowerCase()}` : title));
      return item;
    }),
  );
}

const refresh = () => {
  draw();
  agenda();
};
refresh();
$("#board").hidden = false;
$("#plain").remove();
$(".choose").addEventListener("change", draw);
$("#more").addEventListener("click", () => {
  expanded = !expanded;
  $("#more").setAttribute("aria-expanded", expanded);
  $("#more").textContent = expanded ? "Visa bara en vecka" : "Visa en vecka till";
  draw();
});
setInterval(refresh, 60000);
document.addEventListener("visibilitychange", () => document.hidden || refresh());
