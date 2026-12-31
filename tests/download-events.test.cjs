const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

const html = fs.readFileSync("index.html", "utf8");
const code = fs.readFileSync("download-events.js", "utf8");
const links = [...html.matchAll(/<a [^>]*data-download="([^"]+)"\s+href="([^"]+)"/g)];

function setup() {
  const listeners = {};
  const window = { dataLayer: [] };
  const downloads = {
    contains: () => true,
    addEventListener(type, listener) {
      assert.equal(listeners[type], undefined);
      listeners[type] = listener;
    },
  };
  const document = { getElementById: id => id === "downloads" && downloads };
  vm.runInNewContext(code, { document, window, URL });
  function activate(link, type = "click", button = 0, defaultPrevented = false) {
    const target = { closest: selector => selector === "a[data-download]" && link };
    listeners[type]({ type, button, target, defaultPrevented });
  }
  return { activate, events: window.dataLayer };
}

test("all four ISO images and the community image have distinct download events", () => {
  assert.equal(new Set(links.map(link => link[1])).size, 5);
  const { activate, events } = setup();
  for (const [, download, href] of links) {
    const link = { href, dataset: { download } };
    activate(link);
    assert.equal(events.length, 1);
    const event = events.pop();
    assert.equal(event.event, "pelanduk_download");
    assert.equal(event.download_variant, download);
    assert.equal(event.file_name, href.split("/").pop());
    assert.ok(event.file_name.includes(event.os_version));
    assert.equal(event.file_extension, download === "raspberry-pi" ? "img.zst" : "iso");
  }
});

test("ignore right-clicks, cancelled clicks, checksums and unrelated links", () => {
  const { activate, events } = setup();
  const [, download, href] = links[0];
  const link = { href, dataset: { download } };
  activate(link, "auxclick", 2);
  activate(link, "click", 0, true);
  activate({ ...link, href: href + ".sha256" });
  activate(null);
  assert.equal(events.length, 0);
  activate(link, "auxclick", 1);
  assert.equal(events.length, 1);
});
