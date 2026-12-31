import { css } from "lit";

/** `UI_ICONS.close` as a mask: a pseudo-element cannot hold an `ha-icon`. */
const CLEAR = css`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'/%3E%3C/svg%3E")`;

/** `UI_ICONS.check`, heavier: it is drawn at 14px. */
const TICK = css`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M9.2 20.1 1.6 12.5 4.3 9.8 9.2 14.7 19.8 4.1 22.5 6.8z'/%3E%3C/svg%3E")`;

/**
 * Form fields. Classes only, so a card keeps its own inputs, labels and handlers and a card that
 * renders strings can use them too. The markup is in the README.
 *
 * A card that already paints its fields keeps its look through `--family-field-background`,
 * `--family-field-border` and `--family-field-radius`.
 */
export const fieldStyles = css`
  /* A label above its field, with an optional <small> under it. */
  .family-field {
    display: grid;
    gap: 6px;
    min-width: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
  }
  .family-field small,
  .family-check small {
    color: var(--secondary-text-color);
    font-size: 12px;
    font-weight: 400;
    line-height: 1.5;
  }
  .family-input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--family-field-border, var(--divider-color, #8883));
    border-radius: var(--family-field-radius, 12px);
    color: var(--primary-text-color);
    /* Translucent: reads the same on the card and on a tile. */
    background: var(--family-field-background, color-mix(in srgb, var(--primary-text-color) 6%, transparent));
    font: inherit;
    /* 16px keeps iOS from zooming the page when the field takes focus. */
    font-size: 16px;
    font-weight: 400;
    line-height: 1.25;
  }
  input.family-input {
    -webkit-appearance: none;
    appearance: none;
  }
  /* The browser's own arrow sits against the border. Two strokes in the theme's colour. */
  select.family-input {
    --arrow: color-mix(in srgb, var(--secondary-text-color) 80%, var(--primary-text-color));
    -webkit-appearance: none;
    appearance: none;
    padding-inline-end: 38px;
    background-image:
      linear-gradient(45deg, transparent 41%, var(--arrow) 42% 58%, transparent 59%),
      linear-gradient(135deg, transparent 41%, var(--arrow) 42% 58%, transparent 59%);
    background-position: right 18px top 50%, right 12px top 50%;
    background-repeat: no-repeat;
    background-size: 6px 6px;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  select.family-input:dir(rtl) {
    background-position: left 12px top 50%, left 18px top 50%;
  }
  select.family-input:disabled {
    cursor: default;
  }
  /* The open list takes the field's see-through face otherwise: light text on white. */
  select.family-input option {
    color: var(--primary-text-color);
    background: var(--family-surface);
  }
  .family-input::placeholder {
    color: var(--secondary-text-color);
    opacity: 1;
  }
  .family-input:disabled {
    opacity: 0.45;
  }
  .family-input:focus-visible,
  .family-check input:focus-visible {
    outline: 3px solid var(--primary-color);
    outline-offset: 2px;
  }
  /* An icon inside the start of the field. */
  .family-search {
    position: relative;
    min-width: 0;
  }
  .family-search > ha-icon {
    position: absolute;
    top: 50%;
    inset-inline-start: 12px;
    display: flex;
    width: 18px;
    height: 18px;
    --mdc-icon-size: 18px;
    color: var(--secondary-text-color);
    translate: 0 -50%;
    pointer-events: none;
  }
  .family-search > .family-input {
    padding-inline-start: 38px;
  }
  /* The browser's own clear button is blue and small. */
  .family-search > .family-input::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
    width: 44px;
    height: 44px;
    margin: -12px;
    margin-inline-start: 0;
    background: var(--secondary-text-color);
    -webkit-mask: ${CLEAR} center / 20px no-repeat;
    mask: ${CLEAR} center / 20px no-repeat;
    cursor: pointer;
  }
  /* A <label> around a checkbox and its text: the whole row is the target. */
  .family-check {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 44px;
    font-size: 14px;
    line-height: 1.4;
    cursor: pointer;
  }
  .family-check input {
    -webkit-appearance: none;
    appearance: none;
    display: grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    width: 22px;
    height: 22px;
    margin: 0;
    border: 2px solid color-mix(in srgb, var(--secondary-text-color) 70%, transparent);
    border-radius: 7px;
    background: transparent;
    cursor: inherit;
  }
  .family-check input::before {
    content: "";
    width: 14px;
    height: 14px;
    background: var(--text-primary-color, var(--primary-background-color));
    -webkit-mask: ${TICK} center / contain no-repeat;
    mask: ${TICK} center / contain no-repeat;
    opacity: 0;
  }
  .family-check input:checked {
    border-color: var(--primary-color);
    background: var(--primary-color);
  }
  .family-check input:checked::before {
    opacity: 1;
  }
  .family-check input:disabled {
    opacity: 0.45;
  }
  /* A field with its unit inside, at the end: <span class="family-unit-field"><input class="family-input"><span>€/kWh</span></span>.
     --unit-length: the unit's number of characters, for one longer than four. */
  .family-unit-field {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-width: 0;
  }
  .family-unit-field > .family-input {
    padding-inline-end: calc(var(--unit-length, 4) * 0.58em + 18px);
  }
  .family-unit-field > :not(.family-input) {
    position: absolute;
    inset-inline-end: 12px;
    color: var(--secondary-text-color);
    font-size: 13px;
    pointer-events: none;
  }
  /* The browser's step arrows are a light box over the unit; the keys still work. */
  .family-unit-field > input[type="number"] {
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .family-unit-field > input[type="number"]::-webkit-inner-spin-button,
  .family-unit-field > input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  /* High contrast drops drawn arrows, crosses and ticks: the browser's own come back. */
  @media (forced-colors: active) {
    select.family-input {
      -webkit-appearance: auto;
      appearance: auto;
      padding-inline-end: 12px;
      background-image: none;
    }
    .family-search > .family-input::-webkit-search-cancel-button {
      forced-color-adjust: none;
      background: CanvasText;
    }
    .family-check input {
      -webkit-appearance: auto;
      appearance: auto;
    }
    .family-check input::before {
      content: none;
    }
  }
  .family-check small {
    display: block;
  }
  .family-check:has(input:disabled) {
    cursor: default;
  }
`;
