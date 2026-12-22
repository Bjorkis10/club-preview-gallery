const $ = (selector) => document.querySelector(selector);
const matchi = "https://www.matchi.se/facilities/valhallpadel";
const club = window.club;

document.querySelectorAll("[data-field]").forEach((node) => {
  if (club[node.dataset.field]) node.textContent = club[node.dataset.field];
});

// Den fasta knappen på mobil följer vald sport och visas när tavlans knapp är utom synhåll.
const dock = $("#dock");
function syncDock() {
  const button = $(`[data-sport="${$("[name=sport]:checked").value}"] .book`);
  dock.href = button.href;
  dock.querySelector("span").textContent = button.textContent.trim();
}
document.querySelectorAll("[name=sport]").forEach((radio) => (radio.onchange = syncDock));
window.addEventListener("pageshow", syncDock);
syncDock();
new IntersectionObserver(([board]) => {
  dock.hidden = board.isIntersecting || board.boundingClientRect.top > 0;
}).observe($(".board"));

// Datum räknas i svensk tid, oberoende av besökarens tidszon.
function stockholm() {
  const [date, time] = new Date()
    .toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })
    .split(" ");
  return { date, time: time.slice(0, 5) };
}
const atNoon = (date) => new Date(date + "T12:00:00Z");
const format = (date, options) =>
  atNoon(date).toLocaleDateString("sv-SE", { timeZone: "UTC", ...options });

// Helgtiderna är inte bekräftade. Visa då aldrig "Öppet".
function isHoliday(date) {
  const [year, month, day] = date.split("-").map(Number);
  const fixed = ["01-01", "01-05", "01-06", "04-30", "05-01", "06-06", "12-24", "12-25", "12-26", "12-31"];
  if (fixed.includes(date.slice(5))) return true;
  const weekday = atNoon(date).getUTCDay();
  if (month === 6 && ((weekday === 5 && day >= 19 && day <= 25) || (weekday === 6 && day >= 20 && day <= 26)))
    return true;
  if (weekday === 6 && ((month === 10 && day === 31) || (month === 11 && day <= 6))) return true;
  // Påskdagen enligt Meeus/Jones/Butcher.
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const easter = Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1, 12);
  const offset = Math.round((atNoon(date) - easter) / 86400000);
  return [-3, -2, -1, 0, 1, 39, 48, 49].includes(offset);
}
function hoursText({ date, time }) {
  if (isHoliday(date)) return "Helgdag. Se dagens tider i MATCHi.";
  const end = [5, 6].includes(atNoon(date).getUTCDay()) ? 20 : 23;
  const hour = Number(time.slice(0, 2));
  if (hour < 5) return "Stängt nu. Öppnar 05.00.";
  return hour < end ? `Öppet till ${end}.00 i dag` : "Stängt för i dag";
}

function render() {
  const now = stockholm();
  $("#hours").textContent = hoursText(now);
  const upcoming = club.events
    .filter(([date, , end]) => date > now.date || (date === now.date && end > now.time))
    .sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]))
    .slice(0, 4);
  if (!upcoming.length) {
    $("#agenda").innerHTML = "<li>Inga pass är inlagda här just nu. Hela schemat finns i MATCHi.</li>";
    return;
  }
  $("#agenda").replaceChildren(
    ...upcoming.map(([date, start, end, name]) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      const when = document.createElement("time");
      const day = document.createElement("b");
      const info = document.createElement("span");
      const title = document.createElement("strong");
      link.href = matchi + "#activities";
      when.dateTime = date;
      day.textContent = Number(date.slice(-2));
      when.append(day, format(date, { month: "short" }).replace(".", ""));
      const [heading, ...details] = name.split(" · ");
      title.textContent = heading;
      info.append(title, [`${format(date, { weekday: "long" })} ${start}–${end}`, ...details].join(", ").replace("Nivå ", "Nivå\u00a0"));
      link.append(when, info);
      item.append(link);
      return item;
    }),
  );
}
render();
setInterval(() => ($("#hours").textContent = hoursText(stockholm())), 60000);
document.addEventListener("visibilitychange", () => document.hidden || render());
