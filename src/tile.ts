import { css, html, nothing, type TemplateResult } from "lit";
import { pendingIndicator } from "./components.js";
import { UNAVAILABLE_TEXT } from "./format.js";

/** Fill of the icon disc while on: a light or switch, a metered plug, an open lock or gate. */
export type DeviceTileTone = "on" | "power" | "alert";

export interface DeviceTileOptions {
  name: string;
  icon?: string;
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
  return html`<div
    class=${`family-device-tile ${options.className || ""}`.trim()}
    style=${options.style || nothing}
  >
    <div class="family-device-layout">
      ${icon || options.pending
        ? html`<span class=${disc} data-device-tone=${options.tone || "on"}
            >${options.pending
              ? pendingIndicator()
              : html`<ha-icon .icon=${icon} aria-hidden="true"></ha-icon>`}</span
          >`
        : nothing}
      <span class="family-device-text">
        ${options.name
          ? html`<span class="family-device-name">${options.name}</span>`
          : nothing}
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

/**
 * The Space Hub tile look: opaque faces, 16px corners, icon discs and the device tile.
 * Compose it after `designTokens` and `familyStyles`, whose tile radius it replaces.
 * `--family-tile` (metrics, weather) keeps its lighter surface unless the card points it at `--tile-face`.
 */
export const tileStyles = css`
  :host {
    /* Rounder than a chip and tighter than the card around them. */
    --tile-border-radius: min(16px, var(--ha-card-border-radius, 16px));
    /* Opaque, so a glow can only show around a tile and never through it. */
    --tile-face: color-mix(in srgb, var(--family-surface) 91%, var(--primary-text-color) 9%);
    --tile-face-active: color-mix(in srgb, var(--family-surface) 86%, var(--primary-text-color) 14%);
    --disc-rest: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
    /* Icons on the amber, green and blue fills: dark in every theme, white is unreadable there. */
    --icon-on-fill: rgba(0, 0, 0, 0.82);
  }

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
  .family-device-face.on { background: var(--tile-face-active); }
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
  .family-device-disc.on { background: var(--switch-on-color, #ffc107); color: var(--icon-on-fill); }
  .family-device-disc.on[data-device-tone="power"] { background: var(--switch-smart-on-color, #00c853); }
  .family-device-disc.on[data-device-tone="alert"] {
    background: var(--switch-lock-unlocked-color, #e53935);
    color: var(--status-icon-on-color, #ffffff);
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
    .family-device-text { align-items: center; text-align: center; }
    .family-device-readings { justify-content: center; text-align: center; }
  }
  @container family-device-tile (max-width: 104px) {
    .family-device-layout { column-gap: 4px; padding: 6px 3px 6px clamp(3px, calc(100cqi - 94px), 8px); }
    .family-device-disc { --disc: 24px; }
    .family-device-name { -webkit-line-clamp: 3; -webkit-hyphens: auto; hyphens: auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    .family-device-disc, .family-device-face { transition: none; }
  }
`;
