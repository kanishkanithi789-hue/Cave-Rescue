(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  CR.CONFIG = {
    GAME_ID: "G0997",
    GAME_TITLE: "Cave Rescue",
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 500,

    // Physics
    GRAVITY: 980,
    MAX_FALL_SPEED: 540,
    PLAYER_SPEED: 210,
    PLAYER_JUMP_VELOCITY: -405,
    PLAYER_CLIMB_SPEED: 145,

    // Gameplay
    MAX_HEALTH: 100,
    INVULN_DURATION: 1.15,
    FLARE_DURATION: 6.0,
    FLARE_RADIUS: 185,
    FLASHLIGHT_RADIUS: 145,
    FLASHLIGHT_IDLE_RADIUS: 42,
    FIRST_AID_RANGE: 54,
    STARTING_FLARES: 1,

    // Scoring
    SCORE_EQUIPMENT: 100,
    SCORE_EXPLORER_PICKUP: 100,
    SCORE_EXPLORER_TREATED: 75,
    SCORE_EXPLORER_RESCUE: 250,
    SCORE_TIME_BONUS_PER_SEC: 10,
    PENALTY_EQUIPMENT_USE: 15,

    // Fixed-ish timestep clamp
    MAX_DT: 0.05,

    COLORS: {
      bgTop: "#0e131c",
      bgBottom: "#07090f",
      rockFill: "#2a3140",
      rockEdge: "#445066",
      rockShadow: "#171c26",
      rope: "#c99b56",
      extraction: "#2dd4bf",
      hazardSpike: "#ef4444",
      hazardRock: "#9ca3af",
      player: "#f59e0b",
      playerSuit: "#38bdf8",
      explorer: "#fb7185",
      explorerFollowing: "#4ade80",
      medkit: "#22c55e",
      flareItem: "#fb923c",
      oxygenItem: "#38bdf8",
      hudBg: "rgba(10, 14, 22, 0.78)",
      hudBorder: "rgba(148, 163, 184, 0.25)",
      text: "#e6ecf5",
      muted: "#94a3b8",
      amber: "#f59e0b",
      danger: "#ef4444",
      teal: "#2dd4bf",
    },
  };
})(window);
