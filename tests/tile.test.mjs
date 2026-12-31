import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost" });
for (const key of ["window", "document", "Document", "HTMLElement", "Element", "customElements", "CSSStyleSheet", "Event", "CustomEvent"]) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
}
const { render, html } = await import("lit");
const { componentStyles, deviceTile, mainReading, metricTile, actionTile, navigationTile, navigationTiles, telemetry, disclosure, headerStyles, telemetryStyles, tileStyles, buildGlow, GLOW_COLORS, familyStyles, DESIGN_TOKENS_CSS, entityStateText, humanizeState, isEntityUnavailable, isPlainOnOff } = await import("../dist/index.js");

const mount = (options) => {
  const container = document.createElement("div");
  render(deviceTile(options), container);
  return container.querySelector(".family-device-tile");
};
const draw = (template) => {
  const container = document.createElement("div");
  render(template, container);
  return container;
};
const text = (node) => node && node.textContent.replace(/\s+/g, " ").trim();
const css = tileStyles.cssText;
const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");

test("a plain switch shows its disc and name, and no state word", () => {
  const tile = mount({ name: "Lamp", icon: "mdi:lamp", on: true });
  assert.equal(tile.querySelector(".family-device-disc ha-icon").icon, "mdi:lamp");
  assert.ok(tile.querySelector(".family-device-disc.on"));
  assert.equal(tile.querySelector(".family-device-disc").dataset.deviceTone, "on");
  assert.equal(tile.querySelector(".family-device-state"), null);
  assert.equal(tile.querySelector(".family-device-readings"), null);
  assert.equal(tile.hasAttribute("style"), false);
  assert.equal(tile.querySelector("button"), null, "the card owns the button");
});

test("state, tone, hooks and at most two readings", () => {
  const tile = mount({ name: "Door", icon: "mdi:lock-open", on: true, tone: "alert", state: "Unlocked", readings: ["86 W", "", "0.4 A", "230 V"], style: "--family-device-icon-size:28px", className: "door" });
  assert.equal(text(tile.querySelector(".family-device-state")), "Unlocked");
  assert.equal(tile.querySelector(".family-device-disc").dataset.deviceTone, "alert");
  assert.deepEqual([...tile.querySelectorAll(".family-device-readings span")].map(text), ["86 W", "0.4 A"]);
  assert.match(tile.getAttribute("style"), /--family-device-icon-size:28px/);
  assert.ok(tile.classList.contains("door"));
});

test("every tone has its own fill and a glow of the same colour", () => {
  assert.equal(mount({ name: "Bed", icon: "mdi:radiator", on: true, tone: "heat" }).querySelector(".family-device-disc.on").dataset.deviceTone, "heat");
  const fills = { on: "--switch-on-color", power: "--switch-smart-on-color", alert: "--switch-lock-unlocked-color", heat: "--status-heat-color", active: "--family-active" };
  for (const [tone, colour] of Object.entries(fills)) {
    assert.match(familyStyles.cssText, new RegExp(`:is\\(\\.family-device-disc, \\.family-row-disc\\)\\.on${tone === "on" ? "" : `\\[data-device-tone="${tone}"\\]`} \\{\\s*background: var\\(${colour}[,)]`));
    assert.match(GLOW_COLORS[tone].weak, new RegExp(`var\\(${colour},`));
    assert.match(GLOW_COLORS[tone].strong, new RegExp(`var\\(${colour},`));
  }
  assert.match(GLOW_COLORS.active.strong, /var\(--family-active,/);
  assert.match(buildGlow(GLOW_COLORS.heat, "static", true).style, /--pulse-strong: color-mix\(in srgb, var\(--status-heat-color, #ff7043\) 26%, transparent\)/);
});

test("a missing entity cannot look healthy", () => {
  const tile = mount({ name: "Gate", icon: "mdi:gate", state: "Closed", on: true, tone: "power", unavailable: true, controlUnavailable: true });
  assert.equal(text(tile.querySelector(".family-device-state")), "Unavailable");
  assert.ok(tile.querySelector(".family-device-disc.unavailable:not(.on)"), "a last known on does not colour the disc");
  assert.equal(tile.querySelector(".family-device-disc ha-icon").icon, "mdi:alert-circle-outline");
  assert.equal(tile.querySelector(".family-device-state ha-icon"), null, "one fault, one marker");
});

test("a broken control keeps the known state and names the fault", () => {
  const known = mount({ name: "Door", icon: "mdi:lock", state: "Locked", controlUnavailable: true });
  assert.equal(text(known.querySelector(".family-device-state")), "Locked");
  assert.equal(known.querySelector(".family-device-state ha-icon").getAttribute("aria-label"), "Control unavailable");
  const plain = mount({ name: "Lamp", icon: "mdi:lamp", controlUnavailable: true });
  assert.equal(text(plain.querySelector(".family-device-state")), "Control unavailable");
  assert.equal(plain.querySelector(".family-device-state ha-icon").getAttribute("aria-hidden"), "true", "not read out twice");
});

test("pending replaces the icon", () => {
  const tile = mount({ name: "Door", icon: "mdi:lock", state: "Unlocking", pending: true });
  assert.ok(tile.querySelector(".family-device-disc .family-pending-indicator"));
  assert.equal(tile.querySelector(".family-device-disc ha-icon"), null);
});

test("the icon stays left of the name at every width, and the wrapper stays out of stacking", () => {
  const columns = [...rules.matchAll(/\.family-device-layout\s*\{[^}]*?grid-template-columns:\s*([^;]+);/g)].map((match) => match[1]);
  assert.ok(columns.length >= 2);
  for (const value of columns) assert.match(value, /^auto /);
  assert.doesNotMatch(rules, /tile-wrap/);
  assert.match(rules, /\.family-device-tile\s*\{[^}]*container: family-device-tile \/ inline-size/);
});

test("every card gets the Space Hub faces, corners and flat tiles from the family tokens", () => {
  const family = familyStyles.cssText;
  assert.match(DESIGN_TOKENS_CSS, /--tile-border-radius: min\(16px, var\(--ha-card-border-radius, 16px\)\)/);
  assert.match(DESIGN_TOKENS_CSS, /--tile-shadow-default: none/);
  assert.match(DESIGN_TOKENS_CSS, /--tile-gap: 8px/);
  assert.match(family, /--tile-face: color-mix\(in srgb, var\(--family-surface\) 91%, var\(--primary-text-color\) 9%\)/);
  assert.match(family, /--family-tile: var\(--tile-face\)/);
  assert.match(family, /--icon-on-fill: rgba\(0, 0, 0, 0\.82\)/);
  assert.doesNotMatch(rules, /:host/, "one definition of the tokens");
  // A card may dim its disabled buttons; a tile whose command is on its way must stay readable.
  assert.match(rules, /\.family-device-face\[aria-busy="true"\]:disabled \{ opacity: 1; cursor: progress; \}/);
  assert.match(family, /--family-muted-active: color-mix\(in srgb, var\(--secondary-text-color\) 50%, var\(--primary-text-color\)\)/);
});

test("entity states in words", () => {
  const hass = { states: {
    "switch.a": { state: "on" }, "lock.a": { state: "locked" }, "vacuum.a": { state: "mop_only" },
    "binary_sensor.plain": { state: "off", attributes: {} },
    "binary_sensor.window": { state: "on", attributes: { device_class: "window" } },
    "button.new": { state: "unknown" }, "scene.new": { state: "unknown" }, "event.new": { state: "unknown" }, "sensor.gone": { state: "unavailable" }, "sensor.blank": { state: "" },
    "sensor.when": { state: "2026-09-05T15:00:00Z" }, "scene.a": { state: "2026-09-05T15:00:00Z" },
  } };
  assert.equal(entityStateText(hass, "lock.a"), "Locked");
  assert.equal(entityStateText(hass, "vacuum.a"), "Mop only");
  assert.equal(entityStateText({ ...hass, formatEntityState: () => "Lukus" }, "lock.a"), "Lukus");
  assert.equal(entityStateText({ ...hass, formatEntityState: () => "" }, "lock.a"), "Locked");
  for (const id of ["button.new", "scene.new", "event.new", "scene.a", "sensor.when", undefined]) assert.equal(entityStateText(hass, id), "");
  for (const id of ["sensor.gone", "sensor.blank", "sensor.missing"]) assert.equal(entityStateText(hass, id), "Unavailable");
  assert.equal(entityStateText(undefined, "lock.a"), "");

  assert.equal(isPlainOnOff(hass, "switch.a"), true);
  assert.equal(isPlainOnOff(hass, "binary_sensor.plain"), true);
  assert.equal(isPlainOnOff(hass, "binary_sensor.window"), false);
  assert.equal(isPlainOnOff(hass, "lock.a"), false);
  assert.equal(isPlainOnOff(undefined, "switch.a"), false);

  assert.equal(isEntityUnavailable(hass, "button.new"), false);
  assert.equal(isEntityUnavailable(hass, "sensor.missing"), true);
  assert.equal(isEntityUnavailable(undefined, "sensor.missing"), false);
  assert.equal(humanizeState(null), "");
});

test("tiles stand three to a row, leftovers in halves, and only a single tile is wide", () => {
  const spans = [...rules.matchAll(/((?:\.family-tile-grid > [^,{]+,?\s*)+)\{([^}]*)\}/g)].flatMap(([, selectors, body]) => {
    const span = /grid-column: (?:span (\d)|(1 \/ -1))/.exec(body);
    return selectors.split(",").map((selector) => ({ selector: selector.replace(".family-tile-grid > ", "").trim(), span: span[2] ? 6 : Number(span[1]) }));
  });
  const rows = (count) => {
    const grid = document.createElement("div");
    for (let i = 0; i < count; i++) grid.append(document.createElement("button"));
    const out = [[]];
    for (const tile of grid.children) {
      const { span } = spans.filter(({ selector }) => tile.matches(selector)).at(-1);
      if (out.at(-1).reduce((sum, item) => sum + item, 0) + span > 6) out.push([]);
      out.at(-1).push(span);
    }
    return out.map((row) => row.join("+")).join(" ");
  };
  assert.equal(rows(1), "6");
  assert.equal(rows(2), "3+3");
  assert.equal(rows(3), "2+2+2");
  assert.equal(rows(4), "3+3 3+3");
  assert.equal(rows(5), "2+2+2 3+3");
  assert.equal(rows(6), "2+2+2 2+2+2");
  assert.equal(rows(7), "2+2+2 3+3 3+3");
  assert.equal(rows(10), "2+2+2 2+2+2 3+3 3+3");
  assert.match(rules, /\.family-tile-grid \{[^}]*repeat\(6, minmax\(0, 1fr\)\);\s*gap: var\(--tile-gap, 8px\)/);
});

test("a reading is the same tile with its value standing out", () => {
  let opened = 0;
  const button = draw(metricTile({
    label: "Left nozzle", shortLabel: "Nozzle L", icon: "mdi:printer-3d-nozzle", value: "218", unit: "°C", note: "of 220 °C",
    on: true, activeTone: "heat", ariaLabel: "Left nozzle: 218 °C, target 220 °C. Open control", hasPopup: "dialog", onClick: () => opened++,
  })).querySelector("button.family-device-face.on");
  assert.ok(button.querySelector(".family-device-tile.reading .family-device-disc.on[data-device-tone=heat]"));
  assert.equal(text(button.querySelector(".family-device-value")), "218°C");
  assert.equal(text(button.querySelector(".family-device-state")), "of 220 °C");
  assert.equal(button.getAttribute("aria-haspopup"), "dialog");
  assert.equal(button.getAttribute("aria-label"), "Left nozzle: 218 °C, target 220 °C. Open control");
  assert.equal(button.querySelector(".short").getAttribute("aria-hidden"), "true", "one name for a screen reader");
  button.click();
  assert.equal(opened, 1);

  const plain = draw(metricTile({ label: "CO₂", value: "861", unit: "ppm", icon: "mdi:molecule-co2", tone: "success", status: "Good" })).firstElementChild;
  assert.equal(plain.localName, "div");
  assert.equal(plain.querySelector(".family-device-disc").dataset.tone, "success");
  assert.equal(text(plain.querySelector(".family-visually-hidden")), "Good", "the tint is said in words too");
  assert.equal(plain.title, "Good");
});

test("a missing reading says so, without its value or a healthy tint", () => {
  const tile = draw(metricTile({ label: "Bed", value: "0", unit: "°C", icon: "mdi:radiator", available: false, tone: "success", status: "Good", on: true })).firstElementChild;
  assert.equal(text(tile), "Bed Unavailable");
  assert.equal(tile.classList.contains("on"), false);
  assert.ok(tile.querySelector(".family-device-disc.unavailable"));
  assert.equal(tile.querySelector(".family-device-disc").hasAttribute("data-tone"), false);
  assert.equal(tile.title, "", "nor is it called healthy in the tooltip");
});

test("the pages of a card are tiles of the same grid", () => {
  let target;
  let presses = 0;
  const nav = draw(navigationTiles({ label: "Printer sections", items: [
    { id: "control", label: "Control", icon: "mdi:tune", onClick: (event) => { target = event.currentTarget; } },
    { label: "Find", icon: "mdi:volume-high", hasPopup: false, disabled: true, onClick() {} },
    { label: "Dock", icon: "mdi:home-import-outline", hasPopup: false, pending: true, onClick: () => presses++ },
  ] })).querySelector("nav.family-tile-grid[aria-label='Printer sections']");
  const [control, find, dock] = nav.querySelectorAll("button.family-device-face");
  control.click();
  assert.equal(target, control, "a dialog can return focus to its tile");
  assert.equal(control.dataset.nav, "control");
  assert.equal(control.getAttribute("aria-haspopup"), "dialog");
  assert.equal(control.hasAttribute("aria-busy"), false);
  assert.equal(find.hasAttribute("aria-haspopup"), false);
  assert.equal(find.disabled, true);
  assert.equal(dock.getAttribute("aria-busy"), "true");
  assert.equal(dock.disabled, false, "a disabled tile would drop the keyboard focus");
  assert.equal(dock.getAttribute("aria-disabled"), "true");
  dock.click();
  assert.equal(presses, 0, "a second press waits for the first command");
  assert.ok(dock.querySelector(".family-pending-indicator"));
  for (const tile of nav.children) assert.ok(tile.querySelector(".family-device-layout > .family-device-disc:first-child"), "the icon comes first");
});

test("small readings inside a tile have their icon on the left", () => {
  const group = draw(telemetry({ label: "Fans", items: [
    { label: "Supply fan", value: "906 rpm", icon: "mdi:fan", on: true, onClick() {}, ariaLabel: "Supply fan: 906 rpm. Open details" },
    { label: "Post-heater", value: "Unavailable", icon: "mdi:radiator", missing: true },
    { label: "Heater", value: "On", icon: "mdi:radiator", on: true, activeTone: "heat" },
  ] })).querySelector(".family-telemetry.icons[role=group]");
  assert.equal(group.getAttribute("aria-label"), "Fans");
  assert.match(group.getAttribute("style"), /--family-telemetry-columns:3/);
  const [fan, heater, heating] = group.children;
  assert.ok(heating.matches(".on.heat") && !fan.matches(".heat"));
  assert.deepEqual([...fan.children].map((node) => node.localName), ["ha-icon", "span", "span"]);
  assert.equal(fan.localName, "button");
  assert.ok(fan.classList.contains("on"));
  assert.equal(heater.localName, "div");
  assert.ok(heater.querySelector(".family-unavailable"));
  assert.match(telemetryStyles.cssText, /\.family-telemetry\.icons \.family-telemetry-cell \{[^}]*grid-template-columns: auto minmax\(0, 1fr\)/);
});

test("an action is a tile that lights up only for what is on or at work", () => {
  const tile = (options) => draw(actionTile({ label: "Light", icon: "mdi:lightbulb", onClick() {}, ...options }));
  const face = (root) => root.querySelector(".family-tile-wrap > button.family-device-face");
  const light = tile({ pressed: true, id: "light" });
  assert.equal(face(light).getAttribute("aria-pressed"), "true");
  assert.equal(face(light).dataset.action, "light");
  assert.ok(face(light).classList.contains("on") && light.querySelector(".glow-overlay"));
  const off = tile({ pressed: false });
  assert.equal(face(off).getAttribute("aria-pressed"), "false");
  assert.ok(!face(off).classList.contains("on") && !off.querySelector(".glow-overlay"));

  const boost = tile({ label: "Boost", on: true, tone: "active", state: "13 min left" });
  assert.equal(face(boost).hasAttribute("aria-pressed"), false, "at work, but no switch");
  assert.equal(boost.querySelector(".family-device-disc.on").dataset.deviceTone, "active");

  let presses = 0;
  const busy = tile({ state: "15 min", pending: true, pendingLabel: "Starting…", disabled: true, onClick: () => presses++ });
  assert.equal(face(busy).disabled, false, "a disabled tile would drop the keyboard focus");
  assert.equal(text(busy.querySelector(".family-device-state")), "Starting…");
  face(busy).click();
  assert.equal(presses, 0);

  const gone = tile({ pressed: true, unavailable: true });
  assert.equal(face(gone).disabled, true);
  assert.ok(!face(gone).classList.contains("on") && !gone.querySelector(".glow-overlay"));
  assert.match(rules, /\.family-device-face:disabled \{[^}]*opacity: 1/, "a see-through face would show a neighbour's glow");
});

test("one page can share a grid with other tiles", () => {
  const page = draw(navigationTile({ id: "history", label: "History", icon: "mdi:history", title: "History", onClick() {} })).firstElementChild;
  assert.ok(page.matches('button.family-device-face[data-nav="history"][aria-haspopup="dialog"][title="History"]'));
});

test("a reading that is not set up is quiet, and a tile can bring its own disc", () => {
  const quiet = draw(metricTile({ label: "Outside", note: "Not configured", icon: "mdi:thermometer" })).firstElementChild;
  assert.equal(text(quiet), "Outside Not configured");
  assert.ok(quiet.querySelector(".reading"), "its name is still the small label");
  assert.equal(quiet.querySelector(".family-device-value, .unavailable"), null);

  const own = html`<span class="family-device-disc phase">L1</span>`;
  const phase = draw(metricTile({ label: "Kitchen", value: "4.1", unit: "A", disc: own })).firstElementChild;
  assert.equal(text(phase.querySelector(".family-device-layout").firstElementChild), "L1");
  assert.equal(phase.querySelectorAll(".family-device-disc").length, 1);
  const broken = draw(metricTile({ label: "Kitchen", value: "4.1", disc: own, available: false })).firstElementChild;
  assert.ok(broken.querySelector(".family-device-disc.unavailable ha-icon") && !broken.querySelector(".phase"));
});

test("the header's disc lights up while the device works, and a disclosure has its icon in one", () => {
  assert.match(headerStyles.cssText, /\.family-brand \{[^}]*width: 56px;[^}]*border-radius: 31%/);
  assert.match(headerStyles.cssText, /\.family-brand\.on \{\s*background: var\(--family-brand-fill, var\(--family-active\)\);\s*color: var\(--icon-on-fill\)/);
  const toggle = draw(disclosure({ label: "Activity", icon: "mdi:history", expanded: false, onToggle() {}, content: "x", summary: "7 coffees" })).querySelector("button");
  assert.ok(toggle.matches(".family-disclosure.family-surface > .family-row"), "a row like the navigation rows around it");
  assert.ok(toggle.firstElementChild.matches(".family-row-disc"));
  assert.equal(text(toggle.querySelector(".family-row-trailing")), "7 coffees");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(draw(disclosure({ label: "Activity", expanded: true, onToggle() {}, content: "x" })).querySelector(".family-row-disc"), null);
  const inside = draw(disclosure({ label: "Activity", secondary: "7 today", surface: false, expanded: true, onToggle() {}, content: "entries" })).firstElementChild;
  assert.equal(inside.classList.contains("family-surface"), false);
  assert.equal(text(inside.querySelector("small")), "7 today");
  assert.equal(text(inside.querySelector(".family-disclosure-content")), "entries");
});

test("the main reading of a card has its label above and its unit beside the value", () => {
  const reading = draw(mainReading({ label: "Fan setting", value: "30", unit: "%" })).firstElementChild;
  assert.deepEqual([...reading.children].map((part) => part.className), ["family-main-label", "family-main-value"]);
  assert.equal(text(reading.querySelector(".family-main-value small")), "%");
  const missing = draw(mainReading({ label: "Inside", unit: "°C" })).querySelector(".family-main-value");
  assert.ok(missing.classList.contains("family-unavailable"));
  assert.equal(text(missing), "Unavailable", "no unit without a value");
  assert.equal(text(draw(mainReading({ value: "42", unit: "%", missing: "Unknown" })).firstElementChild), "42%");
});

test("a long word in a name or a value breaks inside its own space", () => {
  // The text column of a tile without readings may shrink below its longest word, which then breaks.
  assert.match(css, /\.family-device-layout:has\(> \.family-device-text:last-child:not\(:first-child\)\) \{ grid-template-columns: auto minmax\(0, 1fr\); \}/);
  // A fact's value keeps "0.86 kW" whole and still breaks an id that is longer than its share of the row.
  const fact = familyStyles.cssText.concat(componentStyles.cssText).match(/\n  \.family-fact-value \{([^}]*)\}/)[1];
  assert.match(fact, /min-width: auto;/);
  assert.match(fact, /max-width: 62%;/);
  assert.match(fact, /overflow-wrap: break-word;/);
});

test("the one picked out of a few is tinted and outlined, also in high contrast", () => {
  const rule = css.match(/\n  \.family-device-face\.chosen \{([^}]*)\}/)[1];
  assert.match(rule, /background: color-mix\(in srgb, var\(--primary-color\)/);
  assert.match(rule, /outline: 1px solid transparent;/);
  assert.ok(css.indexOf(".family-device-face.chosen {") < css.indexOf(".family-device-face:focus-visible {"), "the focus ring wins");
  for (const part of [".family-device-state", ".family-device-readings", ".reading .family-device-name", ".family-device-value small"]) {
    assert.match(css, new RegExp(`\\.family-device-face\\.chosen ${part.replaceAll(".", "\\.")}[,\\s][^}]*color: var\\(--family-muted-active\\);`), `${part} is readable on the tint`);
  }
});
