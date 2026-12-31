import { css, html, nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { pendingIndicator, type Tone } from "./components.js";
import { UNAVAILABLE_TEXT } from "./format.js";
import { GLOW_COLORS, buildGlow, tileGlow } from "./glow.js";

/**
 * Fill of the icon disc while on: a light or switch, a metered plug, an open lock or gate, a
 * heater, work in progress. `GLOW_COLORS` holds the glow of each tone.
 */
export type DeviceTileTone = "on" | "power" | "alert" | "heat" | "active";

export interface DeviceTileOptions {
  name: string;
  /** Takes the place of a name that would wrap in a third of a phone, e.g. "Nozzle L". */
  shortName?: string;
  icon?: string;
  /**
   * Takes the place of the icon and its disc, e.g. a spool's colour or "L1". Give the element the
   * class `family-device-disc`, which has the place and the size.
   */
  disc?: unknown;
  /**
   * A reading: the value stands out and the name becomes its small label. The state then says
   * something about the value, e.g. "of 220 °C". An empty value leaves the line out.
   */
  value?: string;
  unit?: string;
  /** At rest, tints the disc: a reading that is good, or that needs attention. */
  status?: Tone;
  /** Colours the disc. The card also puts it on the button, as `aria-pressed` for a switch. */
  on?: boolean;
  tone?: DeviceTileTone;
  /**
   * State in words. Leave it out for a plain on/off (`isPlainOnOff`): the disc, the glow and
   * `aria-pressed` already say it.
   */
  state?: string;
  /** At most two short readings, already formatted; the first is emphasised. */
  readings?: string[];
  /** Between the name and the state, e.g. a row of small discs. */
  body?: unknown;
  /** The command is on its way: the shared busy marker takes the place of the icon. */
  pending?: boolean;
  /** The entity is missing: alert icon, error colours and `Unavailable` instead of the state. */
  unavailable?: boolean;
  /** The entity is fine, but something its action needs is not. */
  controlUnavailable?: boolean;
  controlUnavailableLabel?: string;
  className?: string;
  /** Inline CSS for the hooks: `--family-device-icon-size`, `-name-size`, `-name-weight`. */
  style?: string;
}

/**
 * Contents of a device tile: icon disc, name with state, readings. The card owns the button
 * around it (action, `aria-pressed`, `aria-busy`), the tile face and the glow.
 */
export function deviceTile(options: DeviceTileOptions): TemplateResult {
  const icon = options.unavailable ? "mdi:alert-circle-outline" : options.icon;
  const fault = options.controlUnavailable && !options.unavailable;
  const faultLabel = options.controlUnavailableLabel || "Control unavailable";
  const state = options.unavailable ? UNAVAILABLE_TEXT : options.state;
  const readings = (options.readings || []).filter(Boolean).slice(0, 2);
  const disc = [
    "family-device-disc",
    options.on && !options.unavailable ? "on" : "",
    options.unavailable ? "unavailable" : "",
  ].filter(Boolean).join(" ");
  const reading = options.value !== undefined;
  const status = options.status && options.status !== "neutral" && !options.on && !options.unavailable
    ? options.status
    : undefined;
  return html`<div
    class=${`family-device-tile ${reading ? "reading" : ""} ${options.className || ""}`.replace(/\s+/g, " ").trim()}
    style=${options.style || nothing}
  >
    <div class="family-device-layout">
      ${options.disc && !options.pending && !options.unavailable
        ? options.disc
        : icon || options.pending
        ? html`<span class=${disc} data-device-tone=${options.tone || "on"} data-tone=${ifDefined(status)}
            >${options.pending
              ? pendingIndicator()
              : html`<ha-icon .icon=${icon} aria-hidden="true"></ha-icon>`}</span
          >`
        : nothing}
      <span class="family-device-text">
        ${options.name
          ? options.shortName
            ? html`<span class="family-device-name full">${options.name}</span
                ><span class="family-device-name short" aria-hidden="true">${options.shortName}</span>`
            : html`<span class="family-device-name">${options.name}</span>`
          : nothing}
        ${options.value && !options.unavailable
          ? html`<span class="family-device-value"
              >${options.value}${options.unit ? html`<small>${options.unit}</small>` : nothing}</span
            >`
          : nothing}
        ${options.body ?? nothing}
        ${state || fault
          ? html`<span class="family-device-state"
              >${fault
                ? html`<ha-icon
                    .icon=${"mdi:alert-circle-outline"}
                    title=${faultLabel}
                    aria-hidden=${state ? nothing : "true"}
                    role=${state ? "img" : nothing}
                    aria-label=${state ? faultLabel : nothing}
                  ></ha-icon>`
                : nothing}<span>${state || faultLabel}</span></span
            >`
          : nothing}
      </span>
      ${readings.length
        ? html`<span class="family-device-readings"
            >${readings.map((line) => html`<span>${line}</span>`)}</span
          >`
        : nothing}
    </div>
  </div>`;
}

export interface MainReadingOptions {
  label?: string;
  /** Leave it out when the reading is missing. */
  value?: string;
  unit?: string;
  /** What a missing reading says. Default "Unavailable". */
  missing?: string;
  className?: string;
}
/**
 * The reading a card is about, beside a `.family-device-disc.large` in its main tile: a small label
 * and a large value in the text colour. The disc, the bar and the glow carry the state's colour.
 */
export function mainReading(options: MainReadingOptions): TemplateResult {
  return html`<span class=${`family-main-reading ${options.className || ""}`.trim()}
    >${options.label ? html`<span class="family-main-label">${options.label}</span>` : nothing}${options.value === undefined
      ? html`<strong class="family-main-value family-unavailable">${options.missing || UNAVAILABLE_TEXT}</strong>`
      : html`<strong class="family-main-value"
          >${options.value}${options.unit ? html`<small>${options.unit}</small>` : nothing}</strong
        >`}</span
  >`;
}

export interface MetricTileOptions {
  label: string;
  /** See `DeviceTileOptions.shortName`. */
  shortLabel?: string;
  /**
   * Leave it out for a reading the device does not have or the card is not set up for, and say so
   * in `note`: quiet, without the alert of `available: false`.
   */
  value?: string;
  unit?: string;
  icon?: string;
  /** See `DeviceTileOptions.disc`. */
  disc?: unknown;
  /** `false`: the reading is missing, and says so. */
  available?: boolean;
  /** A line under the value, e.g. its target. */
  note?: string;
  /** Tints the disc. With `status` in words, for a screen reader and as the tile's title. */
  tone?: Tone;
  status?: string;
  /** What is measured is at work: the disc is filled in `activeTone`, and the face is brighter. */
  on?: boolean;
  activeTone?: DeviceTileTone;
  onClick?: (event: MouseEvent) => unknown;
  /** The click opens a dialog. */
  hasPopup?: "dialog";
  /** Accessible name when the visible text lacks context, e.g. where the click leads. */
  ariaLabel?: string;
  className?: string;
}

/**
 * One reading as a tile of `.family-tile-grid`: the same shape as a device tile, with the value
 * standing out. The card puts it in a `.family-tile-wrap` with a glow where it needs one.
 */
export function metricTile(options: MetricTileOptions): TemplateResult {
  const missing = options.available === false;
  const content = html`${deviceTile({
    name: options.label,
    shortName: options.shortLabel,
    icon: options.icon,
    disc: options.disc,
    value: options.value ?? "",
    unit: options.unit,
    state: options.note,
    status: options.tone,
    on: options.on,
    tone: options.activeTone,
    unavailable: missing,
  })}${options.status && !missing && !options.ariaLabel
    ? html`<span class="family-visually-hidden">${options.status}</span>`
    : nothing}`;
  const classes = `family-device-face ${options.on && !missing ? "on" : ""} ${options.className || ""}`.replace(/\s+/g, " ").trim();
  return options.onClick
    ? html`<button
        type="button"
        class=${classes}
        title=${ifDefined(missing ? undefined : options.status)}
        aria-label=${ifDefined(options.ariaLabel)}
        aria-haspopup=${ifDefined(options.hasPopup)}
        @click=${options.onClick}
      >${content}</button>`
    : html`<div class=${classes} title=${ifDefined(missing ? undefined : options.status)}>${content}</div>`;
}

interface FaceOptions {
  label: string;
  icon: string;
  state?: string;
  on?: boolean;
  tone?: DeviceTileTone;
  pending?: boolean;
  disabled?: boolean;
  unavailable?: boolean;
  ariaLabel?: string;
  title?: string;
  hasPopup?: "dialog" | "menu";
  pressed?: boolean;
  nav?: string;
  action?: string;
  onClick: (event: MouseEvent) => unknown;
}
/** While pending it stays enabled and ignores a press: disabling it would drop the keyboard focus. */
const tileButton = (options: FaceOptions) => html`<button
  type="button"
  class=${options.on ? "family-device-face on" : "family-device-face"}
  data-nav=${ifDefined(options.nav)}
  data-action=${ifDefined(options.action)}
  title=${ifDefined(options.title)}
  aria-label=${ifDefined(options.ariaLabel)}
  aria-pressed=${ifDefined(options.pressed === undefined ? undefined : String(options.pressed))}
  aria-haspopup=${ifDefined(options.hasPopup)}
  aria-busy=${ifDefined(options.pending ? "true" : undefined)}
  aria-disabled=${ifDefined(options.pending ? "true" : undefined)}
  ?disabled=${(!!options.disabled || !!options.unavailable) && !options.pending}
  @click=${(event: MouseEvent) => {
    if (!options.pending) options.onClick(event);
  }}
>${deviceTile({
  name: options.label,
  icon: options.icon,
  state: options.state,
  on: options.on,
  tone: options.tone,
  pending: options.pending,
  unavailable: options.unavailable,
})}</button>`;

export interface ActionTileOptions {
  label: string;
  icon: string;
  /** A second line, e.g. the time left, or a state that is more than on and off. */
  state?: string;
  /** For a switch or one of a few choices: a lit disc, the glow, and `aria-pressed`. */
  pressed?: boolean;
  /** Lit without being a switch: something is at work, and the press does something else. */
  on?: boolean;
  /** Colour of the disc and the glow. Default `on` (amber); `active` for work in progress. */
  tone?: DeviceTileTone;
  /** The command is on its way: a second press is ignored and the focus stays. */
  pending?: boolean;
  /** Takes the place of `state` while pending, e.g. "Starting…". */
  pendingLabel?: string;
  disabled?: boolean;
  unavailable?: boolean;
  hasPopup?: "dialog" | "menu";
  /** Accessible name when the visible text lacks context. */
  ariaLabel?: string;
  title?: string;
  /** `data-action`, for the card's own tests and focus handling. */
  id?: string;
  onClick: (event: MouseEvent) => unknown;
}

/** An action, a switch or one of a few choices, as a tile of `.family-tile-grid`. */
export function actionTile(options: ActionTileOptions): TemplateResult {
  const on = (options.on ?? !!options.pressed) && !options.unavailable;
  const tone = options.tone || "on";
  return html`<div class="family-tile-wrap">
    ${tileGlow(buildGlow(GLOW_COLORS[tone], "static", on))}${tileButton({
      ...options,
      on,
      tone,
      state: options.pending ? options.pendingLabel ?? options.state : options.state,
      action: options.id,
    })}
  </div>`;
}

export interface NavigationTile {
  label: string;
  icon: string;
  /** Pass `event.currentTarget` to `flow.open`, so closing returns focus to the tile. */
  onClick: (event: MouseEvent) => unknown;
  /** `data-nav`, for the card's own tests and focus handling. */
  id?: string;
  /** A second line, only when it says something the page is opened for. */
  secondary?: string;
  /** The tile opens a dialog, and says so. `false` for one that acts or leads elsewhere. */
  hasPopup?: "dialog" | false;
  pending?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
}

/** One page of the card as a tile, for a grid it shares with other tiles, such as an `actionTile`. */
export const navigationTile = (item: NavigationTile): TemplateResult =>
  tileButton({
    ...item,
    state: item.secondary,
    hasPopup: item.hasPopup === false ? undefined : "dialog",
    nav: item.id,
  });

/** The card's pages, as tiles of the same shape and in the same grid as everything above them. */
export function navigationTiles(options: { label: string; items: readonly NavigationTile[] }): TemplateResult {
  return html`<nav class="family-navigation family-tile-grid" aria-label=${options.label}>
    ${options.items.map(navigationTile)}
  </nav>`;
}

/**
 * The device tile and its face. Tile faces, corners and disc colours are family tokens
 * (`designTokens`, `familyStyles`); compose this after them.
 */
export const tileStyles = css`
  /* Every tile of a card stands in this grid, so their edges line up. Three share a row; one or
   * two left over share theirs in halves, and four are two rows of two. Only a single tile takes
   * the whole width. */
  .family-tile-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: var(--tile-gap, 8px);
    min-width: 0;
  }
  .family-tile-grid > * { grid-column: span 2; min-width: 0; }
  .family-tile-grid > :nth-child(3n + 1):nth-last-child(4),
  .family-tile-grid > :nth-child(3n + 2):nth-last-child(3),
  .family-tile-grid > :nth-child(3n + 3):nth-last-child(2),
  .family-tile-grid > :nth-child(3n + 1):nth-last-child(1),
  .family-tile-grid > :nth-child(3n + 1):nth-last-child(2),
  .family-tile-grid > :nth-child(3n + 2):nth-last-child(1) { grid-column: span 3; }
  .family-tile-grid > :first-child:last-child:only-child { grid-column: 1 / -1; }

  /* Face for a card's own <button>; the wrapper around it needs a definite width. */
  .family-device-face {
    position: relative;
    z-index: 1;
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: var(--tile-h, 60px);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--tile-border-radius);
    background: var(--tile-face);
    color: var(--primary-text-color);
    font: inherit;
    overflow: hidden;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 0.16s ease;
  }
  div.family-device-face { cursor: default; }
  /* The transparent outline shows in high contrast, which drops fills and glows. */
  .family-device-face.on { background: var(--tile-face-active); outline: 1px solid transparent; outline-offset: -1px; }
  .family-device-face.on .family-device-state,
  .family-device-face.on .family-device-readings,
  .family-device-face.on .reading .family-device-name,
  .family-device-face.on .family-device-value small { color: var(--family-muted-active); }
  /* The one picked out of a few, when nothing is on or at work: the tint and outline of a pressed toggle, and no glow. */
  .family-device-face.chosen {
    background: color-mix(in srgb, var(--primary-color) 16%, var(--tile-face));
    box-shadow: inset 0 0 0 1px var(--family-accent-text);
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .family-device-face.chosen .family-device-state,
  .family-device-face.chosen .family-device-readings,
  .family-device-face.chosen .reading .family-device-name,
  .family-device-face.chosen .family-device-value small { color: var(--family-muted-active); }
  /* Only the contents fade: a see-through face would show a neighbour's glow. */
  .family-device-face:disabled { cursor: default; opacity: 1; }
  .family-device-face:disabled:not([aria-busy="true"]) > .family-device-tile:not(:has(.family-device-disc.unavailable)) { opacity: 0.45; }
  /* A command on its way stays fully readable, also where the card dims its disabled buttons. */
  .family-device-face[aria-busy="true"]:disabled { opacity: 1; cursor: progress; }
  .family-device-face:focus-visible { outline: 3px solid var(--primary-color); outline-offset: -3px; }

  /* The container is inside the tile face, never on the tile wrapper: a container is a stacking
   * context in Safari, and a wrapper with its own would lift its glow above the next tile. */
  .family-device-tile {
    container: family-device-tile / inline-size;
    width: 100%;
    height: 100%;
  }
  .family-device-layout {
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: auto minmax(min-content, 1fr) fit-content(65%);
    align-items: center;
    align-content: center;
    gap: 2px 10px;
    padding: 6px 12px;
    box-sizing: border-box;
    text-align: start;
  }
  /* Without readings the text, or a bar in it, goes to the edge, and a long word breaks there. */
  .family-device-layout:has(> .family-device-text:last-child:not(:first-child)) { grid-template-columns: auto minmax(0, 1fr); }

  .family-device-disc {
    --disc: min(max(36px, calc(var(--family-device-icon-size, 20px) * 1.5)), calc(var(--tile-h, 60px) - 16px));
    width: var(--disc);
    height: var(--disc);
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--disc-rest);
    color: var(--secondary-text-color);
    transition: background-color 0.16s ease, color 0.16s ease;
  }
  .family-device-disc ha-icon {
    --glyph: min(var(--family-device-icon-size, 20px), calc(var(--disc) - 8px));
    display: flex;
    width: var(--glyph);
    height: var(--glyph);
    --mdc-icon-size: var(--glyph);
    color: inherit;
  }
  /* The main tile of a card: one size for its disc everywhere. */
  .family-device-disc.large { --disc: 52px; }
  .family-device-disc.large ha-icon { --glyph: 30px; }
  /* What stands beside it. */
  .family-main-reading { display: grid; gap: 2px; min-width: 0; }
  .family-main-label { font-size: 12px; font-weight: 400; line-height: 1.3; color: var(--secondary-text-color); }
  .family-main-value {
    font-size: 38px;
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
  }
  .family-main-value small {
    margin-inline-start: 3px;
    font-size: 18px;
    font-weight: 400;
    letter-spacing: normal;
    color: var(--secondary-text-color);
  }
  /* A missing reading is a word at a calm size, not a number. */
  .family-main-value.family-unavailable { font-size: 18px; font-weight: 400; line-height: 1.4; letter-spacing: normal; color: var(--secondary-text-color); }
  .family-device-disc[data-tone] {
    background: color-mix(in srgb, var(--family-tone) 18%, transparent);
    color: color-mix(in srgb, var(--family-tone) 70%, var(--primary-text-color));
  }
  .family-device-disc.unavailable {
    background: color-mix(in srgb, var(--family-error) 22%, transparent);
    color: var(--family-error);
  }
  .family-device-disc .family-pending-indicator { width: 18px; height: 18px; flex-basis: 18px; }

  .family-device-text { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .family-device-name {
    font-size: var(--family-device-name-size, 14px);
    line-height: 1.25;
    font-weight: var(--family-device-name-weight, 600);
    color: var(--primary-text-color);
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    overflow-wrap: break-word;
  }
  .family-device-name.short { display: none; }
  /* A reading: its name is the label, and the value is what one looks for. */
  .reading .family-device-name {
    font-size: 12px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .family-device-value {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 3px;
    font-size: var(--family-device-value-size, 18px);
    line-height: 22px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
    overflow-wrap: anywhere;
  }
  .family-device-value small {
    font-size: 12px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .family-device-state {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .family-device-state ha-icon {
    flex: none;
    display: flex;
    width: 14px;
    height: 14px;
    --mdc-icon-size: 14px;
    color: var(--family-error);
  }

  .family-device-readings {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    text-align: end;
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color);
  }
  .family-device-readings span:first-child { font-size: 13px; font-weight: 600; color: var(--primary-text-color); }

  /* Half a phone: readings go under the state. */
  @container family-device-tile (max-width: 210px) {
    .family-device-layout { grid-template-columns: auto minmax(0, 1fr); padding: 6px 10px; }
    .family-device-disc { grid-row: 1 / span 2; }
    .family-device-text:last-child { grid-row: 1 / span 2; }
    /* The disc is taller than both lines: keep them together instead of spreading them. */
    .family-device-text:not(:last-child) { align-self: end; }
    .family-device-readings { grid-column: 2; align-self: start; flex-flow: row wrap; gap: 0 6px; align-items: baseline; text-align: start; }
    .family-device-readings span:first-child { font-size: 12px; }
    /* No icon: the name and the readings share the whole width. */
    .family-device-text:first-child,
    .family-device-text:first-child + .family-device-readings { grid-column: 1 / -1; }
    .family-device-text:first-child:last-child { grid-row: auto; }
  }
  /* A third of a phone: the icon stays on the left, smaller, so the name keeps its room.
   * The text is centred in the space beside it, so the weight is not all on the left. */
  @container family-device-tile (max-width: 135px) {
    /* As far from the edge as in wider tiles, less where a long word needs the room. */
    .family-device-layout { column-gap: 5px; padding: 6px 4px 6px clamp(4px, calc(100cqi - 100px), 10px); }
    .family-device-disc { --disc: 28px; }
    .family-device-name { font-size: var(--family-device-name-size, 12px); }
    .family-device-name.short { display: -webkit-box; }
    .family-device-name.full:not(:last-child) { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); }
    .family-device-value { justify-content: center; }
    .family-device-text { align-items: center; text-align: center; }
    .family-device-readings { justify-content: center; text-align: center; }
  }
  @container family-device-tile (max-width: 104px) {
    .family-device-layout { column-gap: 4px; padding: 6px 3px 6px clamp(3px, calc(100cqi - 94px), 8px); }
    .family-device-disc { --disc: 24px; }
    .family-device-name { -webkit-line-clamp: 3; -webkit-hyphens: auto; hyphens: auto; }
    /* "Unavailable" is just wider than the text column. */
    .family-device-disc.unavailable + .family-device-text .family-device-state { font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .family-device-disc, .family-device-face { transition: none; }
  }
`;
