// One GTM event per activation, including keyboard and middle-click downloads.
(() => {
  const downloads = document.getElementById("downloads");
  if (!downloads) return;

  function trackDownload(event) {
    if (event.defaultPrevented) return;
    if (event.type === "auxclick" ? event.button !== 1 : event.button !== 0) return;

    const link = event.target.closest("a[data-download]");
    if (!link || !downloads.contains(link)) return;
    const file = new URL(link.href).pathname.split("/").pop();
    const match = /^PelandukOS-([\d.]+)-.+\.(iso|img\.zst)$/i.exec(file);
    if (!match) return;

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "pelanduk_download",
      download_variant: link.dataset.download,
      os_version: match[1],
      file_name: file,
      file_extension: match[2],
    });
  }

  downloads.addEventListener("click", trackDownload);
  downloads.addEventListener("auxclick", trackDownload);
})();
