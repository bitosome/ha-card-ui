import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost" });
for (const key of ["window", "document", "Document", "HTMLElement", "Element", "customElements", "CSSStyleSheet", "Event", "CustomEvent"]) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
}
const { render, html } = await import("lit");
const { valueStepper, rangeControl, controlRow, controlStyles } = await import("../dist/index.js");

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
