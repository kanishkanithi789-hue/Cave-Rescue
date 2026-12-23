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
      this.climbKind = null;
      this.health = CONFIG.MAX_HEALTH;
      this.maxHealth = CONFIG.MAX_HEALTH;
      this.flares = CONFIG.STARTING_FLARES;
      this.invulnTimer = 0;
      this.walkCycle = 0;
      this.animState = "idle"; // "idle" | "walk" | "jump" | "fall" | "climb" | "ladder_climb" | "deploy"
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.interactionTimer = 0;
      this.interactionKind = null;
      this.flashlightOn = false;
      this.flashlightBattery = 100; // % (unlimited in Level 1, drains in Level 2)
      this.strictResources = false;

      // Rescue equipment inventory
      this.selectedSlot = "rope";
      this.inventory = {
        rope: 2,
        ladder: 1,
        kit: 1,
        flashlight: 1,
      };
    }

    get centerX() {
      return this.x + this.w / 2;
    }

    get centerY() {
      return this.y + this.h / 2;
    }
  }

  class TrappedExplorer {
    constructor(x, y, name, options = {}) {
      this.x = x;
      this.y = y;
      this.w = 22;
      this.h = 30;
      this.name = name || "Explorer";
      // "trapped" | "waiting" | "following" | "rescued"
      this.state = options.state || "trapped";
      this.injured = Boolean(options.injured);
      this.hidden = Boolean(options.hidden);
      this.revealed = !this.hidden;
      this.shirtColor = options.shirtColor || "#fb7185";
      this.facing = options.facing || -1;
      this.bobPhase = options.bobPhase !== undefined ? options.bobPhase : Math.random() * Math.PI * 2;
      this.animTime = 0;
      this.alertRadius = options.alertRadius || 130;
    }

    get centerX() {
      return this.x + this.w / 2;
    }

    get centerY() {
      return this.y + this.h / 2;
    }

    update(dt, player) {
      this.animTime += dt;
      if (!player || this.state === "rescued") return;

      if (this.state === "trapped" || this.state === "waiting") {
        const dx = player.centerX - this.centerX;
        const dy = player.centerY - this.centerY;
        const dist = Math.hypot(dx, dy);
        this.facing = dx >= 0 ? 1 : -1;
        this.state = dist <= this.alertRadius ? "waiting" : "trapped";
      } else if (this.state === "following") {
        this.facing = player.facing;
      }
    }
  }

  class Equipment {
    constructor(x, y, type, options = {}) {
      this.x = x;
      this.y = y;
      this.w = 20;
      this.h = 20;
      this.type = type; // "medkit" | "flare" | "oxygen" | "rope" | "ladder" | "kit"
      this.quantity = options.quantity || 1;
      this.range = options.range || 32;
      this.used = false;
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
