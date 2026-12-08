/* "Suggest a fix" link for every myceliation site. Viral Public License (VPL).
   <script src="https://myceliation.github.io/assets/suggest.js" defer></script>
   Opens the visitor's own mail program with the page address filled in. Nothing is sent by the page. */
(function () {
  if (window.__suggestFix) return; window.__suggestFix = true;
  var TO = ["fungicidality", "proton.me"].join("@");           // joined here so simple address harvesters miss it
  var site = (location.pathname.split("/")[1] || "hub");
  var a = document.createElement("a");
  a.textContent = "Suggest a fix";
  a.title = "Email a correction, a broken link or an idea for this page";
  a.style.cssText = "position:fixed;right:8px;bottom:6px;z-index:99998;font:11px Verdana,Geneva,sans-serif;color:#00e;background:rgba(255,255,255,.85);padding:2px 6px;border:1px solid #999;text-decoration:underline";
  a.addEventListener("click", function () {
    var sel = String(window.getSelection ? getSelection() : "").trim().slice(0, 400);
    a.href = "mailto:" + TO + "?subject=" + encodeURIComponent("[" + site + "] fix: " + document.title.slice(0, 60)) +
      "&body=" + encodeURIComponent("Page: " + location.href + (sel ? "\nText I selected: " + sel : "") + "\n\nWhat is wrong or missing:\n\n\nWhat it should be (a source helps):\n\n");
  });
  a.href = "mailto:" + TO;
  var css = document.createElement("style"); css.textContent = "@media print{a[data-sf]{display:none}}"; a.setAttribute("data-sf", "");
  document.head.appendChild(css); document.body.appendChild(a);
})();
