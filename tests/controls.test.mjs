import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost" });
for (const key of ["window", "document", "Document", "HTMLElement", "Element", "customElements", "CSSStyleSheet", "Event", "CustomEvent", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
}
const { render, html } = await import("lit");
const { valueStepper, rangeControl, controlRow, segmentedControl, switchRow, navigationRow, controlStyles, fieldStyles, tileStyles } = await import("../dist/index.js");

const mount = (template) => {
  const container = document.createElement("div");
  render(template, container);
  return container;
};

test("stepper names both buttons after what they change and reports the direction", () => {
  const steps = [];
  const root = mount(valueStepper({ label: "Bed temperature", value: "60", unit: "°C", onStep: (step) => steps.push(step) }));
  const group = root.querySelector(".family-stepper");
  assert.equal(group.getAttribute("role"), "group");
  assert.equal(group.getAttribute("aria-label"), "Bed temperature");
  assert.equal(group.getAttribute("aria-busy"), "false");
  const [down, up] = root.querySelectorAll("button");
  assert.equal(down.getAttribute("aria-label"), "Decrease Bed temperature");
  assert.equal(up.getAttribute("aria-label"), "Increase Bed temperature");
  assert.equal(root.querySelector("output").textContent.replace(/\s+/g, ""), "60°C");
  down.click();
  up.click();
  assert.deepEqual(steps, [-1, 1]);
});

test("stepper bounds disable one side; pending and disabled block both", () => {
  const states = (options) =>
    [...mount(valueStepper({ label: "Fan", value: "0", onStep() {}, ...options })).querySelectorAll("button")].map((button) => button.disabled);
  assert.deepEqual(states({ canDecrease: false }), [true, false]);
  assert.deepEqual(states({ canIncrease: false }), [false, true]);
  assert.deepEqual(states({ disabled: true }), [true, true]);
  assert.deepEqual(states({ pending: true }), [true, true]);
});

test("stepper field clamps to its bounds and never turns an empty entry into zero", () => {
  const changes = [];
  const root = mount(valueStepper({
    label: "Nozzle temperature", value: "220", unit: "°C", onStep() {},
    field: { value: 220, min: 0, max: 320, step: 5, onChange: (value) => changes.push(value) },
  }));
  const input = root.querySelector("input");
  assert.equal(input.getAttribute("aria-label"), "Nozzle temperature, °C");
  assert.equal(input.min, "0");
  assert.equal(input.max, "320");
  const enter = (value) => {
    input.value = value;
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
  };
  enter("999");
  enter("-5");
  enter("245");
  assert.deepEqual(changes, [320, 0, 245]);
  enter("");
  assert.deepEqual(changes, [320, 0, 245]);
  assert.equal(input.value, "220");
});

test("a render with an unchanged value keeps what is being typed", () => {
  const container = document.createElement("div");
  const typed = [];
  const draw = (value) => render(valueStepper({
    label: "Bed temperature", value: String(value), onStep() {},
    field: { value, min: 0, max: 120, onInput: (next) => typed.push(next), onChange() {} },
  }), container);
  draw(60);
  const input = container.querySelector("input");
  input.value = "7";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  draw(60);
  assert.equal(input.value, "7");
  assert.deepEqual(typed, [7]);
  input.value = "";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.deepEqual(typed, [7], "an empty field is not zero");
  draw(65);
  assert.equal(input.value, "65");
});

test("range separates dragging from the committed value", () => {
  const drafts = [];
  const commits = [];
  const root = mount(rangeControl({
    label: "Part fan", value: 40, step: 10, valueText: "40%",
    onInput: (value) => drafts.push(value), onChange: (value) => commits.push(value),
  }));
  const input = root.querySelector("input");
  assert.equal(input.getAttribute("aria-label"), "Part fan");
  assert.equal(input.getAttribute("aria-valuetext"), "40%");
  input.value = "50";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  input.value = "70";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.deepEqual(commits, []);
  input.dispatchEvent(new window.Event("change", { bubbles: true }));
  assert.deepEqual(drafts, [50, 70]);
  assert.deepEqual(commits, [70]);
});

test("the filled part of a range follows the thumb, also without a render, and returns with it", () => {
  const root = document.createElement("div");
  const draw = (value) => render(rangeControl({ label: "Fan", value, min: 20, max: 120, valueText: `${value}`, onChange() {} }), root);
  draw(70);
  const input = root.querySelector("input");
  const fill = () => Number(/--family-range-fill: ([\d.]+)/.exec(input.getAttribute("style"))[1]);
  assert.equal(fill(), 0.5);
  input.value = "95";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(fill(), 0.75);
  draw(70);
  assert.equal(input.value, "70");
  assert.equal(fill(), 0.5, "a refused change takes the fill back too");
  draw(500);
  assert.equal(fill(), 1);
});

test("a range with an icon has the disc of the rows around it", () => {
  const label = mount(rangeControl({ label: "Fan", icon: "mdi:fan", on: true, activeTone: "active", value: 1, valueText: "1%", onChange() {} })).firstElementChild;
  assert.ok(label.matches(".family-range.with-disc"));
  assert.ok(label.firstElementChild.matches('.family-row-disc.on[data-device-tone="active"]'));
  assert.equal(mount(rangeControl({ label: "Fan", value: 1, valueText: "1%", onChange() {} })).querySelector(".with-disc, .family-row-disc"), null);
});

test("the name of a row can be the label of its field", () => {
  const row = mount(controlRow({ label: "Quiet hours begin", icon: "mdi:clock-start", for: "begin", control: html`<input id="begin" type="time">` })).firstElementChild;
  const label = row.querySelector("label.family-control-label");
  assert.equal(label.htmlFor, "begin");
  assert.ok(label.querySelector(".family-row-disc") && label.querySelector("strong"));
  assert.equal(label.querySelector("input"), null);
});

test("with manual activation an arrow key moves the focus and commands nothing", () => {
  const chosen = [];
  const root = mount(segmentedControl({
    label: "Air path", activation: "manual", value: "cooling",
    options: [{ value: "cooling", label: "Cooling" }, { value: "heating", label: "Heating" }], onChange: (value) => chosen.push(value),
  }));
  document.body.append(root);
  const [cooling, heating] = root.querySelectorAll("button");
  cooling.focus();
  cooling.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
  assert.equal(document.activeElement, heating);
  assert.deepEqual(chosen, []);
  assert.deepEqual([cooling.tabIndex, heating.tabIndex], [-1, 0], "one Tab stop: the option with the focus");
  heating.blur();
  assert.deepEqual([cooling.tabIndex, heating.tabIndex], [0, -1], "and the chosen one again afterwards");
  heating.click();
  assert.deepEqual(chosen, ["heating"], "Enter and Space are a click");
  root.remove();
});

test("an option can have a longer spoken name than its visible word", () => {
  const root = mount(segmentedControl({
    label: "Curve", value: "home", onChange() {},
    options: [{ value: "home", label: "Home", ariaLabel: "Edit home curve" }, { value: "away", label: "Away", ariaLabel: "Edit away curve", disabled: true, reason: "Not set up" }],
  }));
  assert.deepEqual([...root.querySelectorAll("button")].map((button) => button.getAttribute("aria-label")), ["Edit home curve", "Edit away curve, Not set up"]);
  assert.equal(root.querySelector(".family-segment-label").textContent, "Home");
});

test("high contrast keeps the arrow of a list, the cross of a search and the mark of a lit tile", () => {
  const forced = fieldStyles.cssText.slice(fieldStyles.cssText.indexOf("@media (forced-colors: active)"));
  assert.match(forced, /select\.family-input \{[^}]*appearance: auto;[^}]*background-image: none;/);
  assert.match(forced, /search-cancel-button \{[^}]*background: CanvasText;/);
  assert.match(tileStyles.cssText, /\.family-device-face\.on \{[^}]*outline: 1px solid transparent;/);
});

test("pending range is busy, ignores input and keeps its focus", () => {
  const seen = [];
  const root = mount(rangeControl({
    label: "Exhaust fan", value: 20, valueText: "20%", pending: true,
    onInput: (value) => seen.push(value), onChange: (value) => seen.push(value),
  }));
  assert.equal(root.querySelector(".family-range").getAttribute("aria-busy"), "true");
  const input = root.querySelector("input");
  assert.equal(input.disabled, false, "a disabled input would drop keyboard focus");
  assert.equal(input.getAttribute("aria-disabled"), "true");
  for (const type of ["input", "change"]) {
    input.value = "60";
    input.dispatchEvent(new window.Event(type, { bubbles: true }));
    assert.equal(input.value, "20");
  }
  assert.deepEqual(seen, []);
  const off = mount(rangeControl({ label: "Exhaust fan", value: 0, valueText: "0%", disabled: true, onChange() {} }));
  assert.equal(off.querySelector("input").disabled, true);
  assert.ok(root.querySelector(".family-pending-indicator, .family-spinner, [class*=pending]"));
});

test("control row holds its copy and any control, and styles use family tokens", () => {
  const root = mount(controlRow({ label: "Chamber light", secondary: "On", icon: "mdi:lightbulb", control: html`<button>Turn off</button>` }));
  assert.equal(root.querySelector("strong").textContent, "Chamber light");
  assert.equal(root.querySelector("small").textContent, "On");
  assert.ok(root.querySelector(".family-control-end button"));
  assert.equal(mount(controlRow({ label: "Beep", control: "" })).querySelector("small"), null);
  assert.match(controlStyles.cssText, /var\(--family-surface\)/);
  assert.match(controlStyles.cssText, /width: 44px;\s+height: 44px;/);
});

/** A segmented control in the document whose card takes every choice. */
const segments = (options) => {
  const container = document.createElement("div");
  document.body.append(container);
  const seen = [];
  let value = options.value;
  const draw = () => render(segmentedControl({
    label: "Level the bed", options: ["auto", "on", "off"].map((key) => ({ value: key, label: key })),
    onChange: (next) => { seen.push(next); if (!options.refuse) { value = next; draw(); } },
    ...options, value,
  }), container);
  draw();
  const buttons = () => [...container.querySelectorAll("button")];
  const press = (key, init = {}) => {
    const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    (document.activeElement ?? container.querySelector("[role=radiogroup]")).dispatchEvent(event);
    return event;
  };
  return { container, seen, buttons, press, checked: () => buttons().map((b) => b.getAttribute("aria-checked")), stops: () => buttons().map((b) => b.tabIndex) };
};

test("segments are one radio group with one tab stop, and report only another choice", () => {
  const control = segments({ value: "auto" });
  const group = control.container.querySelector("[role=radiogroup]");
  assert.equal(group.getAttribute("aria-label"), "Level the bed");
  assert.deepEqual(control.checked(), ["true", "false", "false"]);
  assert.deepEqual(control.stops(), [0, -1, -1]);
  control.buttons()[0].click();
  assert.deepEqual(control.seen, [], "the current choice is not sent again");
  control.buttons()[2].click();
  assert.deepEqual(control.seen, ["off"]);
  assert.deepEqual(control.checked(), ["false", "false", "true"]);
  assert.deepEqual(control.stops(), [-1, -1, 0]);
  const unknown = segments({ value: undefined });
  assert.deepEqual(unknown.checked(), ["false", "false", "false"]);
  assert.deepEqual(unknown.stops(), [0, -1, -1], "without a choice Tab still enters the group");
});

test("arrow keys move the choice, wrap, skip disabled segments and follow the text direction", () => {
  const control = segments({ value: "auto" });
  control.buttons()[0].focus();
  assert.equal(control.press("ArrowRight").defaultPrevented, true);
  assert.equal(document.activeElement, control.buttons()[1]);
  control.press("ArrowDown");
  control.press("ArrowRight");
  control.press("ArrowLeft");
  control.press("ArrowUp");
  assert.deepEqual(control.seen, ["on", "off", "auto", "off", "on"]);
  assert.equal(control.press("ArrowLeft", { altKey: true }).defaultPrevented, false, "Alt+Left stays the browser's Back");
  assert.equal(control.press("a").defaultPrevented, false);
  assert.equal(control.seen.length, 5);

  const gap = segments({ value: 1, options: [{ value: 1, label: "1" }, { value: 10, label: "10", disabled: true }, { value: 50, label: "50 mm" }] });
  gap.buttons()[0].focus();
  gap.press("ArrowRight");
  assert.deepEqual(gap.seen, [50]);
  assert.equal(document.activeElement, gap.buttons()[2]);

  const rtl = segments({ value: "auto" });
  rtl.container.querySelector("[role=radiogroup]").style.direction = "rtl";
  rtl.buttons()[0].focus();
  rtl.press("ArrowLeft");
  rtl.press("ArrowRight");
  assert.deepEqual(rtl.seen, ["on", "auto"]);
});

test("a disabled segment says why, once per reason; a faulty one stays usable", () => {
  const flow = [
    { value: "standard", label: "Standard" },
    { value: "high", label: "High flow", disabled: true, reason: "other nozzles fitted" },
    { value: "tpu", label: "TPU", disabled: true, reason: "other nozzles fitted" },
    { value: "old", label: "Old", warning: "not updating" },
  ];
  const control = segments({ value: "high", options: flow });
  const [, high, , old] = control.buttons();
  assert.equal(high.disabled, true);
  assert.equal(high.getAttribute("aria-label"), "High flow, other nozzles fitted");
  assert.deepEqual([...control.container.querySelectorAll(".family-segmented-reason")].map((node) => node.textContent), ["High flow, TPU: other nozzles fitted"]);
  assert.deepEqual(control.stops(), [0, -1, -1, -1], "a disabled current choice is no tab stop");
  assert.equal(old.disabled, false);
  assert.equal(old.getAttribute("aria-label"), "Old, not updating");
  assert.ok(old.querySelector(".family-segment-warning"));
  assert.deepEqual(segments({ value: "auto", disabled: true }).buttons().map((button) => button.disabled), [true, true, true]);
  assert.equal(segments({ value: "auto" }).container.querySelector(".family-segmented-reason"), null);
});

test("pending segments mark the requested choice, keep the reported one, and ignore input", () => {
  const control = segments({ value: "auto", pending: "off" });
  const [auto, on, off] = control.buttons();
  assert.equal(control.container.querySelector("[role=radiogroup]").getAttribute("aria-busy"), "true");
  assert.equal(auto.getAttribute("aria-checked"), "true");
  assert.ok(off.querySelector(".family-pending-indicator"));
  assert.equal(auto.querySelector(".family-pending-indicator"), null);
  auto.focus();
  on.click();
  assert.equal(control.press("ArrowRight").defaultPrevented, true);
  assert.deepEqual(control.seen, []);
  assert.equal(document.activeElement, auto, "focus is kept");
  assert.equal(auto.disabled, false);
  assert.ok(segments({ value: "auto", pending: true }).buttons()[0].querySelector(".family-pending-indicator"));
  assert.ok(segments({ value: 5, pending: 0, options: [{ value: 0, label: "0" }, { value: 5, label: "5" }] }).buttons()[0].querySelector(".family-pending-indicator"), "0 is a value");
  const refused = segments({ value: "auto", refuse: true });
  refused.buttons()[1].click();
  assert.deepEqual(refused.checked(), ["true", "false", "false"], "the card decides what is chosen");
});

test("the whole switch row is one switch that asks for the opposite", () => {
  const seen = [];
  const mountSwitch = (options) => mount(switchRow({ label: "Record a timelapse", checked: false, onChange: (next) => seen.push(next), ...options })).querySelector("button");
  const off = mountSwitch({ secondary: "Saved on the printer", icon: "mdi:video" });
  assert.equal(off.getAttribute("role"), "switch");
  assert.equal(off.getAttribute("aria-checked"), "false");
  assert.equal(off.querySelector("strong").textContent, "Record a timelapse");
  assert.equal(off.querySelector("small").textContent, "Saved on the printer");
  assert.equal(off.querySelector(".family-row-disc ha-icon").icon, "mdi:video");
  assert.equal(off.classList.contains("family-surface"), false);
  off.click();
  mountSwitch({ checked: true, surface: true }).click();
  assert.deepEqual(seen, [true, false]);
  const busy = mountSwitch({ pending: true });
  assert.equal(busy.disabled, false, "a disabled button would drop keyboard focus");
  assert.equal(busy.getAttribute("aria-busy"), "true");
  assert.equal(busy.getAttribute("aria-disabled"), "true");
  assert.ok(busy.querySelector(".family-switch .family-pending-indicator"));
  busy.click();
  const disabled = mountSwitch({ disabled: true });
  assert.equal(disabled.disabled, true);
  disabled.click();
  assert.deepEqual(seen, [true, false]);
});

test("a navigation row announces its dialog and hands over the opener", () => {
  let opener;
  const row = mount(navigationRow({ label: "2 maintenance reminders", secondary: "Lubricate the rods", icon: "mdi:wrench-outline", tone: "warning", trailing: "New", onClick: (event) => { opener = event.currentTarget; } })).querySelector("button");
  assert.equal(row.getAttribute("aria-haspopup"), "dialog");
  assert.equal(row.hasAttribute("aria-label"), false);
  assert.ok(row.classList.contains("family-surface"));
  assert.equal(row.querySelector(".family-row-disc").dataset.tone, "warning");
  assert.equal(row.querySelector(".family-row-trailing").textContent, "New");
  assert.equal(row.querySelector(".family-row-next").icon, "mdi:chevron-right");
  row.click();
  assert.equal(opener, row);
  const plain = mount(navigationRow({ label: "Website", hasPopup: false, surface: false, disabled: true, ariaLabel: "Open the website", onClick() {} })).querySelector("button");
  assert.equal(plain.hasAttribute("aria-haspopup"), false);
  assert.equal(plain.classList.contains("family-surface"), false);
  assert.equal(plain.getAttribute("aria-label"), "Open the website");
  assert.equal(plain.querySelector(".family-row-disc"), null);
  assert.equal(plain.disabled, true);
});

test("new controls keep 44px targets, whole words, readable reasons and a direction-aware layout", () => {
  const css = controlStyles.cssText;
  assert.match(css, /\.family-segment \{[^}]*min-width: 44px;\s+min-height: 44px;/);
  assert.match(css, /grid-auto-columns: minmax\(min-content, 1fr\)/);
  assert.match(css, /-webkit-line-clamp: 2/);
  assert.match(css, /\.family-segment-label \{\s*line-height: 1\.25;/, "a tighter line cuts the tail of a g");
  assert.match(css, /\.family-segment\[aria-checked="true"\] \{[^}]*var\(--primary-color\) 14%/, "a stronger tint leaves the text under 4.5:1");
  assert.match(css, /\.family-row \{[^}]*min-height: 44px;/);
  // A card may dim its disabled buttons; the tile face and the second line must stay.
  assert.match(css, /\.family-row:disabled \{[^}]*opacity: 1;/);
  assert.match(css, /scaleX\(var\(--scale-direction, 1\)\)/);
  assert.doesNotMatch(css, /(?:^|[\s;{])(?:left|right|margin-left|margin-right|padding-left|padding-right):/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.family-switch,\s*\.family-switch::before \{\s*transition: none;/);
});

test("fields are 44px high with 16px text, a focus ring and hooks for a card's own look", () => {
  const css = fieldStyles.cssText;
  assert.match(css, /\.family-input \{[^}]*min-height: 44px;[^}]*font-size: 16px;/);
  assert.match(css, /\.family-check \{[^}]*min-height: 44px;/);
  assert.match(css, /\.family-input:focus-visible,\s*\.family-check input:focus-visible \{\s*outline: 3px solid var\(--primary-color\)/);
  for (const hook of ["background", "border", "radius"]) assert.match(css, new RegExp(`var\\(--family-field-${hook}, `));
  assert.match(css, /padding-inline-start: 38px/);
});

test("the focus ring of a segment stays inside it in a dialog too, where the track would cut it", () => {
  assert.match(controlStyles.cssText, /\.family-segmented \.family-segment:focus-visible \{\s*outline: 3px solid var\(--primary-color\);\s*outline-offset: -3px;/);
});
