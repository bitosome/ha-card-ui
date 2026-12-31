import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost" });
for (const key of ["window", "document", "Document", "HTMLElement", "Element", "customElements", "CSSStyleSheet", "Event", "CustomEvent"]) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
}
const { render } = await import("lit");
const {
  actionPill,
  togglePill,
  factRow,
  rowDisc,
  stateChip,
  notice,
  asyncState,
  componentStyles,
  familyStyles,
  TONE_ICONS,
} = await import("../dist/index.js");

const mount = (template) => {
  const container = document.createElement("div");
  render(template, container);
  return container;
};

test("actionPill supports quiet emphasis, initial focus and contextual names", () => {
  const quiet = mount(actionPill({ label: "Reload", emphasis: "quiet", onClick() {} })).querySelector("button");
  assert.ok(quiet.classList.contains("quiet"));
  assert.ok(!quiet.classList.contains("primary"));
  assert.ok(!quiet.hasAttribute("data-family-initial-focus"));
  const cancel = mount(actionPill({ label: "Cancel", initialFocus: true, ariaLabel: "Cancel power off", hasPopup: "dialog", onClick() {} })).querySelector("button");
  assert.ok(cancel.hasAttribute("data-family-initial-focus"));
  assert.equal(cancel.getAttribute("aria-label"), "Cancel power off");
  assert.equal(cancel.getAttribute("aria-haspopup"), "dialog");
  const legacy = mount(actionPill({ label: "Delete", primary: true, destructive: true, onClick() {} })).querySelector("button");
  assert.ok(legacy.classList.contains("primary") && legacy.classList.contains("destructive"));
  const plain = mount(actionPill({ label: "Open", onClick() {} })).querySelector("button");
  assert.ok(!plain.hasAttribute("aria-label") && !plain.hasAttribute("aria-haspopup"));
});

test("togglePill exposes aria-pressed and keeps its one icon", () => {
  let clicks = 0;
  const on = mount(togglePill({ label: "Schedule", icon: "mdi:calendar", pressed: true, onClick: () => clicks++ })).querySelector("button");
  assert.equal(on.getAttribute("aria-pressed"), "true");
  const icons = [...on.querySelectorAll("ha-icon")].map((node) => node.icon);
  assert.deepEqual(icons, ["mdi:calendar"], "selecting never adds an icon on the right");
  on.click();
  assert.equal(clicks, 1);
  const off = mount(togglePill({ label: "Schedule", icon: "mdi:calendar", pressed: false, onClick() {} })).querySelector("button");
  assert.equal(off.getAttribute("aria-pressed"), "false");
  assert.equal(off.querySelector("ha-icon").icon, "mdi:calendar");
  const busy = mount(togglePill({ label: "Schedule", pressed: true, pending: true, onClick: () => clicks++ })).querySelector("button");
  assert.equal(busy.disabled, false, "a disabled button would drop keyboard focus");
  assert.equal(busy.getAttribute("aria-disabled"), "true");
  assert.equal(busy.getAttribute("aria-busy"), "true");
  assert.ok(busy.querySelector(".family-pending-indicator"));
  busy.click();
  assert.equal(clicks, 1, "a second press waits for the first command");
  assert.equal(mount(togglePill({ label: "Schedule", pressed: true, disabled: true, onClick() {} })).querySelector("button").disabled, true);
});

test("stateChip carries an accessible name, secondary line and popup hint", () => {
  const chip = mount(stateChip({ label: "Front left", ariaLabel: "Front left door open", tone: "warning", secondary: "since 14:35" })).querySelector(".family-chip");
  assert.equal(chip.hasAttribute("role"), false, "no role=img, which would hide the visible lines");
  assert.equal(chip.querySelector(".family-chip-text").getAttribute("aria-hidden"), "true");
  assert.equal(chip.querySelector(".family-visually-hidden").textContent, "Front left door open, since 14:35");
  assert.equal(chip.querySelector(".family-chip-secondary").textContent, "since 14:35");
  const named = mount(stateChip({ label: "Front left", ariaLabel: "Front left door open", secondary: "since 14:35", onClick() {} })).querySelector("button");
  assert.equal(named.getAttribute("aria-label"), "Front left door open, since 14:35");
  const button = mount(stateChip({ label: "Charging", onClick() {}, hasPopup: "dialog", className: "charge" })).querySelector("button");
  assert.equal(button.getAttribute("aria-haspopup"), "dialog");
  assert.ok(button.classList.contains("charge"));
  const plain = mount(stateChip({ label: "Idle" })).querySelector(".family-chip");
  assert.ok(!plain.hasAttribute("aria-label"));
  assert.equal(plain.querySelector(".family-visually-hidden"), null);
  assert.equal(plain.querySelector(".family-chip-text").hasAttribute("aria-hidden"), false);
});

test("notice shows a severity icon, title, body and several recovery actions", () => {
  const actions = [];
  const box = mount(notice({
    tone: "warning",
    title: "Water tank empty",
    message: "Refill it to continue mopping.",
    body: "Kitchen and Hall are waiting.",
    action: { label: "I refilled the tank", primary: true, onClick: () => actions.push("refill") },
    actions: [{ label: "Skip mopping", onClick: () => actions.push("skip") }],
  })).querySelector(".family-notice");
  assert.equal(box.getAttribute("role"), "status");
  assert.equal(box.querySelector(".family-notice-icon").icon, TONE_ICONS.warning);
  assert.equal(box.querySelector(".family-notice-title").textContent, "Water tank empty");
  assert.equal(box.querySelector(".family-notice-body").textContent, "Kitchen and Hall are waiting.");
  const buttons = box.querySelectorAll(".family-notice-actions button");
  assert.equal(buttons.length, 2);
  buttons.forEach((button) => button.click());
  assert.deepEqual(actions, ["refill", "skip"]);
  const error = mount(notice({ tone: "error", message: "Failed" })).querySelector(".family-notice");
  assert.equal(error.getAttribute("role"), "alert");
  const quiet = mount(notice({ message: "Saved", icon: false })).querySelector(".family-notice");
  assert.equal(quiet.querySelector(".family-notice-icon"), null);
  assert.equal(quiet.querySelector(".family-notice-actions"), null);
});

test("asyncState keeps loading, empty and failed history distinct", () => {
  const loading = mount(asyncState({ state: "loading" })).firstElementChild;
  assert.equal(loading.getAttribute("role"), "status");
  assert.equal(loading.hasAttribute("aria-busy"), false, "aria-busy would mute the live region");
  assert.ok(loading.querySelector(".family-pending-indicator"));
  const empty = mount(asyncState({ state: "empty", message: "No activity yet" })).firstElementChild;
  assert.equal(empty.textContent.trim(), "No activity yet");
  assert.notEqual(empty.getAttribute("role"), "alert");
  let retried = 0;
  const failed = mount(asyncState({ state: "error", message: "Could not load activity", onRetry: () => retried++ })).querySelector(".family-notice");
  assert.equal(failed.getAttribute("role"), "alert");
  const retry = failed.querySelector("button");
  assert.match(retry.textContent, /Try again/);
  retry.click();
  assert.equal(retried, 1);
  const retrying = mount(asyncState({ state: "error", onRetry() {}, retrying: true })).querySelector("button");
  assert.equal(retrying.getAttribute("aria-disabled"), "true");
});

test("every tone resolves through one family alias chain that keeps HA theme overrides", () => {
  const css = componentStyles.cssText;
  for (const tone of ["success", "caution", "warning", "error", "unavailable"]) {
    assert.match(css, new RegExp(`\\[data-tone="${tone}"\\]\\s*\\{\\s*--family-tone: var\\(--family-${tone}`));
  }
  const family = familyStyles.cssText;
  // HA theme colours win, so user themes keep working; the family palette is the fallback.
  assert.match(family, /--family-success: var\(--success-color, var\(--status-success-color, #66bb6a\)\)/);
  assert.match(family, /--family-warning: var\(--warning-color, var\(--status-warn-color, #ff9800\)\)/);
  assert.match(family, /--family-error: var\(--error-color, var\(--status-alert-color, #e53935\)\)/);
  assert.match(family, /--family-unavailable: var\(--secondary-text-color\)/);
  // Unavailable chips are not overridden by the generic toned-chip text colour.
  assert.match(css, /\.family-chip\[data-tone\]:not\(\[data-tone="neutral"\]\):not\(\[data-tone="unavailable"\]\)/);
  assert.match(css, /\.family-chip\[data-tone="unavailable"\]\s*\{[^}]*color: var\(--family-unavailable/);
  assert.match(css, /\.family-action\.quiet\s*\{[^}]*background: transparent/);
  assert.match(css, /\.family-toggle\[aria-pressed="true"\]/);
});

test("a pressed toggle is tinted and outlined, and never gains a second icon", () => {
  const css = componentStyles.cssText;
  assert.match(css, /\.family-toggle\[aria-pressed="true"\] \{[^}]*box-shadow: inset 0 0 0 1px var\(--family-accent-text\);[^}]*outline: 1px solid transparent/);
  assert.match(css, /\.family-toggle\[aria-pressed="true"\]:focus-visible \{\s*outline: 3px solid var\(--primary-color\)/, "the forced-colours outline does not hide the focus ring");
  assert.doesNotMatch(css, /family-toggle-check/);
});

test("a fact is a label and a value, and a button only when it leads somewhere", () => {
  let opened = 0;
  const plain = mount(factRow({ label: "Power", value: "0.9", unit: "kW" })).firstElementChild;
  assert.equal(plain.localName, "div");
  assert.equal(plain.textContent.replace(/\s+/g, " ").trim(), "Power0.9 kW", "a space, so it is read as two words");
  assert.equal(plain.querySelector("ha-icon"), null);
  const link = mount(factRow({ label: "Power", value: "0.9", onClick: () => opened++, ariaLabel: "Power: 0.9 kW. Open details", hasPopup: "dialog" })).firstElementChild;
  assert.equal(link.localName, "button");
  assert.equal(link.getAttribute("aria-label"), "Power: 0.9 kW. Open details");
  assert.equal(link.getAttribute("aria-haspopup"), "dialog");
  assert.equal(link.lastElementChild.icon, "mdi:chevron-right");
  link.click();
  assert.equal(opened, 1);
  const missing = mount(factRow({ label: "Filter service", value: "Not configured", unit: "days", missing: true })).firstElementChild;
  assert.equal(missing.querySelector(".family-unavailable").textContent.trim(), "Not configured", "no unit after words");
});

test("a row's disc is tinted by tone, and filled like its tile while on", () => {
  const disc = (options) => mount(rowDisc({ icon: "mdi:fan", ...options })).querySelector(".family-row-disc");
  assert.equal(disc({}).dataset.tone, "neutral");
  assert.equal(disc({ tone: "warning" }).dataset.tone, "warning");
  const on = disc({ tone: "warning", on: true, activeTone: "active" });
  assert.ok(on.classList.contains("on"));
  assert.equal(on.dataset.deviceTone, "active");
  assert.equal(on.dataset.tone, "neutral", "one colour at a time");
  assert.equal(disc({ on: true }).dataset.deviceTone, "on");
  assert.equal(disc({ on: false }).hasAttribute("data-device-tone"), false);
  assert.equal(disc({ icon: undefined }), null);
  for (const [tone, colour] of [["active", "--family-active"], ["heat", "--status-heat-color"]])
    assert.match(familyStyles.cssText, new RegExp(`:is\\(\\.family-device-disc, \\.family-row-disc\\)\\.on\\[data-device-tone="${tone}"\\] \\{\\s*background: var\\(${colour}`));
});

test("the tones used as words are readable on a resting tile in every usual theme", () => {
  const css = String(familyStyles);
  const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const mix = (a, b, share) => a.map((value, i) => value * share + b[i] * (1 - share));
  const light = (color) => {
    const [r, g, b] = color.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  const fixed = { active: "#42a5f5", heat: "#ff7043", caution: "#ffca28" };
  const themes = {
    owner: { card: "#303446", text: "#c6d0f5", accent: "#ca9ee6", success: "#a6d189", warning: "#ef9f76", error: "#e78284" },
    light: { card: "#ffffff", text: "#212121", accent: "#03a9f4", success: "#43a047", warning: "#ffa600", error: "#db4437" },
    dark: { card: "#1c1c1c", text: "#e1e1e1", accent: "#03a9f4", success: "#43a047", warning: "#ffa600", error: "#db4437" },
  };
  for (const [name, theme] of Object.entries(themes)) {
    const text = rgb(theme.text);
    const face = mix(text, rgb(theme.card), 0.09);
    for (const tone of ["accent", "active", "heat", "success", "caution", "warning", "error"]) {
      const share = css.match(new RegExp(`--family-${tone}-text: color-mix\\(in srgb, .+ (\\d+)%, var\\(--primary-text-color\\)\\)`));
      assert.ok(share, `no --family-${tone}-text`);
      const ratio = contrast(mix(rgb(theme[tone] ?? fixed[tone]), text, share[1] / 100), face);
      assert.ok(ratio >= 4.5, `${tone} in the ${name} theme is ${ratio.toFixed(2)}:1`);
    }
  }
});
