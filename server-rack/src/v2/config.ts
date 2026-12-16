// V2 revision of V1: dark graphite trays, dark metal handles, status + activity LEDs, a cable
// bundle on the top rail, moodier cool lighting, haze, and a second rack row in soft focus on
// the left. Camera path and composition are V1's (../config.ts).

export const FPS = 30;
export const DURATION_IN_FRAMES = 300; // 10 s
export const WIDTH = 3840;
export const HEIGHT = 2160;

export const PALETTE = {
  fog: "#03060d", // haze colour (cool, very dark)
  bgTop: "#0a1426", // background gradient behind everything (deep navy at the top)
  bgBottom: "#010205",
  envTop: "#203c6e",
  envBottom: "#020306",
  key: "#86a6d8", // soft cool front-left key
  rim: "#5aa8ff", // cool blue rim along tray edges and rails
  rimLeft: "#5a8cff", // grazing cool rim from above-left
  // neutral dark metals
  graphite: "#1e2126", // powder-coated tray fronts
  brushed: "#2a2d33", // brushed lower tray fronts
  mesh: "#3a3e46", // perforated vent panels
  trimDark: "#33373e", // thin side trims on the tray fronts
  card: "#8aa4cc", // soft reflection card (environment only)
  trim: "#5c6168", // bright metal trim
  latchDark: "#2a2d33", // small metal latch levers under the LEDs
  charcoal: "#1d2024", // rack frame, rails, posts, ears, handles
  handle: "#2c3037",
  cable: "#0c0d0f",
  cableAlt: "#1a2230",
  tie: "#2a2d32",
  // LEDs (emissive, HDR)
  ledGreen: "#36ff74",
  ledBlue: "#3a96ff",
  ledAmber: "#ffa524",
};

export type RackPalette = typeof PALETTE;

// 02 variant: the same revised rack with V2's colour change from V1 (crimson/magenta light and
// haze, cyan LEDs). Tray, frame and handle metals stay neutral dark; only light and LEDs change.
export const PALETTE_CRIMSON: RackPalette = {
  ...PALETTE,
  fog: "#060205",
  bgTop: "#12060c", // dark crimson; the gap between racks must not read as a red post
  bgBottom: "#050103",
  envTop: "#181216", // muted: reflections on the metals stay near-neutral
  envBottom: "#060204",
  key: "#9ea4b6", // neutral: the trays stay neutral dark metal; crimson is in the rim light and haze
  rim: "#e8466e",
  rimLeft: "#f05a80",
  card: "#a0a8bc",
  cableAlt: "#2a1420",
  ledGreen: "#2cffc8", // aqua (status LEDs and most activity LEDs)
  ledBlue: "#38c0ff", // cyan
  ledAmber: "#ffa524",
};

export const LEDS = {
  statusIntensity: 3.2, // steady status LED, dimmer than activity (HDR multiplier; bloom only above 1.0)
  activityIntensity: 8.0, // activity LED when on
  offLevel: 0.035, // an LED that is off still shows a dark lens
  statusBlue: 0.14, // share of status LEDs that are blue (the rest green)
  statusAmber: 0.03, // a few amber status LEDs
  activityBlue: 0.38, // activity LED colours: mostly green and blue, a few amber
  activityAmber: 0.08,
  neighbourIntensity: 6.0, // LEDs of the rack row on the left (they become bokeh)
};

export const LAYOUT = {
  extraBays: 12, // the drive row is extended by this many bays to the right of V1's chassis
};

export const NEIGHBOURS = {
  cabinets: 3, // cabinets in the row continuing to the left
  right: 2, // cabinets continuing to the right (the row does not end inside the frame)
  width: 0.6,
  chassis: 8, // 2U drive chassis per cabinet, centred on the main chassis height
};

export const CABLES = {
  count: 7,
  radius: 0.0014,
  tieSpacing: 0.26,
};
