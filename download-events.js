// One GTM event per activation, including keyboard and middle-click downloads.
(() => {
  const downloads = document.getElementById("downloads");
  if (!downloads) return;

  const endpoint = "https://tunnelbiz.com/download/pelanduk-clicks.php";
  const counts = new Map();

  async function updateCounts(file) {
    try {
      const response = await fetch(endpoint, {
        method: file ? "POST" : "GET",
        body: file ? new URLSearchParams({ file }) : undefined,
        keepalive: Boolean(file),
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) return;
      const totals = await response.json();
      for (const link of downloads.querySelectorAll("a[data-download]")) {
        const name = new URL(link.href).pathname.split("/").pop();
        const value = totals[name];
        // An older GET can arrive after a click response.
        if (!Number.isSafeInteger(value) || value < (counts.get(name) ?? 0)) continue;
        counts.set(name, value);
        const counter = link.closest("article").querySelector("[data-count]");
        if (counter) counter.textContent = value.toLocaleString("en-MY");
      }
    } catch {
      // Download links work even when the statistics service is unavailable.
    }
  }

  function trackDownload(event) {
    if (event.defaultPrevented) return;
    if (event.type === "auxclick" ? event.button !== 1 : event.button !== 0) return;

    const link = event.target.closest("a[data-download]");
    if (!link || !downloads.contains(link)) return;
    const file = new URL(link.href).pathname.split("/").pop();
    const match = /^PelandukOS-([\d.]+)-.+\.(iso|img\.zst)$/i.exec(file);
    if (!match) return;

    if (event.isTrusted) updateCounts(file);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "pelanduk_download",
      download_variant: link.dataset.download,
      os_version: match[1],
      file_name: file,
      file_extension: match[2],
    });
  }

  if (typeof fetch === "function") {
    updateCounts();
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) updateCounts();
    });
  }
  downloads.addEventListener("click", trackDownload);
  downloads.addEventListener("auxclick", trackDownload);
})();
