(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  /**
   * Two playable levels prepared for the 800x500 Cave Rescue arena.
   * Max player jump height is ~83px (v=-405, g=980).
   */
  CR.LEVELS = [
    ...(CR.LEVEL1_PHASES || []),
    ...(CR.LEVEL2_PHASES || []),
  ];
})(window);
