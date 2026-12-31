import { css, html, nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { pendingIndicator, rowCopy, rowDisc, type RowDiscOptions } from "./components.js";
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

export interface RangeControlOptions extends RowDiscOptions {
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
  const min = options.min ?? 0;
  const max = options.max ?? 100;
  const fill = (value: number) => `--family-range-fill: ${max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0}`;
  const handle = (event: Event, apply?: (value: number) => unknown) => {
    const input = event.target as HTMLInputElement;
    if (options.pending) input.value = String(options.value);
    else apply?.(Number(input.value));
    // The filled part follows the thumb, also for a card that does not render while dragging.
    input.setAttribute("style", fill(Number(input.value)));
  };
  return html`<label
    class="family-range ${options.icon ? "with-disc" : ""} ${options.className || ""}"
    aria-busy=${options.pending ? "true" : "false"}
  >
    ${rowDisc(options)}<span class="family-range-head"
      ><span class="family-range-label">${options.label}</span
      ><span class="family-range-value"
        >${options.pending ? pendingIndicator() : nothing}<strong>${options.valueText}</strong></span
      ></span
    >
    <input
      type="range"
      aria-label=${options.label}
      aria-valuetext=${options.valueText}
      min=${min}
      max=${max}
      step=${options.step ?? 1}
      .value=${live(String(options.value))}
      style=${live(fill(options.value))}
      ?disabled=${!!options.disabled}
      aria-disabled=${options.disabled || options.pending ? "true" : "false"}
      @input=${(event: Event) => handle(event, options.onInput)}
      @change=${(event: Event) => handle(event, options.onChange)}
    />
  </label>`;
}

/** One setting: name and reading at the start, its control at the end; wraps when narrow. */
export function controlRow(options: RowDiscOptions & {
  label: string;
  secondary?: unknown;
  control: unknown;
  /**
   * The id of the one field in `control`: the disc and the name become its label, so a tap on
   * them reaches the field.
   */
  for?: string;
  className?: string;
}): TemplateResult {
  const name = html`${rowDisc(options)}${rowCopy(options.label, options.secondary)}`;
  return html`<div class="family-control-row ${options.className || ""}">
    ${options.for ? html`<label class="family-control-label" for=${options.for}>${name}</label>` : name}
    <div class="family-control-end">${options.control}</div>
  </div>`;
}

export interface SegmentedOption<T extends string | number = string> {
  value: T;
  label: string;
  /** Accessible name when the visible word lacks context, e.g. "Edit home curve". */
  ariaLabel?: string;
  disabled?: boolean;
  /** Why it is disabled: shown under the control and read out with the option. */
  reason?: string;
  /** A fault that does not stop the choice, e.g. "not updating": a dot, named for a screen reader. */
  warning?: string;
}

export interface SegmentedControlOptions<T extends string | number = string> {
  /** What is chosen, e.g. "Level the bed". */
  label: string;
  options: readonly SegmentedOption<T>[];
  /** The current choice. A value that is not an option selects nothing. */
  value: T | null | undefined;
  /** Runs only for another choice than the current one. */
  onChange: (value: T) => unknown;
  disabled?: boolean;
  /**
   * A command is on its way: input is ignored and focus stays. Pass the requested value to mark
   * its segment while `value` still says what the device reports; `true` marks the current one.
   */
  pending?: boolean | T;
  /**
   * `manual`: an arrow key only moves the focus, and Enter, Space or a click chooses. For a choice
   * that commands a device at once. Default `auto`, as native radio buttons.
   */
  activation?: "auto" | "manual";
  className?: string;
}

/**
 * One choice out of a few, as a radio group: Tab enters at the current choice, and an arrow key
 * moves the choice, as with native radio buttons, or only the focus with `activation: "manual"`.
 */
export function segmentedControl<T extends string | number>(
  options: SegmentedControlOptions<T>,
): TemplateResult {
  const { value } = options;
  const busy = options.pending !== undefined && options.pending !== false;
  const marked = options.pending === true ? value : options.pending;
  const enabled = options.options.filter((option) => !options.disabled && !option.disabled);
  const tabStop = enabled.find((option) => option.value === value) ?? enabled[0];
  const choose = (option: SegmentedOption<T>) => {
    if (!busy && option.value !== value) options.onChange(option.value);
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const group = event.currentTarget as HTMLElement;
    const forward = getComputedStyle(group).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const step = ["ArrowDown", forward].includes(event.key)
      ? 1
      : ["ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    if (busy) return;
    const buttons = [...group.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const next = (buttons.indexOf(event.target as HTMLButtonElement) + step + buttons.length) % buttons.length;
    buttons[next].focus();
    if (options.activation === "manual") tabTo(buttons, buttons[next]);
    else choose(enabled[next]);
  };
  // One Tab stop: the option with the focus, and the chosen one again once the focus has left.
  const tabTo = (buttons: Iterable<HTMLButtonElement>, stop: HTMLElement | undefined) => {
    for (const button of buttons) button.tabIndex = button === stop ? 0 : -1;
  };
  const onFocusout = (event: FocusEvent) => {
    const group = event.currentTarget as HTMLElement;
    if (group.contains(event.relatedTarget as Node | null)) return;
    const buttons = [...group.querySelectorAll<HTMLButtonElement>("button")];
    tabTo(buttons, buttons[tabStop ? options.options.indexOf(tabStop) : 0]);
  };
  const reasons = new Map<string, string[]>();
  for (const { disabled, reason, label } of options.options)
    if (disabled && reason) reasons.set(reason, [...(reasons.get(reason) || []), label]);
  return html`<div
    class="family-segmented ${options.className || ""}"
    role="radiogroup"
    aria-label=${options.label}
    aria-busy=${busy ? "true" : "false"}
    aria-disabled=${options.disabled || busy ? "true" : "false"}
    @keydown=${onKeydown}
    @focusout=${options.activation === "manual" ? onFocusout : nothing}
  >
    <div class="family-segmented-track">
      ${options.options.map((option) => {
        const note = option.disabled ? option.reason : option.warning;
        const spoken = option.ariaLabel || option.label;
        const name = note ? `${spoken}, ${note}` : spoken;
        return html`<button
          type="button"
          class="family-segment"
          role="radio"
          aria-checked=${option.value === value ? "true" : "false"}
          aria-label=${name}
          title=${name}
          tabindex=${option === tabStop ? "0" : "-1"}
          ?disabled=${!!options.disabled || !!option.disabled}
          @click=${() => choose(option)}
        >
          <span class="family-segment-label">${option.label}</span>${busy && option.value === marked
            ? pendingIndicator()
            : !option.disabled && option.warning
              ? html`<span class="family-segment-warning" aria-hidden="true"></span>`
              : nothing}
        </button>`;
      })}
    </div>
    ${[...reasons].map(
      ([reason, labels]) =>
        html`<small class="family-segmented-reason" aria-hidden="true">${labels.join(", ")}: ${reason}</small>`,
    )}
  </div>`;
}

export interface SwitchRowOptions {
  label: string;
  /** Second line, e.g. what it does or why it is disabled. It stays readable while disabled. */
  secondary?: unknown;
  icon?: string;
  /** Accessible name when the visible text lacks context. */
  ariaLabel?: string;
  /** What is set now; `onChange` receives the opposite. */
  checked: boolean;
  onChange: (checked: boolean) => unknown;
  disabled?: boolean;
  /** The command is on its way: the thumb shows it, input is ignored and focus stays. */
  pending?: boolean;
  /** A tile of its own instead of a row inside one. Default false. */
  surface?: boolean;
  className?: string;
}

/** A setting that is on or off. The whole row is the switch. */
export function switchRow(options: SwitchRowOptions): TemplateResult {
  return html`<button
    type="button"
    class="family-row family-switch-row ${options.surface ? "family-surface" : ""} ${options.className || ""}"
    role="switch"
    aria-label=${ifDefined(options.ariaLabel)}
    aria-checked=${options.checked ? "true" : "false"}
    aria-busy=${options.pending ? "true" : "false"}
    aria-disabled=${options.disabled || options.pending ? "true" : "false"}
    ?disabled=${!!options.disabled}
    @click=${() => {
      if (!options.pending) options.onChange(!options.checked);
    }}
  >
    ${rowDisc({ icon: options.icon })}${rowCopy(options.label, options.secondary)}<span class="family-switch" aria-hidden="true"
      >${options.pending ? pendingIndicator() : nothing}</span
    >
  </button>`;
}

export interface NavigationRowOptions extends RowDiscOptions {
  label: string;
  secondary?: unknown;
  /** `data-nav`, for the card's own tests and focus handling. */
  id?: string;
  /** Before the chevron, e.g. a value or a small chart. */
  trailing?: unknown;
  /** Pass `event.currentTarget` to `flow.open`, so closing returns focus to the row. */
  onClick: (event: MouseEvent) => unknown;
  /** The row opens a dialog, and says so. `false` for a row that leads elsewhere. */
  hasPopup?: "dialog" | false;
  /** Accessible name when the visible text lacks context. */
  ariaLabel?: string;
  disabled?: boolean;
  /** A tile of its own. Default true; `false` for a row inside a tile. */
  surface?: boolean;
  className?: string;
}

/** Opens a page of the card's dialog: what it is, a line about it, and a chevron. */
export function navigationRow(options: NavigationRowOptions): TemplateResult {
  return html`<button
    type="button"
    class="family-row family-navigation-row ${options.surface === false ? "" : "family-surface"} ${options.className || ""}"
    data-nav=${ifDefined(options.id)}
    aria-label=${ifDefined(options.ariaLabel)}
    aria-haspopup=${ifDefined(options.hasPopup === false ? undefined : "dialog")}
    ?disabled=${!!options.disabled}
    @click=${options.onClick}
  >
    ${rowDisc(options)}${rowCopy(options.label, options.secondary)}${options.trailing
      ? html`<span class="family-row-trailing">${options.trailing}</span>`
      : nothing}<ha-icon class="family-row-next" .icon=${UI_ICONS.next} aria-hidden="true"></ha-icon>
  </button>`;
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
    /* Quick presses do not zoom the page. */
    touch-action: manipulation;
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
  /* The disc stands beside both lines, as in the rows around it. */
  .family-range.with-disc {
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 12px;
  }
  .family-range.with-disc > .family-row-disc {
    grid-row: 1 / span 2;
    align-self: center;
  }
  .family-range-label {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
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
  /* The track and fill of levelMeter with a thumb on it: the browser's own track is nearly black
     in a light theme and brown in a dark one. */
  .family-range input {
    --thumb: 20px;
    --stop: calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--family-range-fill, 0));
    --rail: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
    --fill: var(--family-range-color, var(--primary-color));
    --to: right;
    -webkit-appearance: none;
    appearance: none;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: 44px;
    margin: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    /* Vertical page scrolling still starts on the slider. */
    touch-action: pan-y;
  }
  .family-range input:dir(rtl) {
    --to: left;
  }
  .family-range input::-webkit-slider-runnable-track {
    box-sizing: border-box;
    height: 6px;
    border-radius: 999px;
    background: linear-gradient(to var(--to), var(--fill) var(--stop), var(--rail) var(--stop));
    /* Forced colours drop the fill. */
    outline: 1px solid transparent;
  }
  .family-range input::-moz-range-track {
    box-sizing: border-box;
    height: 6px;
    border-radius: 999px;
    background: linear-gradient(to var(--to), var(--fill) var(--stop), var(--rail) var(--stop));
    outline: 1px solid transparent;
  }
  .family-range input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    box-sizing: border-box;
    width: var(--thumb);
    height: var(--thumb);
    margin-top: calc((6px - var(--thumb)) / 2);
    border: 1px solid transparent;
    border-radius: 50%;
    background: var(--fill);
    background-clip: border-box;
  }
  .family-range input::-moz-range-thumb {
    box-sizing: border-box;
    width: var(--thumb);
    height: var(--thumb);
    border: 1px solid transparent;
    border-radius: 50%;
    background: var(--fill);
    background-clip: border-box;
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
  .family-control-label {
    display: flex;
    flex: 1 1 124px;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 44px;
    cursor: pointer;
  }
  /* The name keeps a narrow column before its control moves to the next line. */
  .family-control-copy {
    display: grid;
    flex: 1 1 76px;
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

  .family-segmented {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  /* Equal columns. One whose longest word does not fit takes what it needs from the others, and
     only a row of words that cannot fit at all scrolls. */
  .family-segmented-track {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(min-content, 1fr);
    overflow-x: auto;
    scrollbar-width: none;
    gap: 4px;
    box-sizing: border-box;
    min-width: 0;
    padding: 3px;
    border-radius: var(--family-segmented-radius, var(--tile-border-radius, 12px));
    background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
  }
  .family-segment {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 44px;
    min-height: 44px;
    margin: 0;
    padding: 4px 8px;
    border: 0;
    border-radius: calc(var(--family-segmented-radius, var(--tile-border-radius, 12px)) - 3px);
    color: var(--secondary-text-color);
    background: transparent;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.15;
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
  }
  .family-segment[aria-checked="true"] {
    color: var(--primary-text-color);
    background: color-mix(in srgb, var(--primary-color) 14%, transparent);
    box-shadow: inset 0 0 0 1px var(--family-segmented-ring, var(--family-accent-text));
    /* Forced colours drop the tint and the ring. */
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .family-segmented[aria-busy="true"] .family-segment {
    cursor: progress;
  }
  .family-segment:disabled {
    cursor: default;
    opacity: 0.45;
  }
  /* A narrow segment wraps its label onto a second line before it is cut; the title has it all.
     The clip needs the line height: 1.15 cuts the tail of a "g". */
  .family-segment-label {
    line-height: 1.25;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    min-width: 0;
    overflow: hidden;
  }
  /* In the corner, so neither takes width from the label. */
  .family-segment-warning,
  .family-segment .family-pending-indicator {
    position: absolute;
    top: 4px;
    inset-inline-end: 4px;
  }
  .family-segment-warning {
    top: 6px;
    inset-inline-end: 6px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--family-warning);
  }
  .family-segment .family-pending-indicator {
    width: 10px;
    height: 10px;
  }
  .family-segmented-reason {
    color: var(--secondary-text-color);
    font-size: 12px;
    line-height: 1.5;
  }
  /* Two classes: inside a dialog its own ring lies outside the button, where the scrolling track would cut it. */
  .family-segmented .family-segment:focus-visible {
    outline: 3px solid var(--primary-color);
    outline-offset: -3px;
  }

  .family-row {
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: var(--primary-text-color);
    background: transparent;
    font: inherit;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
  }
  .family-row.family-surface {
    min-height: 48px;
    padding: 10px 12px;
    border-radius: var(--tile-border-radius, 12px);
    background: var(--family-tile);
  }
  .family-row:focus-visible {
    outline: 3px solid var(--primary-color);
    outline-offset: 2px;
  }
  .family-row[aria-busy="true"] {
    cursor: progress;
  }
  /* Only the contents fade, also where the card dims its disabled buttons: a see-through tile
     would show a neighbour's glow, and the second line may say why the row is disabled. */
  .family-row:disabled {
    cursor: default;
    opacity: 1;
  }
  .family-row:disabled > :not(.family-control-copy),
  .family-row:disabled strong {
    opacity: 0.45;
  }
  .family-row-disc {
    display: grid;
    flex: none;
    place-items: center;
    width: var(--family-row-disc-size, 36px);
    height: var(--family-row-disc-size, 36px);
    border-radius: 50%;
    color: var(--secondary-text-color);
    background: var(--disc-rest);
  }
  .family-row-disc[data-tone]:not([data-tone="neutral"]) {
    color: var(--family-tone);
    background: color-mix(in srgb, var(--family-tone) 16%, transparent);
  }
  .family-row-disc ha-icon,
  .family-row-next {
    display: flex;
    flex: none;
    width: var(--family-row-icon-size, 20px);
    height: var(--family-row-icon-size, 20px);
    --mdc-icon-size: var(--family-row-icon-size, 20px);
  }
  .family-row-trailing {
    flex: 0 1 auto;
    min-width: 0;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    text-align: end;
  }
  .family-row-next {
    color: var(--secondary-text-color);
    /* Home Assistant sets -1 for right-to-left languages. */
    transform: scaleX(var(--scale-direction, 1));
  }

  .family-switch {
    --switch-w: var(--family-switch-width, 44px);
    --switch-h: var(--family-switch-height, 26px);
    --thumb: calc(var(--switch-h) - 6px);
    position: relative;
    flex: none;
    width: var(--switch-w);
    height: var(--switch-h);
    border-radius: 999px;
    background: color-mix(in srgb, var(--secondary-text-color) 34%, transparent);
    transition: background-color 0.15s ease;
    forced-color-adjust: none;
  }
  .family-switch::before,
  .family-switch .family-pending-indicator {
    position: absolute;
    top: 3px;
    inset-inline-start: 3px;
    width: var(--thumb);
    height: var(--thumb);
  }
  .family-switch::before {
    content: "";
    border-radius: 50%;
    background: var(--text-primary-color, #fff);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
    transition: inset-inline-start 0.15s ease;
  }
  .family-switch .family-pending-indicator {
    color: var(--primary-color);
  }
  [aria-checked="true"] > .family-switch {
    background: var(--primary-color);
  }
  [aria-checked="true"] > .family-switch::before,
  [aria-checked="true"] > .family-switch .family-pending-indicator {
    inset-inline-start: calc(var(--switch-w) - var(--thumb) - 3px);
  }

  @media (hover: hover) {
    .family-segment:not(:disabled):not([aria-checked="true"]):hover {
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .family-switch,
    .family-switch::before {
      transition: none;
    }
  }
`;
