(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});
  const { CONFIG } = CR;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 24;
      this.h = 34;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.onRope = false;
      this.health = CONFIG.MAX_HEALTH;
      this.maxHealth = CONFIG.MAX_HEALTH;
      this.flares = CONFIG.STARTING_FLARES;
      this.invulnTimer = 0;
      this.walkCycle = 0;
      this.animState = "idle"; // "idle" | "walk" | "jump" | "fall" | "climb"
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    get centerX() {
      return this.x + this.w / 2;
    }

    get centerY() {
      return this.y + this.h / 2;
    }
  }

  class TrappedExplorer {
    constructor(x, y, name) {
      this.x = x;
      this.y = y;
      this.w = 22;
      this.h = 30;
      this.name = name || "Explorer";
      this.state = "trapped"; // "trapped" | "following" | "rescued"
      this.bobPhase = Math.random() * Math.PI * 2;
    }

    get centerX() {
      return this.x + this.w / 2;
    }

    get centerY() {
      return this.y + this.h / 2;
    }
  }

  class Equipment {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.w = 20;
      this.h = 20;
      this.type = type; // "medkit" | "flare" | "oxygen"
      this.collected = false;
      this.bobPhase = Math.random() * Math.PI * 2;
    }
  }

  class Hazard {
    constructor(spec) {
      this.type = spec.type; // "spikes" | "falling_rock"
      this.x = spec.x;
      this.y = spec.y;
      this.w = spec.w;
      this.h = spec.h;
      this.damage = spec.damage || 25;

      // Falling rock state
      this.originY = spec.y;
      this.vy = 0;
      this.state = "idle"; // "idle" | "shaking" | "falling" | "cooldown"
      this.timer = spec.delay || 0;
      this.triggerDistance = spec.triggerDistance || 75;
    }
  }

  class FlareLight {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.life = CONFIG.FLARE_DURATION;
      this.maxLife = CONFIG.FLARE_DURATION;
    }
  }

  class Particle {
    constructor(x, y, vx, vy, life, size, color) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.life = life;
      this.maxLife = life;
      this.size = size;
      this.color = color;
    }
  }

  CR.Player = Player;
  CR.TrappedExplorer = TrappedExplorer;
  CR.Equipment = Equipment;
  CR.Hazard = Hazard;
  CR.FlareLight = FlareLight;
  CR.Particle = Particle;
})(window);
