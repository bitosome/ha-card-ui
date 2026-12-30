import { css } from "lit";

/** `UI_ICONS.close` as a mask: a pseudo-element cannot hold an `ha-icon`. */
const CLEAR = css`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'/%3E%3C/svg%3E")`;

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
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--primary-color);
    cursor: inherit;
  }
  .family-check small {
    display: block;
  }
  .family-check:has(input:disabled) {
    cursor: default;
  }
`;
