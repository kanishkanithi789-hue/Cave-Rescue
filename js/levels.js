(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  /**
   * Two playable levels prepared for the 800x500 Cave Rescue arena.
   * Max player jump height is ~83px (v=-405, g=980).
   */
  CR.LEVELS = [
    ...(CR.LEVEL1_PHASES || []),
    {
      id: 2,
      name: "Abyssal Fault",
      subtitle: "Deeper tremor zone: rescue 3 explorers before time runs out",
      timeLimit: 135,
      darknessAlpha: 0.58,
      theme: {
        bgTop: "#1a1216",
        bgBottom: "#090608",
        farWall: "#23171d",
        midWall: "#2e1f26",
        pathway: "#100a0d",
        crystalColor: "245, 158, 11",
        rockFill: "#362b30",
        rockFacet: "#473940",
        rockEdge: "#6b545f",
        rockShadow: "#191216",
        boundaryTrim: "#f59e0b",
      },
      spawn: { x: 44, y: 102 },
      extraction: { x: 22, y: 80, w: 68, h: 64 },
      platforms: [
        // Outer bounds
        { x: 0, y: 0, w: 800, h: 24 },
        { x: 0, y: 476, w: 800, h: 24 },
        { x: 0, y: 0, w: 20, h: 500 },
        { x: 780, y: 0, w: 20, h: 500 },

        // Upper tier
        { x: 20, y: 144, w: 145, h: 22 },
        { x: 230, y: 165, w: 115, h: 20 },
        { x: 405, y: 144, w: 120, h: 20 },
        { x: 590, y: 165, w: 190, h: 22 },

        // Middle tier
        { x: 20, y: 282, w: 120, h: 20 },
        { x: 200, y: 295, w: 155, h: 22 },
        { x: 425, y: 270, w: 135, h: 22 },
        { x: 630, y: 295, w: 150, h: 22 },

        // Lower tier
        { x: 110, y: 405, w: 145, h: 20 },
        { x: 335, y: 385, w: 130, h: 20 },
        { x: 550, y: 405, w: 150, h: 20 },
      ],
      ropes: [
        { x: 138, y: 144, h: 148 },
        { x: 615, y: 165, h: 140 },
        { x: 290, y: 295, h: 180 },
        { x: 720, y: 295, h: 180 },
      ],
      explorers: [
        { x: 720, y: 135, name: "Aria" },
        { x: 55, y: 252, name: "Sam", injured: true, hidden: true },
        { x: 620, y: 446, name: "Kai" },
      ],
      hiddenPaths: [
        { x1: 360, y1: 210, x2: 410, y2: 278, label: "FAULT PASSAGE" },
      ],
      equipment: [
        { x: 278, y: 136, type: "flare" },
        { x: 455, y: 114, type: "oxygen" },
        { x: 482, y: 240, type: "medkit" },
        { x: 170, y: 375, type: "flare" },
        { x: 390, y: 355, type: "oxygen" },
      ],
      hazards: [
        { type: "spikes", x: 185, y: 460, w: 56, h: 16, damage: 25 },
        { type: "spikes", x: 385, y: 460, w: 74, h: 16, damage: 25 },
        { type: "spikes", x: 472, y: 270 - 16, w: 42, h: 16, damage: 20 },
        { type: "falling_rock", x: 350, y: 24, w: 28, h: 26, damage: 30, triggerDistance: 85 },
        { type: "falling_rock", x: 545, y: 24, w: 28, h: 26, damage: 30, triggerDistance: 85 },
        { type: "falling_rock", x: 700, y: 24, w: 28, h: 26, damage: 30, triggerDistance: 85 },
      ],
    },
  ];
})(window);
