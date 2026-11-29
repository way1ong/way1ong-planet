// Every number of the app's own making lives here (docs/SPEC.md); numbers about the places themselves come from
// their sources (src/data/places.json, docs/SOURCES.md). (C) = Claude's choice within the approved plan; change it
// here, not in the code.

export const PLANET = {
  /** The working name until the final one is chosen (docs/DECISIONS.md). */
  name: 'way1ong Planet',
  /** The studio's site for the "Made by way1ong" line; null — no link yet. */
  links: { site: 'https://way1ong.eu' as string | null },
  /** Where the app lives (decision of 28.11); wrangler.jsonc names the same domain — a test keeps them equal. */
  address: 'https://planet.way1ong.eu',

  /** Field of view of the camera, degrees, measured across the shorter side of the screen (C). */
  fovDeg: 45,
  /** One step of the wheel or of the +/- keys changes the height over the ground by this factor (C). */
  zoomStep: 1.15,
  /**
   * A touch is a tap when it moves less than `slopPx` and lasts less than `ms`; a tap on the globe flies to a place
   * whose mark is within `reachPx` of it (C).
   */
  tap: { slopPx: 10, ms: 500, reachPx: 30 },

  /**
   * The globe (C). Its radius is one scene unit; the camera's distance from its middle is counted in its radii.
   * `closest`, `farthest` — how near and how far the hand may bring the camera; `start` — the first look;
   * `turnDegPerScreen` — a drag across the whole shorter side of the screen turns the globe by this many degrees
   * when the camera is farthest, and slower as it comes nearer, in proportion to its height over the ground;
   * `maxLatDeg` — the camera does not go over a pole, the picture would turn over.
   * A flight to a place takes `flightMs` and ends `arrive` radii from the middle, right above the place; on the way
   * the camera rises by `lift` of the angle it travels (radians), so a long way is seen from higher up; the
   * scene of the place then fades in for `fadeMs`. Back from a place, the camera stands `leave` radii away.
   * The mark of a place is hidden when it faces the camera less than `markerFacing` (1 — straight at it, 0 — on
   * the edge of the globe).
   */
  globe: {
    closest: 1.2,
    farthest: 5,
    start: { lat: 28, lon: 22, distance: 2.9 },
    turnDegPerScreen: 200,
    maxLatDeg: 80,
    flightMs: 2400,
    arrive: 1.06,
    lift: 0.5,
    fadeMs: 700,
    leave: 1.6,
    markerFacing: 0.15,
    /** Stars round the globe (a decoration): how many, and how far, in the globe's radii (C). */
    stars: { count: 1500, distance: 40 },
  },

  /**
   * In a place (C), in metres: the camera stays at least `eyeM` over the ground and `clearM` away from every
   * monument, no farther than `farM` from the middle of the place and no higher than `ceilingM`. While "Forward"
   * or "Back" is held it covers `holdSharePerSecond` of the gap to the nearest monument every second, at least
   * `minSpeedM` a second and at most `maxSpeedM`; one press of a key or one notch of the wheel is a step of
   * `stepShare` of that gap. A flight to a monument takes `visitMs` and ends `visit.distance` of the monument's
   * height away from its middle, on the side of the bearing `visit.bearingDeg` (from north, clockwise), at
   * `visit.heightShare` of its height, looking at a point `visit.lookShare` of its height above its base. A drag
   * across the whole shorter side of the screen turns the view by `turnDegPerScreen` degrees.
   */
  scene: {
    /** In a place the view is wider than over the globe: one stands among the monuments (C). */
    fovDeg: 60,
    eyeM: 1.7,
    clearM: 3,
    farM: 3500,
    ceilingM: 1200,
    holdSharePerSecond: 0.6,
    minSpeedM: 4,
    maxSpeedM: 400,
    stepShare: 0.12,
    visitMs: 1600,
    visit: { distance: 2.4, bearingDeg: 145, heightShare: 0.16, lookShare: 0.34 },
    turnDegPerScreen: 120,
    /** How far the camera sees, metres: nearer than `nearM` and farther than `farClipM` nothing is drawn (C). */
    nearM: 0.5,
    farClipM: 30000,
    /**
     * The light of a place (a decoration): the sun of a late afternoon — its bearing from north and its height over
     * the horizon, degrees; how soft the edges of its shadows are; how bright the picture is after its colours are
     * fitted to the screen (C).
     */
    sun: { bearingDeg: 232, heightDeg: 24 },
    shadowSoftness: 3,
    exposure: 1.1,
    /**
     * The monuments as they stand now (a decoration where the sources give no number): the steps of the masonry are
     * drawn `stepM` high — not the courses counted; the casing left at the top of a pyramid covers `casingShare` of
     * its height now (C).
     */
    stepM: 2.5,
    casingShare: 0.22,
  },

  /**
   * The first look in each place (C): where the camera stands, metres east and north of the place's middle
   * and over the ground, and where it looks — the bearing from north, clockwise, and the tilt over the horizon.
   */
  places: {
    giza: {
      at: { east: 700, north: -760, up: 35 },
      bearingDeg: 318,
      tiltDeg: 3,
      /** The ground (a decoration, src/core/terrain.ts): flat round the pyramids, soft dunes farther out, metres. */
      dunes: { flatRadiusM: 1400, rampM: 700, amplitudeM: 11, wavelengthM: 280, edgeM: 4000 },
    },
  },

  /**
   * The app stays light (rule 7 of CLAUDE.md), in kilobytes (C): what opens at the start — the page, the code, the
   * styles and the map of the Earth; the scene of one place with whatever only it uses; one photo. The build stops
   * when anything is heavier (scripts/pwa.ts).
   */
  limits: { startKB: 1100, placeKB: 100, photoKB: 350 },
} as const;
