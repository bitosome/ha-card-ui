import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost" });
for (const key of ["window", "document", "Document", "HTMLElement", "Element", "customElements", "CSSStyleSheet", "Event", "CustomEvent"]) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
}
const { render } = await import("lit");
const { deviceTile, tileStyles, buildGlow, GLOW_COLORS, familyStyles, DESIGN_TOKENS_CSS, entityStateText, humanizeState, isEntityUnavailable, isPlainOnOff } = await import("../dist/index.js");

const mount = (options) => {
  const container = document.createElement("div");
  render(deviceTile(options), container);
  return container.querySelector(".family-device-tile");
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
  const fills = { on: "--switch-on-color", power: "--switch-smart-on-color", alert: "--switch-lock-unlocked-color", heat: "--status-heat-color" };
  for (const [tone, colour] of Object.entries(fills)) {
    assert.match(rules, new RegExp(`\\.family-device-disc\\.on${tone === "on" ? "" : `\\[data-device-tone="${tone}"\\]`} \\{\\s*background: var\\(${colour},`));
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
