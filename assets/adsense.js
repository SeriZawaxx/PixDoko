/* ============================================================
   PixDoko AdSense configuration — EDIT THESE TWO LINES ONLY
   1. After AdSense approves your site, paste your publisher ID.
   2. Set SHOW_PLACEHOLDERS to false before you apply, so Google
      reviews a clean site with no empty ad boxes.
   ============================================================ */
window.PIXDOKO_ADSENSE_CLIENT = "";   // e.g. "ca-pub-1234567890123456"
window.PIXDOKO_SHOW_PLACEHOLDERS = true;

(function () {
  var client = window.PIXDOKO_ADSENSE_CLIENT;
  var slots = document.querySelectorAll(".ad");
  if (!client) {
    if (!window.PIXDOKO_SHOW_PLACEHOLDERS) slots.forEach(function (s) { s.style.display = "none"; });
    return;
  }
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);
  slots.forEach(function (slot) {
    var slotId = slot.getAttribute("data-ad-slot");
    slot.style.border = "none"; slot.style.background = "transparent"; slot.textContent = "";
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle"; ins.style.display = "block";
    ins.setAttribute("data-ad-client", client);
    if (slotId) ins.setAttribute("data-ad-slot", slotId);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");
    slot.appendChild(ins);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  });
})();
