(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});
  const {
    CONFIG,
    InputManager,
    SoundManager,
    Player,
    TrappedExplorer,
    Equipment,
    Hazard,
    FlareLight,
    Particle,
    LEVELS,
    Renderer,
  } = CR;

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  class GameEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.input = new InputManager();
      this.sound = new SoundManager();

      this.rafId = null;
      this.lastTimestamp = 0;

      this.state = {
        mode: "menu", // "menu" | "playing" | "paused" | "level_complete" | "victory" | "game_over"
        levelIndex: 0,
        level: null,
        player: null,
        explorers: [],
        equipment: [],
        hazards: [],
        flares: [],
        particles: [],
        score: 0,
        levelStartScore: 0,
        timeRemaining: 0,
        lastTimeBonus: 0,
        time: 0,
        gameOverReason: "",
        placementPreview: null,
        feedback: null, // { text, color, life, maxLife }
        unlockedLevel2: false,
        highestUnlockedPhase: 0,
        level1Rescued: 0,
        level1TimeLeft: 0,
        level1EquipmentUsed: 0,
        level1Rating: "B",
        bestScore: 0,
      };

      this._loadProgress();
      this._loop = this._loop.bind(this);
      this._loadLevel(0, true);
      this.state.mode = "menu";
    }

    start() {
      this.input.attach();
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }

    destroy() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.input.detach();
    }

    startGame() {
      this.state.score = 0;
      this._loadLevel(0, true);
      this.state.mode = "playing";
      this.input.clearJustPressed();
    }

    togglePause() {
      if (this.state.mode === "playing") {
        this.state.mode = "paused";
      } else if (this.state.mode === "paused") {
        this.state.mode = "playing";
      }
    }

    restartLevel() {
      if (this.state.mode === "menu") return;
      this.state.score = this.state.levelStartScore;
      this._loadLevel(this.state.levelIndex, false);
      this.state.mode = "playing";
      this.input.clearJustPressed();
    }

    toggleMute() {
      return this.sound.toggle();
    }

    handleCanvasClick() {
      if (this.state.mode === "menu" || this.state.mode === "victory") {
        this.startGame();
      } else if (
        this.state.mode === "level_complete" ||
        this.state.mode === "level1_complete"
      ) {
        this._advanceLevel();
      } else if (this.state.mode === "game_over") {
        this.restartLevel();
      }
    }

    _loadLevel(index, resetScore) {
      const def = LEVELS[index];
      this.state.levelIndex = index;
      this.state.level = Object.assign({}, def, {
        ropes: def.ropes.map((rope) => Object.assign({}, rope)),
        hiddenPaths: (def.hiddenPaths || []).map((path) =>
          Object.assign({}, path, { discovered: false })
        ),
        switches: (def.switches || []).map((sw) =>
          Object.assign({}, sw, { active: false })
        ),
        doors: (def.doors || []).map((d) =>
          Object.assign({}, d, { open: false, openProgress: 0 })
        ),
        movingPlatforms: (def.movingPlatforms || []).map((mp) =>
          Object.assign({}, mp, {
            x: mp.startX,
            y: mp.startY,
            t: 0,
            dir: 1,
            dx: 0,
            dy: 0,
            active: mp.active !== false,
          })
        ),
      });
      this.state.player = new Player(def.spawn.x, def.spawn.y);
      const isLevel2 = String(def.id || "").startsWith("2-");
      if (isLevel2) {
        this.state.player.strictResources = true;
        this.state.player.inventory = {
          rope: 1,
          ladder: 1,
          kit: 1,
          flashlight: 1,
        };
        this.state.player.flashlightBattery = 100;
        this.state.player.flares = 1;
      }
      this.state.explorers = def.explorers.map(
        (e) => new TrappedExplorer(e.x, e.y, e.name, e)
      );
      this.state.equipment = def.equipment.map(
        (item) => new Equipment(item.x, item.y, item.type)
      );
      this.state.hazards = def.hazards.map((h) => new Hazard(h));
      this.state.flares = [];
      this.state.particles = [];
      this.state.timeRemaining = def.timeLimit;
      this.state.lastTimeBonus = 0;
      this.state.gameOverReason = "";
      if (resetScore) {
        this.state.score = 0;
      }
      this.state.levelStartScore = this.state.score;
    }

    _advanceLevel() {
      const next = this.state.levelIndex + 1;
      if (next < LEVELS.length) {
        this._loadLevel(next, false);
        this.state.mode = "playing";
      } else {
        this.state.mode = "victory";
      }
      this.input.clearJustPressed();
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DT);

      this._update(dt);
      this.renderer.render(this.state);

      this.rafId = requestAnimationFrame(this._loop);
    }

    _update(dt) {
      const s = this.state;
      s.time += dt;

      if (this.input.consume("mute")) {
        const on = this.sound.toggle();
        const btn = document.getElementById("btn-mute");
        if (btn) btn.textContent = on ? "SFX: ON" : "SFX: OFF";
      }

      if (s.mode === "menu") {
        if (this.input.consume("start")) {
          this.startGame();
        }
        return;
      }

      if (s.mode === "level_complete" || s.mode === "level1_complete") {
        if (this.input.consume("start")) {
          this._advanceLevel();
        }
        return;
      }

      if (s.mode === "victory") {
        if (this.input.consume("start")) {
          this.startGame();
        }
        return;
      }

      if (s.mode === "game_over") {
        if (this.input.consume("start") || this.input.consume("restart")) {
          this.restartLevel();
        }
        return;
      }

      if (this.input.consume("pause")) {
        this.togglePause();
        return;
      }

      if (this.input.consume("restart")) {
        this.restartLevel();
        return;
      }

      if (s.mode !== "playing") return;

      // Countdown timer with 20s warning alert
      const prevSec = Math.ceil(s.timeRemaining);
      s.timeRemaining -= dt;
      const curSec = Math.ceil(s.timeRemaining);
      if (curSec === 20 && prevSec > 20) {
        this.sound.hurt();
        this._showFeedback("EMERGENCY: 20 SECONDS LEFT!", "#ef4444");
      }
      if (s.timeRemaining <= 0) {
        s.timeRemaining = 0;
        this._triggerGameOver("Time expired before all explorers were extracted.");
        return;
      }

      this._updateMovingPlatforms(dt);
      this._updatePlayer(dt);
      if (s.player.strictResources && s.player.flashlightOn) {
        s.player.flashlightBattery = Math.max(0, s.player.flashlightBattery - dt * 4.5);
        if (s.player.flashlightBattery <= 0) {
          s.player.flashlightOn = false;
          s.player.inventory.flashlight = 0;
          this.sound.hurt();
          this._showFeedback("FLASHLIGHT BATTERY DEPLETED!", "#ef4444");
        }
      }
      this._updateSwitches();
      this._updateDoorAnimations(dt);
      this._updateFlashlightDiscoveries();
      this.state.placementPreview = this._computePlacementPreview();
      if (this.state.feedback) {
        this.state.feedback.life -= dt;
        if (this.state.feedback.life <= 0) this.state.feedback = null;
      }
      this._updateExplorers(dt);
      this._updateEquipment();
      this._updateHazards(dt);
      this._updateFlares(dt);
      this._updateParticles(dt);
    }

    _updatePlayer(dt) {
      const s = this.state;
      const p = s.player;
      const keys = this.input.keys;

      if (p.invulnTimer > 0) {
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      }
      p.interactionTimer = Math.max(0, p.interactionTimer - dt);
      if (p.interactionTimer === 0) p.interactionKind = null;

      // Check rope or ladder overlap before movement so vertical input can attach.
      const climbHitbox = { x: p.x + 3, y: p.y + 4, w: p.w - 6, h: p.h - 4 };
      const activeClimbable = s.level.ropes.find((r) =>
        rectsOverlap(climbHitbox, {
          x: r.x - (r.kind === "ladder" ? 10 : 8),
          y: r.kind === "ladder" ? r.y - 6 : r.y,
          w: r.kind === "ladder" ? 20 : 16,
          h: r.kind === "ladder" ? r.h + 12 : r.h,
        })
      );

      if (activeClimbable && (keys.up || keys.down)) {
        p.onRope = true;
        p.climbKind = activeClimbable.kind || "rope";
        p.x = activeClimbable.x - p.w / 2;
      } else if (!activeClimbable) {
        p.onRope = false;
        p.climbKind = null;
      }

      // Horizontal movement
      let moveDir = 0;
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;

      p.vx = moveDir * CONFIG.PLAYER_SPEED;
      if (moveDir !== 0) {
        p.facing = moveDir;
        p.walkCycle += dt * 14;
      }

      // Vertical movement
      if (p.onRope) {
        p.vy = 0;
        if (keys.up) p.vy = -CONFIG.PLAYER_CLIMB_SPEED;
        if (keys.down) p.vy = CONFIG.PLAYER_CLIMB_SPEED;
      } else {
        p.vy = Math.min(CONFIG.MAX_FALL_SPEED, p.vy + CONFIG.GRAVITY * dt);
      }

      // Jump buffering & coyote time for responsive platforming
      if (this.input.consume("jump")) {
        p.jumpBufferTimer = 0.1;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.onGround || p.onRope) {
        p.coyoteTimer = 0.1;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Jump
      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = CONFIG.PLAYER_JUMP_VELOCITY;
        p.onGround = false;
        p.onRope = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        this.sound.jump();
        this._spawnBurst(p.centerX, p.y + p.h, 5, "#94a3b8");
      }

      // Select rescue equipment slot with 1 / 2 / 3 / 4
      if (this.input.consume("slot1")) p.selectedSlot = "rope";
      if (this.input.consume("slot2")) p.selectedSlot = "ladder";
      if (this.input.consume("slot3")) p.selectedSlot = "kit";
      if (this.input.consume("slot4")) p.selectedSlot = "flashlight";

      // Use selected rescue equipment with E
      if (this.input.consume("useEquip")) {
        this._useSelectedEquipment();
      }

      // Drop flare
      if (this.input.consume("flare") && p.flares > 0) {
        p.flares -= 1;
        s.flares.push(new FlareLight(p.centerX, p.y + p.h));
        this.sound.flare();
        this._spawnBurst(p.centerX, p.y + p.h - 4, 10, "#fb923c");
      }

      // Move X + resolve horizontal collisions
      p.x += p.vx * dt;
      const solidObstacles = s.level.platforms
        .concat((s.level.movingPlatforms || []))
        .concat((s.level.doors || []).filter((d) => d.openProgress < 0.85));
      for (const plat of solidObstacles) {
        if (rectsOverlap(p, plat)) {
          if (p.vx > 0) p.x = plat.x - p.w;
          else if (p.vx < 0) p.x = plat.x + plat.w;
        }
      }

      // Move Y + resolve vertical collisions
      p.y += p.vy * dt;
      p.onGround = false;
      for (const plat of solidObstacles) {
        const isLadderEndpoint =
          p.onRope &&
          p.climbKind === "ladder" &&
          activeClimbable &&
          p.x < activeClimbable.x + 10 &&
          p.x + p.w > activeClimbable.x - 10 &&
          (plat.y === activeClimbable.topY || plat.y === activeClimbable.bottomY);
        if (isLadderEndpoint && (keys.up || keys.down)) continue;

        if (rectsOverlap(p, plat)) {
          if (p.vy > 0) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
          } else if (p.vy < 0) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }

      if (p.onRope && p.climbKind === "ladder" && activeClimbable) {
        if (keys.up && p.y <= activeClimbable.topY - p.h) {
          p.y = activeClimbable.topY - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (keys.down && p.y + p.h >= activeClimbable.bottomY) {
          p.y = activeClimbable.bottomY - p.h;
          p.vy = 0;
          p.onGround = true;
        }
      }

      // Hard single-screen canvas boundary clamp
      p.x = Math.max(20, Math.min(CONFIG.CANVAS_WIDTH - 20 - p.w, p.x));
      p.y = Math.max(24, Math.min(CONFIG.CANVAS_HEIGHT - 24 - p.h, p.y));

      // Update animation state
      if (p.onRope && Math.abs(p.vy) > 5) {
        p.animState = p.climbKind === "ladder" ? "ladder_climb" : "climb";
        p.walkCycle += dt * 10;
      } else if (!p.onGround) {
        p.animState = p.vy < 0 ? "jump" : "fall";
      } else if (Math.abs(p.vx) > 5) {
        p.animState = "walk";
      } else if (p.interactionTimer > 0) {
        p.animState = p.interactionKind === "treat" ? "treat" : "deploy";
      } else {
        p.animState = "idle";
      }
    }

    _updateExplorers(dt) {
      const s = this.state;
      const p = s.player;
      let followIndex = 0;

      for (const ex of s.explorers) {
        if (ex.state === "rescued") continue;

        ex.update(dt, p);

        if (
          !ex.injured &&
          ex.revealed &&
          (ex.state === "trapped" || ex.state === "waiting") &&
          rectsOverlap(p, ex)
        ) {
          ex.state = "following";
          s.score += CONFIG.SCORE_EXPLORER_PICKUP;
          this.sound.pickup();
          this._spawnBurst(ex.centerX, ex.centerY, 12, "#4ade80");
        }

        if (ex.state === "following") {
          followIndex += 1;
          const targetX = p.x - p.facing * (followIndex * 24);
          const targetY = p.y + (p.h - ex.h);
          const lerp = Math.min(1, dt * 8);
          ex.x += (targetX - ex.x) * lerp;
          ex.y += (targetY - ex.y) * lerp;

          if (rectsOverlap(ex, s.level.extraction) || rectsOverlap(p, s.level.extraction)) {
            ex.state = "rescued";
            s.score += CONFIG.SCORE_EXPLORER_RESCUE;
            this.sound.rescue();
            this._showFeedback(`${ex.name.toUpperCase()} RESCUED!`, "#2dd4bf");
            this._spawnBurst(
              s.level.extraction.x + s.level.extraction.w / 2,
              s.level.extraction.y + s.level.extraction.h / 2,
              18,
              "#2dd4bf"
            );
          }
        }
      }

      // Check level / phase completion
      const allRescued = s.explorers.every((e) => e.state === "rescued");
      if (allRescued) {
        const bonus = Math.round(s.timeRemaining) * CONFIG.SCORE_TIME_BONUS_PER_SEC;
        const isLevel2 = String(s.level.id || "").startsWith("2-");
        const spareGear =
          (s.player.inventory.rope || 0) +
          (s.player.inventory.ladder || 0) +
          (s.player.inventory.kit || 0);
        const conservationBonus = isLevel2 ? spareGear * 50 : 0;
        const multiplier = isLevel2 && s.timeRemaining >= 25 ? 1.5 : 1;
        const totalBonus = Math.round((bonus + conservationBonus) * multiplier);
        s.lastTimeBonus = totalBonus;
        s.score += totalBonus;
        this.sound.levelComplete();

        const phaseCount = (CR.LEVEL1_PHASES || []).length;
        const isLastLevel1Phase =
          phaseCount > 0 && s.levelIndex === phaseCount - 1;

        if (s.levelIndex < phaseCount) {
          s.level1Rescued += s.explorers.length;
          s.level1TimeLeft += Math.round(s.timeRemaining);
        }

        if (s.levelIndex + 1 > s.highestUnlockedPhase) {
          s.highestUnlockedPhase = Math.min(LEVELS.length - 1, s.levelIndex + 1);
        }
        if (s.score > s.bestScore) {
          s.bestScore = s.score;
        }

        if (isLastLevel1Phase) {
          s.unlockedLevel2 = true;
          s.level1Rating = this._computeRating(s.score, s.level1TimeLeft, s.level1EquipmentUsed);
          s.mode = "level1_complete";
        } else {
          s.mode =
            s.levelIndex + 1 < LEVELS.length ? "level_complete" : "victory";
        }
        this._saveProgress();
      }
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem("cave_rescue_g0997_progress");
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.highestUnlockedPhase === "number") {
          this.state.highestUnlockedPhase = Math.max(
            0,
            Math.min(LEVELS.length - 1, data.highestUnlockedPhase)
          );
        }
        this.state.unlockedLevel2 = Boolean(data.unlockedLevel2);
        if (typeof data.bestScore === "number") {
          this.state.bestScore = Math.max(0, data.bestScore);
        }
      } catch (_) {}
    }

    _saveProgress() {
      try {
        localStorage.setItem(
          "cave_rescue_g0997_progress",
          JSON.stringify({
            highestUnlockedPhase: this.state.highestUnlockedPhase,
            unlockedLevel2: this.state.unlockedLevel2,
            bestScore: this.state.bestScore,
          })
        );
      } catch (_) {}
    }

    _computeRating(score, timeLeft, equipmentUsed) {
      const efficiency = score + timeLeft * 2 - equipmentUsed * 20;
      if (efficiency >= 6500) return "S";
      if (efficiency >= 4500) return "A";
      if (efficiency >= 2500) return "B";
      return "C";
    }

      _updateMovingPlatforms(dt) {
        const s = this.state;
        const p = s.player;
        const list = s.level.movingPlatforms || [];
        for (const mp of list) {
          mp.dx = 0;
          mp.dy = 0;
          if (!mp.active) continue;

          const prevX = mp.x;
          const prevY = mp.y;
          const dist = Math.hypot(mp.endX - mp.startX, mp.endY - mp.startY) || 1;
          mp.t += (mp.speed / dist) * dt * mp.dir;
          if (mp.t >= 1) {
            mp.t = 1;
            mp.dir = -1;
          } else if (mp.t <= 0) {
            mp.t = 0;
            mp.dir = 1;
          }
          mp.x = mp.startX + (mp.endX - mp.startX) * mp.t;
          mp.y = mp.startY + (mp.endY - mp.startY) * mp.t;
          mp.dx = mp.x - prevX;
          mp.dy = mp.y - prevY;

          // Carry player if standing on top of the moving platform
          const onTop =
            p.x + p.w > mp.x &&
            p.x < mp.x + mp.w &&
            Math.abs(p.y + p.h - prevY) <= 6 &&
            p.vy >= 0;
          if (onTop) {
            p.x += mp.dx;
            p.y += mp.dy;
          }
        }
      }

      _updateDoorAnimations(dt) {
        for (const d of this.state.level.doors || []) {
          if (d.open && d.openProgress < 1) {
            d.openProgress = Math.min(1, d.openProgress + dt * 2.2);
          }
        }
      }

      _updateSwitches() {
        const s = this.state;
        const p = s.player;
        const switches = s.level.switches || [];
        const doors = s.level.doors || [];
        if (switches.length === 0) return;

        for (const sw of switches) {
          if (sw.active) continue;
          if (sw.kind === "plate" && rectsOverlap(p, sw)) {
            this._activateSwitch(sw, switches, doors);
          }
        }
      }

      _activateSwitch(sw, switches, doors) {
        if (sw.sequenceOrder) {
          const expected =
            switches.filter((x) => x.sequenceOrder && x.active).length + 1;
          if (sw.sequenceOrder !== expected) {
            for (const x of switches) {
              if (x.sequenceOrder) x.active = false;
            }
            this.sound.hurt();
            this._showFeedback("WRONG SEQUENCE - RESET!", "#ef4444");
            return;
          }
        }

        sw.active = true;
        this.sound.pickup();
        this._spawnBurst(sw.x + sw.w / 2, sw.y + sw.h / 2, 10, "#2dd4bf");
        this._showFeedback(
          sw.kind === "plate" ? "PRESSURE PLATE ACTIVATED" : "SWITCH ACTIVATED",
          "#2dd4bf"
        );

        // Open any door whose required switches are all active
        for (const door of doors) {
          if (door.open) continue;
          const req = switches.filter((x) => x.targetId === door.id);
          if (req.length > 0 && req.every((x) => x.active)) {
            door.open = true;
            this.sound.rescue();
            this._spawnBurst(door.x + door.w / 2, door.y + door.h / 2, 16, "#4ade80");
            this._showFeedback("CAVE DOOR UNLOCKED!", "#4ade80");
          }
        }

        // Activate any linked moving platform
        for (const mp of this.state.level.movingPlatforms || []) {
          if (mp.triggerId && mp.triggerId === sw.targetId) {
            mp.active = true;
            this._showFeedback("PLATFORM ACTIVATED!", "#38bdf8");
          }
        }
      }

      _updateFlashlightDiscoveries() {
      const { player, level, explorers } = this.state;
      if (!player.flashlightOn) return;

      const radius = CONFIG.FLASHLIGHT_RADIUS;
      for (const explorer of explorers) {
        if (explorer.hidden && !explorer.revealed &&
            Math.hypot(player.centerX - explorer.centerX, player.centerY - explorer.centerY) <= radius) {
          explorer.revealed = true;
          this._spawnBurst(explorer.centerX, explorer.centerY, 8, "#fbbf24");
        }
      }

      for (const path of level.hiddenPaths || []) {
        const x = (path.x1 + path.x2) / 2;
        const y = (path.y1 + path.y2) / 2;
        if (!path.discovered &&
            Math.hypot(player.centerX - x, player.centerY - y) <= radius) {
          path.discovered = true;
          this._spawnBurst(x, y, 8, "#38bdf8");
          this._showFeedback(`${path.label} REVEALED`, "#38bdf8");
        }
      }
    }

    _showFeedback(text, color = "#2dd4bf") {
      this.state.feedback = { text, color, life: 1.25, maxLife: 1.25 };
    }

    _computePlacementPreview() {
      const s = this.state;
      const p = s.player;
      const slot = p.selectedSlot;

      if (slot === "flashlight") {
        return { type: "flashlight", valid: p.inventory.flashlight > 0 };
      }

      if (slot === "kit") {
        return { type: "kit", valid: p.inventory.kit > 0 };
      }

      const qty = p.inventory[slot] || 0;
      if (slot === "ladder") {
        return this._computeLadderPreview(qty);
      }

      const x = Math.round(p.centerX);
      const startY = Math.round(p.centerY);
      const maxEnd = p.centerY + 135;

      // Stop cleanly at the first platform/floor below the player's feet
      let endY = Math.min(476, maxEnd);
      for (const plat of s.level.platforms) {
        if (plat.y >= p.y + p.h - 2 && x >= plat.x && x <= plat.x + plat.w) {
          endY = Math.min(endY, plat.y);
        }
      }

      const h = Math.round(endY - startY);
      const tooClose = s.level.ropes.some(
        (r) => Math.abs(r.x - x) < 18 && startY < r.y + r.h && endY > r.y
      );
      const valid = qty > 0 && h >= 28 && !tooClose;

      return { type: slot, x, y: startY, h: Math.max(24, h), valid };
    }

    _computeLadderPreview(quantity) {
      const s = this.state;
      const p = s.player;
      const x = Math.round(p.centerX);
      const maxGap = 190;
      const minGap = 44;
      const surfaces = s.level.platforms.filter((platform) => {
        const isSideWall = platform.h >= CONFIG.CANVAS_HEIGHT;
        const isCeiling = platform.y === 0;
        const isFloor = platform.y >= CONFIG.CANVAS_HEIGHT - 28 &&
          platform.w >= CONFIG.CANVAS_WIDTH;
        return !isSideWall && !isCeiling && (isFloor || platform.y > 24) &&
          x - 10 >= platform.x && x + 10 <= platform.x + platform.w;
      });

      const feetY = p.y + p.h;
      const anchor = surfaces
        .filter((platform) => Math.abs(platform.y - feetY) <= 18)
        .sort((a, b) => Math.abs(a.y - feetY) - Math.abs(b.y - feetY))[0];

      if (!anchor) {
        return { type: "ladder", x, y: Math.round(p.centerY - 36), h: 72, valid: false };
      }

      const candidates = surfaces
        .filter((platform) => {
          const gap = Math.abs(platform.y - anchor.y);
          if (platform === anchor || gap < minGap || gap > maxGap) return false;
          const top = Math.min(platform.y, anchor.y);
          const bottom = Math.max(platform.y, anchor.y);
          return !surfaces.some((obstacle) =>
            obstacle !== anchor &&
            obstacle !== platform &&
            obstacle.y > top + 2 &&
            obstacle.y < bottom - 2
          );
        })
        .sort((a, b) => Math.abs(a.y - anchor.y) - Math.abs(b.y - anchor.y));

      const target = candidates.find((platform) =>
        !s.level.ropes.some((r) =>
          Math.abs(r.x - x) < 18 &&
          Math.min(platform.y, anchor.y) < r.y + r.h &&
          Math.max(platform.y, anchor.y) > r.y
        )
      );

      if (!target) {
        return { type: "ladder", x, y: Math.round(p.centerY - 36), h: 72, valid: false };
      }

      const y = Math.min(anchor.y, target.y);
      const h = Math.abs(anchor.y - target.y);
      return {
        type: "ladder",
        x,
        y,
        h,
        topY: y,
        bottomY: y + h,
        valid: quantity > 0 && h >= minGap,
      };
    }

    _useSelectedEquipment() {
      const s = this.state;
      const p = s.player;
      const slot = p.selectedSlot;

      if (slot === "flashlight") {
        if (p.inventory.flashlight <= 0 || (p.strictResources && p.flashlightBattery <= 0)) {
          this._showFeedback("FLASHLIGHT DEPLETED!", "#ef4444");
          return;
        }
        p.flashlightOn = !p.flashlightOn;
        p.interactionTimer = 0.25;
        p.interactionKind = "flashlight";
        this.sound.flashlight();
        this._showFeedback(
          p.flashlightOn ? "FLASHLIGHT ON - SEARCHING CAVE" : "FLASHLIGHT OFF",
          "#38bdf8"
        );
        return;
      }

      if (slot === "kit") {
        if (p.inventory.kit <= 0) {
          this._showFeedback("NO FIRST AID KITS LEFT", "#ef4444");
          return;
        }

        if (!p.onGround) {
          this._showFeedback("STAND TO TREAT AN EXPLORER", "#ef4444");
          return;
        }

        const target = s.explorers
          .filter((explorer) =>
            explorer.injured &&
            explorer.revealed &&
            (explorer.state === "trapped" || explorer.state === "waiting")
          )
          .map((explorer) => ({
            explorer,
            distance: Math.hypot(p.centerX - explorer.centerX, p.centerY - explorer.centerY),
          }))
          .filter(({ distance }) => distance <= CONFIG.FIRST_AID_RANGE)
          .sort((a, b) => a.distance - b.distance)[0];

        if (!target) {
          this._showFeedback("MOVE CLOSER TO AN INJURED EXPLORER", "#ef4444");
          return;
        }

        target.explorer.injured = false;
        target.explorer.state = "waiting";
        p.inventory.kit -= 1;
        p.interactionTimer = 0.65;
        p.interactionKind = "treat";
        s.score = Math.max(0, s.score + CONFIG.SCORE_EXPLORER_TREATED - CONFIG.PENALTY_EQUIPMENT_USE);
        s.level1EquipmentUsed += 1;
        this.sound.firstAid();
        this._spawnBurst(target.explorer.centerX, target.explorer.centerY, 14, "#4ade80");
        this._showFeedback(`${target.explorer.name.toUpperCase()} STABILIZED - LEAD THEM TO EXIT`, "#4ade80");
        return;
      }

      const preview = this._computePlacementPreview();
      const equipmentSlot = preview.type;

      if (!p.inventory[equipmentSlot] || p.inventory[equipmentSlot] <= 0) {
        this._showFeedback(`NO ${equipmentSlot.toUpperCase()} LEFT`, "#ef4444");
        return;
      }

      if (!preview.valid) {
        this._showFeedback("CANNOT DEPLOY HERE", "#ef4444");
        return;
      }

      if (equipmentSlot === "rope") {
        s.level.ropes.push({ kind: "rope", x: preview.x, y: preview.y, h: preview.h });
        p.inventory.rope -= 1;
        s.score = Math.max(0, s.score - CONFIG.PENALTY_EQUIPMENT_USE);
        s.level1EquipmentUsed += 1;
        this.sound.pickup();
        this._spawnBurst(preview.x, preview.y, 10, "#c99b56");
        this._showFeedback(`ROPE DEPLOYED (-${CONFIG.PENALTY_EQUIPMENT_USE})`, "#c99b56");
      } else if (equipmentSlot === "ladder") {
        s.level.ropes.push({
          kind: "ladder",
          x: preview.x,
          y: preview.y,
          h: preview.h,
          topY: preview.topY,
          bottomY: preview.bottomY,
        });
        p.inventory.ladder -= 1;
        s.score = Math.max(0, s.score - CONFIG.PENALTY_EQUIPMENT_USE);
        s.level1EquipmentUsed += 1;
        p.interactionTimer = 0.4;
        this.sound.pickup();
        this._spawnBurst(preview.x, preview.y + 18, 10, "#e6c387");
        this._showFeedback(`LADDER PLACED (-${CONFIG.PENALTY_EQUIPMENT_USE})`, "#e6c387");
      }
    }

    _updateEquipment() {
      const s = this.state;
      const p = s.player;

      for (const item of s.equipment) {
        if (item.collected) continue;
        const dist = Math.hypot(
          p.centerX - (item.x + item.w / 2),
          p.centerY - (item.y + item.h / 2)
        );
        if (rectsOverlap(p, item) || dist <= item.range) {
          item.collected = true;
          item.used = true;
          s.score += CONFIG.SCORE_EQUIPMENT;
          this.sound.pickup();

          if (item.type === "medkit" || item.type === "kit") {
            p.inventory.kit += item.quantity;
            this._spawnBurst(item.x + 10, item.y + 10, 10, "#22c55e");
          } else if (item.type === "rope") {
            p.inventory.rope += item.quantity;
            this._spawnBurst(item.x + 10, item.y + 10, 10, "#c99b56");
          } else if (item.type === "ladder") {
            p.inventory.ladder += item.quantity;
            this._spawnBurst(item.x + 10, item.y + 10, 10, "#e6c387");
          } else if (item.type === "flare") {
            p.flares += 2;
            this._spawnBurst(item.x + 10, item.y + 10, 10, "#fb923c");
          } else if (item.type === "oxygen") {
            s.timeRemaining += 15;
            this._spawnBurst(item.x + 10, item.y + 10, 10, "#38bdf8");
          }
        }
      }
    }

    _updateHazards(dt) {
      const s = this.state;
      const p = s.player;

      for (const h of s.hazards) {
        if (h.type === "falling_rock") {
          if (h.state === "idle") {
            const dx = Math.abs(p.centerX - (h.x + h.w / 2));
            if (dx < h.triggerDistance && p.y > h.y) {
              h.state = "shaking";
              h.timer = 0.45;
            }
          } else if (h.state === "shaking") {
            h.timer -= dt;
            if (h.timer <= 0) {
              h.state = "falling";
              h.vy = 60;
            }
          } else if (h.state === "falling") {
            h.vy += CONFIG.GRAVITY * 0.9 * dt;
            h.y += h.vy * dt;

            // Reset when hitting floor
            if (h.y + h.h >= 476) {
              this._spawnBurst(h.x + h.w / 2, 474, 8, "#9ca3af");
              h.state = "cooldown";
              h.timer = 2.0;
              h.y = h.originY;
              h.vy = 0;
            }
          } else if (h.state === "cooldown") {
            h.timer -= dt;
            if (h.timer <= 0) {
              h.state = "idle";
            }
          }
        }

        // Player damage collision
        if (h.state !== "cooldown" && rectsOverlap(p, h)) {
          this._damagePlayer(h.damage);
        }
      }

      // Underground water hazard (Level 2)
      for (const w of s.level.water || []) {
        if (rectsOverlap(p, w)) {
          this._damagePlayer(18);
          p.vy = -260;
        }
      }
    }

    _damagePlayer(amount) {
      const p = this.state.player;
      if (p.invulnTimer > 0) return;

      p.health = Math.max(0, p.health - amount);
      p.invulnTimer = CONFIG.INVULN_DURATION;
      p.vy = -210;
      this.sound.hurt();
      this._spawnBurst(p.centerX, p.centerY, 12, "#ef4444");

      if (p.health <= 0) {
        this._triggerGameOver("The rescuer was critically injured.");
      }
    }

    _updateFlares(dt) {
      this.state.flares = this.state.flares.filter((fl) => {
        fl.life -= dt;
        return fl.life > 0;
      });
    }

    _updateParticles(dt) {
      const list = this.state.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
      }
    }

    _spawnBurst(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 140;
        this.state.particles.push(
          new Particle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 40,
            0.35 + Math.random() * 0.35,
            2 + Math.random() * 3,
            color
          )
        );
      }
    }

    _triggerGameOver(reason) {
      this.state.gameOverReason = reason;
      this.state.mode = "game_over";
      this.sound.gameOver();
    }
  }

  CR.GameEngine = GameEngine;
})(window);
