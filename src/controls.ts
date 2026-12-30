import { css, html, nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { pendingIndicator } from "./components.js";
import { UI_ICONS } from "./primitives.js";

/**
 * Setting controls shared by cards that change a device value. Templates only:
 * the card decides bounds, validation, commands and confirmation.
 */

export interface ValueStepperOptions {
  /** What is adjusted, e.g. "Bed temperature". Names the group and both buttons. */
  label: string;
  /** Formatted value for the read-only form. */
  value: string;
  unit?: string;
  onStep: (direction: -1 | 1) => unknown;
  canDecrease?: boolean;
  canIncrease?: boolean;
  disabled?: boolean;
  pending?: boolean;
  /** Turns the value into a number field, for ranges too wide to step through. */
  field?: {
    value: number | undefined;
    min?: number;
    max?: number;
    step?: number;
    /** While typing: update a local draft only, e.g. to enable a Set button. Not clamped. */
    onInput?: (value: number) => unknown;
    onChange: (value: number) => unknown;
  };
  className?: string;
}

/**
 * Minus, value, plus in one pill. The field is not re-synchronised on every render:
 * Home Assistant re-renders cards every few seconds, which must not undo typing.
 */
export function valueStepper(options: ValueStepperOptions): TemplateResult {
  const { field } = options;
  const blocked = !!options.disabled || !!options.pending;
  const button = (direction: -1 | 1, allowed: boolean) => html`<button
    type="button"
    data-step=${direction < 0 ? "down" : "up"}
    aria-label=${`${direction < 0 ? "Decrease" : "Increase"} ${options.label}`}
    ?disabled=${blocked || !allowed}
    @click=${() => options.onStep(direction)}
  >
    <ha-icon .icon=${direction < 0 ? UI_ICONS.remove : UI_ICONS.add} aria-hidden="true"></ha-icon>
  </button>`;
  return html`<div
    class="family-stepper ${options.className || ""}"
    role="group"
    aria-label=${options.label}
    aria-busy=${options.pending ? "true" : "false"}
  >
    ${button(-1, options.canDecrease !== false)}
    ${field
      ? html`<label class="family-stepper-field"
          ><input
            type="number"
            inputmode="numeric"
            aria-label=${options.unit ? `${options.label}, ${options.unit}` : options.label}
            min=${ifDefined(field.min)}
            max=${ifDefined(field.max)}
            step=${ifDefined(field.step)}
            .value=${field.value === undefined ? "" : String(field.value)}
            ?disabled=${blocked}
            @input=${(event: Event) => {
              const typed = (event.target as HTMLInputElement).valueAsNumber;
              if (Number.isFinite(typed)) field.onInput?.(typed);
            }}
            @change=${(event: Event) => {
              const input = event.target as HTMLInputElement;
              const next = input.value.trim() === "" ? NaN : Number(input.value);
              // An empty or invalid entry restores the current value instead of sending zero.
              if (!Number.isFinite(next)) {
                input.value = field.value === undefined ? "" : String(field.value);
                return;
              }
              const bounded = Math.min(field.max ?? next, Math.max(field.min ?? next, next));
              input.value = String(bounded);
              field.onChange(bounded);
            }}
          />${options.unit ? html`<span aria-hidden="true">${options.unit}</span>` : nothing}</label
        >`
      : html`<output
          >${options.value}${options.unit ? html`<small>${options.unit}</small>` : nothing}</output
        >`}
    ${button(1, options.canIncrease !== false)}
  </div>`;
}

export interface RangeControlOptions {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** Visible and spoken value, e.g. "60%". */
  valueText: string;
  disabled?: boolean;
  pending?: boolean;
  /** While dragging: update a local draft only, never send a command. */
  onInput?: (value: number) => unknown;
  /** On release or key press: the chosen value. */
  onChange: (value: number) => unknown;
  className?: string;
}

/**
 * Labelled slider. `onChange` fires once per gesture, so a drag sends one command. While
 * pending it ignores input but stays focusable: disabling it would drop keyboard focus
 * after every arrow key.
 */
export function rangeControl(options: RangeControlOptions): TemplateResult {
  const handle = (event: Event, apply?: (value: number) => unknown) => {
    const input = event.target as HTMLInputElement;
    if (options.pending) input.value = String(options.value);
    else apply?.(Number(input.value));
  };
  return html`<label
    class="family-range ${options.className || ""}"
    aria-busy=${options.pending ? "true" : "false"}
  >
    <span class="family-range-head"
      ><span>${options.label}</span
      ><span class="family-range-value"
        >${options.pending ? pendingIndicator() : nothing}<strong>${options.valueText}</strong></span
      ></span
    >
    <input
      type="range"
      aria-label=${options.label}
      aria-valuetext=${options.valueText}
      min=${options.min ?? 0}
      max=${options.max ?? 100}
      step=${options.step ?? 1}
      .value=${live(String(options.value))}
      ?disabled=${!!options.disabled}
      aria-disabled=${options.disabled || options.pending ? "true" : "false"}
      @input=${(event: Event) => handle(event, options.onInput)}
      @change=${(event: Event) => handle(event, options.onChange)}
    />
  </label>`;
}

/** One setting: name and reading at the start, its control at the end; wraps when narrow. */
export function controlRow(options: {
  label: string;
  secondary?: unknown;
  icon?: string;
  control: unknown;
  className?: string;
}): TemplateResult {
  return html`<div class="family-control-row ${options.className || ""}">
    ${options.icon
      ? html`<ha-icon .icon=${options.icon} aria-hidden="true"></ha-icon>`
      : nothing}<span class="family-control-copy"
      ><strong>${options.label}</strong>${options.secondary
        ? html`<small>${options.secondary}</small>`
        : nothing}</span
    >
    <div class="family-control-end">${options.control}</div>
  </div>`;
}

export const controlStyles = css`
  .family-stepper {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    gap: 3px;
    padding: 3px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
  }
  .family-stepper button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: inherit;
    background: var(--family-surface);
    cursor: pointer;
  }
  .family-stepper button:disabled {
    cursor: default;
    opacity: 0.45;
  }
  .family-stepper output,
  .family-stepper-field {
    display: inline-flex;
    align-items: baseline;
    justify-content: center;
    min-width: 49px;
    gap: 2px;
    font-size: 14px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }
  .family-stepper output small,
  .family-stepper-field span {
    color: var(--secondary-text-color);
    font-size: 12px;
    font-weight: 500;
  }
  .family-stepper-field input {
    box-sizing: border-box;
    width: 4ch;
    min-width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: inherit;
    background: transparent;
    font: inherit;
    /* 16px keeps iOS from zooming the page when the field takes focus. */
    font-size: 16px;
    text-align: end;
    appearance: textfield;
    -moz-appearance: textfield;
  }
  .family-stepper-field input::-webkit-inner-spin-button,
  .family-stepper-field input::-webkit-outer-spin-button {
    margin: 0;
    appearance: none;
    -webkit-appearance: none;
  }
  .family-stepper button:focus-visible,
  .family-stepper-field input:focus-visible,
  .family-range input:focus-visible {
    outline: 3px solid var(--primary-color);
    outline-offset: 2px;
  }
  .family-range {
    display: grid;
    min-width: 0;
    font-size: 13px;
  }
  .family-range-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 24px;
  }
  .family-range-value {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-variant-numeric: tabular-nums;
  }
  .family-range input {
    width: 100%;
    height: 44px;
    margin: 0;
    accent-color: var(--primary-color);
    cursor: pointer;
    /* Vertical page scrolling still starts on the slider. */
    touch-action: pan-y;
  }
  .family-range input[aria-disabled="true"] {
    cursor: default;
    opacity: 0.45;
  }
  .family-control-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    min-height: 44px;
  }
  .family-control-copy {
    display: grid;
    flex: 1 1 120px;
    gap: 2px;
    min-width: 0;
  }
  .family-control-copy strong {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .family-control-copy small {
    color: var(--secondary-text-color);
    font-size: 12px;
    line-height: 1.5;
  }
  .family-control-end {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-inline-start: auto;
  }
`;
