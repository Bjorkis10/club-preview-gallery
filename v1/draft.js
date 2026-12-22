// Local editor preview only. Never copied to the Worker.
try {
  const draft = localStorage.getItem("club-v2");
  if (draft) {
    window.club = JSON.parse(draft);
    const notice = document.createElement("a");
    notice.style.cssText =
      "position:fixed;bottom:12px;right:12px;background:var(--lime);color:var(--ink);padding:10px 20px;border-radius:32px;z-index:5";
    notice.href = "admin.html";
    notice.textContent = "Lokalt utkast · Redigera";
    document.body.append(notice);
  }
} catch {}
