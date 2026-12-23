(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  /**
   * Two playable levels prepared for the 800x500 Cave Rescue arena.
   * Max player jump height is ~83px (v=-405, g=980).
   */
  CR.LEVELS = [
    {
      id: 1,
      name: "Crystal Hollow",
      subtitle: "Rescue 2 explorers and return to the Extraction Beacon",
      timeLimit: 120,
      darknessAlpha: 0.42,
      theme: {
        bgTop: "#0e1522",
        bgBottom: "#060910",
        farWall: "#121b2b",
        midWall: "#19263a",
        pathway: "#080d16",
        crystalColor: "45, 212, 191",
        rockFill: "#2a3345",
        rockFacet: "#364259",
        rockEdge: "#526382",
        rockShadow: "#141924",
        boundaryTrim: "#2dd4bf",
      },
      spawn: { x: 48, y: 112 },
      extraction: { x: 24, y: 90, w: 68, h: 64 },
      platforms: [
        // Outer bounds
        { x: 0, y: 0, w: 800, h: 24 },
        { x: 0, y: 476, w: 800, h: 24 },
        { x: 0, y: 0, w: 20, h: 500 },
        { x: 780, y: 0, w: 20, h: 500 },

        // Upper extraction ledge
        { x: 20, y: 154, w: 170, h: 22 },
        // Mid-upper stepping ledges
        { x: 250, y: 185, w: 140, h: 20 },
        { x: 455, y: 154, w: 150, h: 22 },
        { x: 645, y: 205, w: 135, h: 22 },

        // Middle cavern ledges
        { x: 100, y: 310, w: 210, h: 22 },
        { x: 380, y: 340, w: 190, h: 22 },
        { x: 615, y: 350, w: 165, h: 22 },

        // Lower cavern bridge
        { x: 20, y: 418, w: 165, h: 22 },
        { x: 260, y: 418, w: 160, h: 22 },
      ],
      ropes: [
        // Connects upper extraction ledge down to middle left
        { x: 168, y: 154, h: 166 },
        // Connects mid-upper right down to middle right
        { x: 660, y: 205, h: 155 },
        // Connects middle left down to floor
        { x: 210, y: 310, h: 166 },
      ],
      explorers: [
        { x: 710, y: 175, name: "Maya", injured: true, hidden: true },
        { x: 460, y: 446, name: "Leo" },
      ],
      hiddenPaths: [
        { x1: 315, y1: 245, x2: 365, y2: 318, label: "SIDE PASSAGE" },
      ],
      equipment: [
        { x: 310, y: 155, type: "flare" },
        { x: 130, y: 280, type: "oxygen" },
        { x: 690, y: 320, type: "medkit" },
        { x: 85, y: 388, type: "flare" },
      ],
      hazards: [
        // Floor spikes
        { type: "spikes", x: 200, y: 460, w: 50, h: 16, damage: 22 },
        { type: "spikes", x: 540, y: 460, w: 72, h: 16, damage: 22 },
        // Falling rocks
        { type: "falling_rock", x: 415, y: 24, w: 28, h: 26, damage: 28, triggerDistance: 85 },
        { type: "falling_rock", x: 605, y: 24, w: 28, h: 26, damage: 28, triggerDistance: 85 },
      ],
    },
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
