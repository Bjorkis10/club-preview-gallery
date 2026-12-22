// Priser per timme: p0low padel till och med timmen 15–16, p0high därefter.
// p2low och p2high: golf på vardagar, samma gräns. På helger gäller p2high hela dagen.
// p1: månadskort padel. p3 och p4: golfkort Low och Prime.
// events: [datum, start, slut, namn] i svensk tid. Behåll JSON-format i objektet.
window.club = {
  "p0low":"200 kr", "p0high":"300 kr", "p1":"599 kr/mån",
  "p2low":"200 kr", "p2high":"300 kr", "p3":"1 800 kr", "p4":"2 800 kr",
  "events":[
    ["2026-12-21","09:30","11:00","Gubbröran"],
    ["2026-12-27","18:30","20:00","Söndagspadel · Nivå 5–7"],
    ["2026-12-31","09:30","11:00","Nyårsslaget · Nivå 5–7"],
    ["2027-01-10","18:30","20:00","Söndagspadel · Nivå 5–7"]
  ]
};
