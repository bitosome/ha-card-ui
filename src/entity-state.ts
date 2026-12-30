import { UNAVAILABLE_TEXT } from "./format.js";

/** The parts of `hass` these helpers read. */
export interface EntityStateHass {
  states?: Record<
    string,
    { state?: unknown; attributes?: Record<string, unknown> } | undefined
  >;
  /** Home Assistant's own translation of a state, when the frontend provides it. */
  formatEntityState?: (stateObj: any) => string;
}

const UNAVAILABLE_STATES = new Set(["", "unavailable", "unknown", "offline", "none"]);
/** Domains whose state is only "when it was last used": there is no state worth a word. */
const STATELESS_DOMAINS = new Set(["button", "input_button", "scene", "event"]);
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T/;

const domainOf = (entityId: string): string => entityId.split(".")[0];

/** `mop_only` as `Mop only`: the fallback for a state Home Assistant does not translate. */
export function humanizeState(state: unknown): string {
  const text = String(state ?? "").replace(/_/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

/**
 * A missing entity and an explicit unavailable state are the same fault. A button, scene
 * or event that was never used is `unknown`, which is normal. Without `hass` nothing is known yet: `false`.
 */
export function isEntityUnavailable(
  hass: EntityStateHass | undefined | null,
  entityId?: string,
): boolean {
  if (!entityId || !hass) return false;
  const stateObj = hass.states?.[entityId];
  if (!stateObj) return true;
  const state = String(stateObj.state ?? "").toLowerCase();
  if (state === "unknown" && STATELESS_DOMAINS.has(domainOf(entityId))) return false;
  return UNAVAILABLE_STATES.has(state);
}

/**
 * An entity that is simply on or off, which an icon and `aria-pressed` already tell.
 * A binary sensor with a device class is not: its `on` means Open, Detected and so on.
 */
export function isPlainOnOff(
  hass: EntityStateHass | undefined | null,
  entityId?: string,
): boolean {
  const stateObj = entityId ? hass?.states?.[entityId] : undefined;
  if (!entityId || !stateObj) return false;
  if (!["on", "off"].includes(String(stateObj.state).toLowerCase())) return false;
  return !(domainOf(entityId) === "binary_sensor" && stateObj.attributes?.device_class);
}

/**
 * The state of an entity in words, in Home Assistant's own translation when there is one.
 * Empty for entities without a state to name (buttons, scenes, timestamps).
 */
export function entityStateText(
  hass: EntityStateHass | undefined | null,
  entityId?: string,
): string {
  if (!entityId || !hass) return "";
  if (isEntityUnavailable(hass, entityId)) return UNAVAILABLE_TEXT;
  if (STATELESS_DOMAINS.has(domainOf(entityId))) return "";
  const stateObj = hass.states?.[entityId];
  const state = String(stateObj?.state ?? "");
  if (DATE_TIME.test(state)) return "";
  if (typeof hass.formatEntityState === "function") {
    const text = hass.formatEntityState(stateObj);
    if (text) return String(text);
  }
  return humanizeState(state);
}
