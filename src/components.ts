import { css, html, nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { UI_ICONS } from "./primitives.js";
import { meterStyles } from "./meter.js";
import type { DeviceTileTone } from "./tile.js";

export type Tone =
  | "neutral"
  | "accent"
  | "success"
  | "caution"
  | "warning"
  | "error"
  | "unavailable";
/** Primary is filled, secondary is subdued, quiet is transparent for tools, destructive is error-tinted. */
export type ActionEmphasis = "primary" | "secondary" | "quiet" | "destructive";
/** Severity icons used by `notice()` when the caller does not pass its own. */
export const TONE_ICONS: Partial<Record<Tone, string>> = {
  accent: "mdi:information-outline",
  success: "mdi:check-circle-outline",
  caution: "mdi:alert-outline",
  warning: "mdi:alert-outline",
  error: "mdi:alert-circle-outline",
  unavailable: "mdi:help-circle-outline",
};
const icon = (name?: string) =>
  name ? html`<ha-icon .icon=${name} aria-hidden="true"></ha-icon>` : nothing;
/** Decorative busy marker; the owning control supplies its pending label and aria-busy. */
export function pendingIndicator() {
  return html`<span class="family-pending-indicator" aria-hidden="true"></span>`;
}

export interface RowDiscOptions {
  icon?: string;
  /** Tints the disc: `accent` for a choice in use, `warning` for a reminder. */
  tone?: Tone;
  /** The thing is at work or switched on: the disc is filled, as in its tile. */
  on?: boolean;
  /** The fill while on, as in `deviceTile`. */
  activeTone?: DeviceTileTone;
}

/** The icon at the start of a row. The row templates draw it; a card needs it only for a row of its own. */
export function rowDisc(options: RowDiscOptions) {
  return options.icon
    ? html`<span
        class=${options.on ? "family-row-disc on" : "family-row-disc"}
        data-tone=${options.on ? "neutral" : options.tone || "neutral"}
        data-device-tone=${ifDefined(options.on ? options.activeTone || "on" : undefined)}
        >${icon(options.icon)}</span
      >`
    : nothing;
}
/** Name with a quieter second line, for every row template. */
export const rowCopy = (label: string, secondary?: unknown) => html`<span class="family-control-copy"
  ><strong>${label}</strong>${secondary ? html`<small>${secondary}</small>` : nothing}</span
>`;

export interface FactRowOptions {
  label: string;
  /** Formatted value, or a template such as a chip. */
  value: unknown;
  unit?: string;
  /** Not available or not set up: said quietly. */
  missing?: boolean;
  /** Opens the entity, or the page the value belongs to. */
  onClick?: (event: MouseEvent) => unknown;
  /** Accessible name when the visible text lacks context, e.g. where the click leads. */
  ariaLabel?: string;
  hasPopup?: "dialog";
  className?: string;
}

/**
 * A plain fact on a Details page: label, then value at the end. Facts have no icon, because the
 * eye goes down the values. Put them in `.family-facts` inside a `.family-group`.
 */
export function factRow(options: FactRowOptions): TemplateResult {
  const content = html`<span class="family-fact-label">${options.label}</span
    ><strong class=${options.missing ? "family-fact-value family-unavailable" : "family-fact-value"}
      >${options.value}${options.unit && !options.missing ? html`<small>&nbsp;${options.unit}</small>` : nothing}</strong
    >`;
  const classes = `family-fact ${options.className || ""}`.trim();
  return options.onClick
    ? html`<button
        type="button"
        class=${classes}
        aria-label=${ifDefined(options.ariaLabel)}
        aria-haspopup=${ifDefined(options.hasPopup)}
        @click=${options.onClick}
      >${content}<ha-icon class="family-row-next" .icon=${UI_ICONS.next} aria-hidden="true"></ha-icon></button>`
    : html`<div class=${classes}>${content}</div>`;
}

export interface ActionPillOptions {
  label: string;
  icon?: string;
  onClick: () => unknown;
  /** Shorthand for `emphasis: "primary"`. */
  primary?: boolean;
  /** Shorthand for `emphasis: "destructive"`. */
  destructive?: boolean;
  emphasis?: ActionEmphasis;
  disabled?: boolean;
  /** The command is on its way: a second press is ignored and focus stays. Wins over `disabled`. */
  pending?: boolean;
  pendingLabel?: string;
  title?: string;
  /** Accessible name when the visible label lacks context, e.g. the target. */
  ariaLabel?: string;
  /** Receives focus when the shared dialog opens, e.g. Cancel in a destructive confirmation. */
  initialFocus?: boolean;
  hasPopup?: "dialog" | "menu" | "listbox";
  className?: string;
}

function emphasisOf(options: Pick<ActionPillOptions, "emphasis" | "primary" | "destructive">): string {
  if (options.emphasis && options.emphasis !== "secondary") return options.emphasis;
  return [options.primary ? "primary" : "", options.destructive ? "destructive" : ""]
    .filter(Boolean)
    .join(" ");
}

export function actionPill(options: ActionPillOptions) {
  return html`<button
    type="button"
    class="family-action ${emphasisOf(options)} ${options.className || ""}"
    title=${options.title || options.label}
    aria-label=${ifDefined(options.ariaLabel)}
    aria-haspopup=${ifDefined(options.hasPopup)}
    ?data-family-initial-focus=${!!options.initialFocus}
    ?disabled=${!!options.disabled && !options.pending}
    aria-disabled=${options.disabled || options.pending ? "true" : "false"}
    aria-busy=${options.pending ? "true" : "false"}
    @click=${options.pending ? nothing : options.onClick}
  >
    ${options.pending ? pendingIndicator() : icon(options.icon)}${options.pending
      ? options.pendingLabel || "Saving…"
      : options.label}
  </button>`;
}
/**
 * Toggle pill: an enabled/selected state inside one pill. Pressed, it is tinted and outlined like
 * the current choice of `segmentedControl`, so it does not rely on colour alone.
 */
export function togglePill(options: {
  label: string;
  pressed: boolean;
  onClick: () => unknown;
  icon?: string;
  disabled?: boolean;
  /** As in `actionPill`. */
  pending?: boolean;
  title?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const leading = options.pending ? pendingIndicator() : icon(options.icon);
  return html`<button
    type="button"
    class="family-action family-toggle ${options.className || ""}"
    aria-pressed=${options.pressed ? "true" : "false"}
    title=${options.title || options.label}
    aria-label=${ifDefined(options.ariaLabel)}
    ?disabled=${!!options.disabled && !options.pending}
    aria-disabled=${options.disabled || options.pending ? "true" : "false"}
    aria-busy=${options.pending ? "true" : "false"}
    @click=${options.pending ? nothing : options.onClick}
  >
    ${leading}<span>${options.label}</span>
  </button>`;
}

export function stateChip(options: {
  label: string;
  icon?: string;
  tone?: Tone;
  onClick?: () => unknown;
  title?: string;
  /** Accessible name when the visible label is abbreviated, e.g. "Front left door open". */
  ariaLabel?: string;
  /** Second, quieter line such as a time or constraint. */
  secondary?: string;
  hasPopup?: "dialog" | "menu" | "listbox";
  className?: string;
}) {
  const spoken = options.ariaLabel
    ? [options.ariaLabel, options.secondary].filter(Boolean).join(", ")
    : undefined;
  const contents = html`${icon(options.icon)}<span
      class="family-chip-text"
      aria-hidden=${ifDefined(spoken ? "true" : undefined)}
      ><span>${options.label}</span>${options.secondary
        ? html`<span class="family-chip-secondary">${options.secondary}</span>`
        : nothing}</span
    >${spoken && !options.onClick
      ? html`<span class="family-visually-hidden">${spoken}</span>`
      : nothing}`;
  const classes = `family-chip ${options.className || ""}`;
  return options.onClick
    ? html`<button
        type="button"
        class=${classes}
        data-tone=${options.tone || "neutral"}
        title=${options.title || options.label}
        aria-label=${ifDefined(spoken)}
        aria-haspopup=${ifDefined(options.hasPopup)}
        @click=${options.onClick}
      >
        ${contents}
      </button>`
    : html`<span
        class=${classes}
        data-tone=${options.tone || "neutral"}
        title=${options.title || options.label}
        >${contents}</span
      >`;
}
type NoticeAction = Omit<ActionPillOptions, "label" | "onClick"> & {
  label: string;
  onClick: () => unknown;
};

export function notice(options: {
  message: string;
  tone?: Tone;
  /** Short bold reason shown before the message. */
  title?: string;
  /** Severity icon; defaults to the tone's icon. Pass `false` to omit it. */
  icon?: string | false;
  /** Extra content below the message, such as a list of affected items. */
  body?: unknown;
  action?: NoticeAction;
  /** Additional recovery actions after `action`. */
  actions?: NoticeAction[];
  /** Polite updates use status; timely failures use alert. Defaults by tone. */
  role?: "status" | "alert";
  className?: string;
}) {
  const tone = options.tone || "neutral";
  const iconName = options.icon === false ? undefined : options.icon || TONE_ICONS[tone];
  const actions = [...(options.action ? [options.action] : []), ...(options.actions || [])];
  return html`<div
    class="family-notice ${options.className || ""}"
    data-tone=${tone}
    role=${options.role || (tone === "error" ? "alert" : "status")}
  >
    ${iconName
      ? html`<ha-icon class="family-notice-icon" .icon=${iconName} aria-hidden="true"></ha-icon>`
      : nothing}<div class="family-notice-content">
      ${options.title
        ? html`<strong class="family-notice-title">${options.title}</strong>`
        : nothing}<span class="family-notice-message">${options.message}</span>${options.body
        ? html`<div class="family-notice-body">${options.body}</div>`
        : nothing}
    </div>${actions.length
      ? html`<div class="family-notice-actions">${actions.map((action) => actionPill(action))}</div>`
      : nothing}
  </div>`;
}

/**
 * Loading, empty and failed states for history or other asynchronous data.
 * `No activity yet` and `Could not load activity` stay distinct; failures offer one retry label.
 */
export function asyncState(options: {
  state: "loading" | "empty" | "error";
  message?: string;
  onRetry?: () => unknown;
  retryLabel?: string;
  retrying?: boolean;
}): TemplateResult {
  if (options.state === "loading") {
    return html`<div class="family-async-state" role="status">
      ${pendingIndicator()}<span>${options.message || "Loading…"}</span>
    </div>`;
  }
  if (options.state === "empty") {
    return html`<div class="family-async-state" role="status">
      <span>${options.message || "Nothing to show yet"}</span>
    </div>`;
  }
  return notice({
    tone: "error",
    message: options.message || "Could not load data",
    action: options.onRetry
      ? {
          label: options.retryLabel || "Try again",
          icon: "mdi:refresh",
          onClick: options.onRetry,
          pending: options.retrying,
          pendingLabel: "Retrying…",
        }
      : undefined,
  });
}
export interface TelemetryItem {
  label: string;
  value: string;
  icon: string;
  /** At work: its icon takes the colour of work in progress, or of a heater. */
  on?: boolean;
  activeTone?: "active" | "heat";
  missing?: boolean;
  onClick?: (event: MouseEvent) => unknown;
  /** Accessible name when the visible text lacks context, e.g. where the click leads. */
  ariaLabel?: string;
}

/**
 * Small readings that explain the main value of the tile they are in, as in Space Hub's weather.
 * A reading that stands on its own is a `metricTile` in the card's grid instead.
 */
export function telemetry(options: { label: string; items: readonly TelemetryItem[]; columns?: number }) {
  return html`<div
    class="family-telemetry icons"
    role="group"
    aria-label=${options.label}
    style=${`--family-telemetry-columns:${options.columns ?? Math.min(3, options.items.length)}`}
  >
    ${options.items.map((item) => {
      const content = html`${icon(item.icon)}<span class="family-telemetry-label">${item.label}</span
        ><span class=${`family-telemetry-value ${item.missing ? "family-unavailable" : ""}`.trim()}>${item.value}</span>`;
      const classes = `family-telemetry-cell ${item.on ? `on ${item.activeTone === "heat" ? "heat" : ""}` : ""}`.trim();
      return item.onClick
        ? html`<button type="button" class=${classes} aria-label=${ifDefined(item.ariaLabel)} @click=${item.onClick}>${content}</button>`
        : html`<div class=${classes}>${content}</div>`;
    })}
  </div>`;
}

export interface DisclosureOptions {
  label: string;
  /** Second line, e.g. how many entries there are. */
  secondary?: unknown;
  icon?: string;
  tone?: Tone;
  expanded: boolean;
  onToggle: () => unknown;
  content: unknown;
  /** Before the chevron, e.g. a count. */
  summary?: unknown;
  /** A tile of its own, as `navigationRow`. Default true; `false` inside a tile. */
  surface?: boolean;
  className?: string;
}

/** A `navigationRow` that opens in place: the same disc, name and height, with a chevron down. */
export function disclosure(options: DisclosureOptions): TemplateResult {
  return html`<section
    class=${`family-disclosure ${options.surface === false ? "" : "family-surface"} ${options.className || ""}`.replace(/\s+/g, " ").trim()}
  >
    <button
      class="family-row family-disclosure-toggle"
      type="button"
      aria-expanded=${String(options.expanded)}
      @click=${options.onToggle}
    >
      ${rowDisc(options)}${rowCopy(options.label, options.secondary)}${options.summary
        ? html`<span class="family-row-trailing">${options.summary}</span>`
        : nothing}<ha-icon
        class="family-row-next"
        .icon=${options.expanded ? "mdi:chevron-up" : "mdi:chevron-down"}
        aria-hidden="true"
      ></ha-icon></button
    >${options.expanded ? html`<div class="family-disclosure-content">${options.content}</div>` : nothing}
  </section>`;
}

export const componentStyles = css`
  ${meterStyles}
  .family-pending-indicator {
    display: inline-block;
    width: 22px;
    height: 22px;
    flex: 0 0 22px;
    box-sizing: border-box;
    border: 2px solid color-mix(in srgb, currentColor 24%, transparent);
    border-top-color: currentColor;
    border-radius: 50%;
    animation: family-pending-spin 800ms linear infinite;
  }
  @keyframes family-pending-spin {
    to { transform: rotate(360deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .family-pending-indicator {
      animation: none;
    }
  }

  .family-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .family-action.destructive {
    color: var(--family-error-text, var(--error-color, var(--status-alert-color, #e53935)));
    background: color-mix(in srgb, var(--family-error, var(--error-color, var(--status-alert-color, #e53935))) 10%, transparent);
  }
  .family-action.quiet {
    background: transparent;
    color: var(--family-accent-text, var(--primary-color));
  }
  @media (hover: hover) {
    .family-action.quiet:not([aria-disabled="true"]):not(:disabled):hover {
      background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    }
  }
  .family-toggle[aria-pressed="true"] {
    background: color-mix(in srgb, var(--primary-color) 16%, transparent);
    box-shadow: inset 0 0 0 1px var(--family-accent-text);
    /* Forced colours drop the tint and the ring. */
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .family-toggle[aria-pressed="true"]:focus-visible {
    outline: 3px solid var(--primary-color);
    outline-offset: 3px;
  }
  .family-toggle[aria-pressed="true"] ha-icon {
    color: var(--family-accent-text);
  }
  .family-chip .family-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .family-chip-text {
    display: inline-flex;
    flex-direction: column;
    min-width: 0;
  }
  .family-chip-secondary {
    color: color-mix(in srgb, var(--secondary-text-color) 70%, var(--primary-text-color));
    font-size: 12px;
    font-weight: 400;
  }
  .family-unavailable {
    color: var(--family-unavailable, var(--secondary-text-color));
  }
  .family-chip {
    border: 0;
    color: var(--primary-text-color);
  }
  .family-chip ha-icon {
    width: 18px;
    height: 18px;
    --mdc-icon-size: 18px;
    flex: 0 0 18px;
  }
  /* One resolution order for every tone: the family --family-* aliases from familyStyles. */
  [data-tone="accent"] {
    --family-tone: var(--primary-color);
  }
  [data-tone="success"] {
    --family-tone: var(--family-success, var(--success-color, var(--status-success-color, #66bb6a)));
  }
  [data-tone="caution"] {
    --family-tone: var(--family-caution, var(--status-caution-color, #ffca28));
  }
  [data-tone="warning"] {
    --family-tone: var(--family-warning, var(--warning-color, var(--status-warn-color, #ff9800)));
  }
  [data-tone="error"] {
    --family-tone: var(--family-error, var(--error-color, var(--status-alert-color, #e53935)));
  }
  [data-tone="unavailable"] {
    --family-tone: var(--family-unavailable, var(--secondary-text-color));
  }
  .family-chip[data-tone]:not([data-tone="neutral"]):not([data-tone="unavailable"]) {
    color: var(--primary-text-color);
    /* Over whatever is under the chip: the card surface in a header, a lighter face in a tile. */
    background: color-mix(in srgb, var(--family-tone) 14%, transparent);
  }
  .family-chip[data-tone="unavailable"] {
    color: var(--family-unavailable, var(--secondary-text-color));
    background: transparent;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--secondary-text-color) 40%, transparent);
  }
  .family-notice {
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 12px;
    border-radius: var(--tile-border-radius, 12px);
    font-size: 13px;
    line-height: 1.5;
    background: color-mix(
      in srgb,
      var(--family-tone, var(--primary-text-color)) 8%,
      var(--family-surface)
    );
  }
  .family-notice-icon {
    width: 22px;
    height: 22px;
    --mdc-icon-size: 22px;
    flex: 0 0 22px;
    align-self: flex-start;
    color: var(--family-tone, var(--secondary-text-color));
  }
  .family-notice-content {
    /* An entity id has no spaces to wrap at. */
    overflow-wrap: anywhere;
    display: grid;
    gap: 2px;
    flex: 1 1 180px;
    min-width: 0;
  }
  .family-notice-title {
    font-weight: 600;
  }
  .family-notice-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .family-async-state {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    color: var(--secondary-text-color);
    font-size: 13px;
    line-height: 1.5;
  }
  .family-disclosure.family-surface > .family-disclosure-toggle {
    min-height: 56px;
    padding: 10px 12px;
    border-radius: inherit;
  }
  .family-disclosure.family-surface > .family-disclosure-content {
    padding: 0 12px 10px;
  }

  /* A dialog page is a column of these: settings, facts or a note, each group on one tile face. */
  .family-group {
    display: grid;
    gap: 8px;
    min-width: 0;
    padding: 10px 12px;
  }
  .family-group > :is(h2, h3) {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
  }
  .family-facts {
    display: grid;
    min-width: 0;
  }
  /* A group of facts only: their own height is the space above and below. */
  .family-group:has(> .family-facts:only-child) {
    padding-block: 2px;
  }
  .family-fact {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    margin: 0;
    padding: 6px 0;
    border: 0;
    color: var(--primary-text-color);
    background: transparent;
    font: inherit;
    font-size: 13px;
    line-height: 1.4;
    text-align: start;
  }
  .family-fact + .family-fact {
    border-top: 1px solid color-mix(in srgb, var(--primary-text-color) 7%, transparent);
  }
  .family-fact-label {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--secondary-text-color);
    overflow-wrap: anywhere;
  }
  /* A number and its unit stay whole, the label wraps instead. Only a word longer than its share breaks. */
  .family-fact-value {
    flex: 0 1 auto;
    min-width: auto;
    max-width: 62%;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: end;
    overflow-wrap: break-word;
  }
  .family-fact-value.family-unavailable {
    font-weight: 400;
  }
  .family-fact-value small {
    color: var(--secondary-text-color);
    font-size: 12px;
    font-weight: 400;
  }
  .family-fact > .family-row-next {
    --family-row-icon-size: 18px;
    margin-inline-start: -4px;
  }
  /* Where one fact opens something, the values of the others end on the same line. */
  .family-facts:has(> button.family-fact) > :not(button).family-fact {
    padding-inline-end: 26px;
  }
  button.family-fact {
    cursor: pointer;
    touch-action: manipulation;
  }
  button.family-fact:focus-visible {
    border-radius: 8px;
    outline: 3px solid var(--primary-color);
    outline-offset: 2px;
  }
  /* An explanation under the group it belongs to. Its own layer: the glow of a lit row stays behind it. */
  .family-hint {
    position: relative;
    z-index: 1;
    margin: 0;
    padding-inline: 12px;
    color: var(--secondary-text-color);
    font-size: 12px;
    line-height: 1.5;
  }
  :is(.family-group, .family-disclosure-content, .family-notice-body) > .family-hint {
    padding-inline: 0;
  }
  /* What a dialog asks or explains in a sentence or two. */
  .family-message {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
  }
  /* The name of a grid of tiles in a dialog, in line with the text of a group. */
  .family-section-title {
    position: relative;
    z-index: 1;
    margin: 0;
    padding: 6px 12px 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
  }
  /* A group inside a folded list has that list's face and edges. */
  .family-disclosure-content > .family-group {
    padding: 0;
  }
  .family-dialog-header h2 {
    flex: 1;
  }
  .family-dialog [hidden] {
    display: none !important;
  }
`;

/** Native entity UI remains owned by HA; callers close any custom top-layer flow first. */
export function showEntityMoreInfo(
  target: EventTarget,
  entityId: string,
): void {
  target.dispatchEvent(
    new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }),
  );
}
