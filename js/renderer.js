(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});
  const { CONFIG } = CR;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = CONFIG.CANVAS_WIDTH;
      this.height = CONFIG.CANVAS_HEIGHT;
      this.env = new CR.EnvironmentRenderer(this.width, this.height);

      // Offscreen lighting layer for smooth darkness + flashlight/flare cutout
      this.lightCanvas = document.createElement("canvas");
      this.lightCanvas.width = this.width;
      this.lightCanvas.height = this.height;
      this.lightCtx = this.lightCanvas.getContext("2d");
    }

    render(state) {
      const ctx = this.ctx;
      const { COLORS } = CONFIG;

      // 1. Background cave environment
      this.env.drawBackground(ctx, state.level, state.time);

      if (state.level) {
        this.env.drawExtractionZone(ctx, state.level.extraction, state.time);
        this.env.drawRopes(ctx, state.level.ropes);
        this.env.drawPlatforms(ctx, state.level.platforms, state.level);
        this.env.drawMovingPlatforms(ctx, state.level.movingPlatforms, state.time);
        this.env.drawDoors(ctx, state.level.doors, state.time);
        this.env.drawSwitches(ctx, state.level.switches, state.time);
        this.env.drawWater(ctx, state.level.water, state.time);
        this.env.drawHazards(ctx, state.hazards, state.time);
        this._drawEquipment(ctx, state.equipment, state.time);
        this._drawExplorers(ctx, state.explorers, state.time, state.player);
        this._drawHiddenPaths(ctx, state.level.hiddenPaths);
        this._drawFlares(ctx, state.flares, state.time);
        this._drawPlacementPreview(ctx, state.placementPreview, state.mode);
        this._drawPlayer(ctx, state.player, state.time);
        this._drawParticles(ctx, state.particles);
        this._drawLighting(ctx, state);
        this._drawHUD(ctx, state);
        this._drawFeedbackToast(ctx, state.feedback);
      }

      // Overlay screens
      if (state.mode === "menu") {
        this._drawMenuOverlay(ctx, state);
      } else if (state.mode === "paused") {
        this._drawOverlayCard(
          ctx,
          "PAUSED",
          "Press P / Esc to resume or R to restart level",
          COLORS.amber
        );
      } else if (state.mode === "level1_complete") {
        this._drawLevel1Summary(ctx, state);
      } else if (state.mode === "level_complete") {
        this._drawOverlayCard(
          ctx,
          `LEVEL ${state.level.id} CLEARED!`,
          `Time Bonus: +${state.lastTimeBonus}  |  Score: ${state.score}`,
          COLORS.teal,
          "Press Enter or Space for Next Level"
        );
      } else if (state.mode === "victory") {
        this._drawOverlayCard(
          ctx,
          "MISSION COMPLETE",
          `All explorers rescued! Final Score: ${state.score}`,
          COLORS.teal,
          "Press Enter or Space to Play Again"
        );
      } else if (state.mode === "game_over") {
        this._drawOverlayCard(
          ctx,
          "RESCUE FAILED",
          state.gameOverReason || "Try again!",
          COLORS.danger,
          "Press Enter, Space, or R to Retry"
        );
      }
    }

    _drawBackgroundDepth(ctx, time) {
      ctx.save();
      ctx.fillStyle = "rgba(30, 41, 59, 0.25)";
      for (const col of this.bgColumns) {
        ctx.beginPath();
        ctx.moveTo(col.x, 0);
        ctx.lineTo(col.x + col.w, 0);
        ctx.lineTo(col.x + col.w * 0.78, col.h);
        ctx.lineTo(col.x + col.w * 0.22, col.h + 18);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle glowing cave crystals
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
      ctx.fillStyle = `rgba(45, 212, 191, ${0.14 + pulse * 0.1})`;
      const crystals = [
        [140, 290],
        [490, 140],
        [695, 340],
        [330, 460],
      ];
      for (const [cx, cy] of crystals) {
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawExtractionZone(ctx, ex, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.5);
      ctx.save();
      ctx.fillStyle = `rgba(45, 212, 191, ${0.1 + pulse * 0.12})`;
      ctx.strokeStyle = `rgba(45, 212, 191, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
      ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);

      // Upward extraction chevron
      const midX = ex.x + ex.w / 2;
      const baseY = ex.y + ex.h - 14;
      ctx.beginPath();
      ctx.moveTo(midX - 10, baseY);
      ctx.lineTo(midX, baseY - 12);
      ctx.lineTo(midX + 10, baseY);
      ctx.stroke();

      ctx.fillStyle = "#99f6e4";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EXIT", midX, ex.y + 14);
      ctx.restore();
    }

    _drawPlatforms(ctx, platforms) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const p of platforms) {
        ctx.fillStyle = COLORS.rockFill;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Top highlight rim
        ctx.fillStyle = COLORS.rockEdge;
        ctx.fillRect(p.x, p.y, p.w, 4);

        // Bottom shadow edge
        ctx.fillStyle = COLORS.rockShadow;
        ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
      }
      ctx.restore();
    }

    _drawRopes(ctx, ropes) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const r of ropes) {
        ctx.strokeStyle = COLORS.rope;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x, r.y + r.h);
        ctx.stroke();

        // Rope knots / rungs
        ctx.fillStyle = "#e6c387";
        for (let y = r.y + 12; y < r.y + r.h; y += 22) {
          ctx.fillRect(r.x - 4, y, 8, 3);
        }
      }
      ctx.restore();
    }

    _drawHazards(ctx, hazards, time) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const h of hazards) {
        if (h.type === "spikes") {
          ctx.fillStyle = COLORS.hazardSpike;
          const count = Math.max(2, Math.floor(h.w / 12));
          const step = h.w / count;
          for (let i = 0; i < count; i++) {
            const sx = h.x + i * step;
            ctx.beginPath();
            ctx.moveTo(sx, h.y + h.h);
            ctx.lineTo(sx + step / 2, h.y);
            ctx.lineTo(sx + step, h.y + h.h);
            ctx.closePath();
            ctx.fill();
          }
        } else if (h.type === "falling_rock") {
          const shakeX =
            h.state === "shaking" ? Math.sin(time * 55) * 2.5 : 0;
          const rx = h.x + shakeX;
          ctx.fillStyle = h.state === "shaking" ? "#fca5a5" : COLORS.hazardRock;
          ctx.beginPath();
          ctx.moveTo(rx + h.w * 0.15, h.y);
          ctx.lineTo(rx + h.w * 0.85, h.y);
          ctx.lineTo(rx + h.w, h.y + h.h * 0.55);
          ctx.lineTo(rx + h.w * 0.5, h.y + h.h);
          ctx.lineTo(rx, h.y + h.h * 0.55);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "#374151";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawEquipment(ctx, equipment, time) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const item of equipment) {
        if (item.collected) continue;
        const bob = Math.sin(time * 3.2 + item.bobPhase) * 3;
        const x = item.x;
        const y = item.y + bob;

        if (item.type === "medkit") {
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(x, y, item.w, item.h);
          ctx.fillStyle = COLORS.medkit;
          ctx.fillRect(x + 8, y + 4, 4, 12);
          ctx.fillRect(x + 4, y + 8, 12, 4);
          ctx.strokeStyle = COLORS.medkit;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, item.w, item.h);
        } else if (item.type === "flare") {
          ctx.fillStyle = COLORS.flareItem;
          ctx.fillRect(x + 6, y + 2, 8, 16);
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(x + 10, y + 3, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.type === "oxygen") {
          ctx.fillStyle = COLORS.oxygenItem;
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 2, 12, 16, 4);
          ctx.fill();
          ctx.fillStyle = "#e0f2fe";
          ctx.fillRect(x + 7, y, 6, 3);
        }
      }
      ctx.restore();
    }

    _drawExplorers(ctx, explorers, time, player) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const ex of explorers) {
        if (ex.state === "rescued" || !ex.revealed) continue;
        const isWaiting = ex.state === "waiting";
        const isFollowing = ex.state === "following";
        const bob =
          isFollowing ? 0 : Math.sin(time * (isWaiting ? 5 : 3) + ex.bobPhase) * 2;
        const wave =
          isWaiting
            ? Math.sin(time * 12 + ex.bobPhase) * 5
            : Math.sin(time * 4 + ex.bobPhase) * 2.5;
        const x = ex.x;
        const y = ex.y + bob;
        const bodyColor = isFollowing
          ? COLORS.explorerFollowing
          : isWaiting
            ? "#fbbf24"
            : ex.shirtColor || COLORS.explorer;

        // Pulsing locator ring for trapped / waiting explorers
        if (!isFollowing) {
          const ringPulse = (time * (isWaiting ? 2.0 : 1.0) + ex.bobPhase) % 1;
          ctx.strokeStyle = isWaiting
            ? `rgba(251, 191, 36, ${0.7 * (1 - ringPulse)})`
            : `rgba(251, 113, 133, ${0.55 * (1 - ringPulse)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ex.centerX, ex.centerY, 12 + ringPulse * 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Raised waving arms
        ctx.fillStyle = bodyColor;
        ctx.fillRect(x, y + 8 - Math.max(0, wave), 4, 10);
        ctx.fillRect(x + 18, y + 8 - Math.max(0, -wave), 4, 10);

        // Body
        ctx.fillStyle = bodyColor;
        ctx.fillRect(x + 3, y + 10, 16, 16);

        // Safety harness stripe
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(x + 3, y + 17, 16, 3);

        // Head / helmet
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(x + 11, y + 7, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isFollowing ? "#166534" : "#9f1239";
        ctx.fillRect(x + 6, y + 1, 10, 3);

        // Legs
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x + 4, y + 26, 6, 4);
        ctx.fillRect(x + 12, y + 26, 6, 4);

        // Status indicator above explorer
        const pulse = 0.5 + 0.5 * Math.sin(time * (isWaiting ? 8 : 5) + ex.bobPhase);
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        if (isWaiting) {
          ctx.fillStyle = `rgba(253, 224, 71, ${0.75 + pulse * 0.25})`;
          ctx.fillText(`HERE! (${ex.name})`, x + 11, y - 8);
        } else if (ex.injured) {
          ctx.fillStyle = `rgba(248, 113, 113, ${0.75 + pulse * 0.25})`;
          ctx.fillText("INJURED", x + 11, y - 8);
          if (
            player &&
            player.onGround &&
            Math.hypot(player.centerX - ex.centerX, player.centerY - ex.centerY) <= CONFIG.FIRST_AID_RANGE
          ) {
            ctx.fillStyle = "#86efac";
            ctx.fillText("[E] TREAT", x + 11, y - 19);
          }
        } else if (ex.state === "trapped") {
          ctx.fillStyle = `rgba(251, 113, 133, ${0.65 + pulse * 0.35})`;
          ctx.fillText("HELP!", x + 11, y - 7);
        } else {
          ctx.fillStyle = "rgba(74, 222, 128, 0.9)";
          ctx.fillText(ex.name, x + 11, y - 6);
        }
      }
      ctx.restore();
    }

    _drawHiddenPaths(ctx, paths = []) {
      ctx.save();
      for (const path of paths) {
        if (!path.discovered) continue;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.fillStyle = "rgba(56, 189, 248, 0.9)";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(path.x1, path.y1);
        ctx.lineTo(path.x2, path.y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(path.x2, path.y2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(path.label, (path.x1 + path.x2) / 2, (path.y1 + path.y2) / 2 - 8);
      }
      ctx.restore();
    }

    _drawFlares(ctx, flares, time) {
      ctx.save();
      for (const fl of flares) {
        const alpha = Math.min(1, fl.life / 1.5);
        const flicker = 0.85 + 0.15 * Math.sin(time * 28);
        ctx.fillStyle = `rgba(251, 146, 60, ${alpha})`;
        ctx.fillRect(fl.x - 3, fl.y - 6, 6, 12);
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha * flicker})`;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y - 6, 6 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, time) {
      if (!p) return;
      if (p.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0) {
        return; // Brief blink on damage
      }
      const { COLORS } = CONFIG;
      ctx.save();

      // Subtle idle breathing bob
      const bob = p.animState === "idle" ? Math.sin(time * 3.5) * 0.8 : 0;
      const stride =
        p.animState === "walk"
          ? Math.sin(p.walkCycle) * 4.5
          : p.animState === "climb"
            ? Math.sin(p.walkCycle) * 2.5
            : p.animState === "ladder_climb"
              ? Math.sin(p.walkCycle) * 3.5
            : p.animState === "jump"
              ? 2.5
              : 0;
      const armSwing =
        p.animState === "walk"
          ? -Math.sin(p.walkCycle) * 4
          : p.animState === "jump"
            ? -5
            : p.animState === "climb"
              ? Math.sin(p.walkCycle) * 4
              : p.animState === "ladder_climb"
                ? Math.sin(p.walkCycle) * 5
              : 0;
      const ladderReach = p.animState === "ladder_climb"
        ? Math.sin(p.walkCycle) * 4
        : 0;
      const deployReach = p.animState === "deploy" ? 4 : 0;
      const treatReach = p.animState === "treat" ? 3 : 0;

      // Mirror around player center based on facing direction
      ctx.translate(p.centerX, p.y + bob);
      ctx.scale(p.facing, 1);

      // Rescue backpack (behind character)
      ctx.fillStyle = "#334155";
      ctx.fillRect(-12, 11, 7, 15);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-10, 15, 3, 7);

      // Back leg
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-5 - stride * 0.8, 25, 5, 9);

      // Back arm
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(
        -2 - armSwing * 0.6,
        13 - ladderReach - deployReach + treatReach,
        5,
        11
      );

      // Torso (rescue suit)
      ctx.fillStyle = COLORS.playerSuit;
      ctx.fillRect(-7, 10, 14, 16);

      // High-visibility rescue vest stripe
      ctx.fillStyle = COLORS.player;
      ctx.fillRect(-7, 16, 14, 4);

      // Front leg
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0 + stride * 0.8, 25, 5, 9);

      // Front arm
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(
        2 + armSwing * 0.6,
        13 + ladderReach - deployReach + treatReach,
        5,
        11
      );

      // Helmet
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.arc(0, 7, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Visor / face
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(2, 5, 6, 4);

      // Headlamp housing & lens
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(4, 1, 5, 4);
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(9, 3, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      ctx.save();
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.restore();
    }

    _drawPlacementPreview(ctx, preview, mode) {
      if (
        mode !== "playing" ||
        !preview ||
        preview.type === "kit" ||
        preview.type === "flashlight"
      ) return;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = preview.valid
        ? "rgba(45, 212, 191, 0.75)"
        : "rgba(239, 68, 68, 0.5)";

      if (preview.type === "ladder") {
        ctx.beginPath();
        ctx.moveTo(preview.x - 6, preview.y);
        ctx.lineTo(preview.x - 6, preview.y + preview.h);
        ctx.moveTo(preview.x + 6, preview.y);
        ctx.lineTo(preview.x + 6, preview.y + preview.h);
        for (let y = preview.y + 10; y < preview.y + preview.h - 4; y += 16) {
          ctx.moveTo(preview.x - 6, y);
          ctx.lineTo(preview.x + 6, y);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(preview.x, preview.y);
        ctx.lineTo(preview.x, preview.y + preview.h);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawFeedbackToast(ctx, feedback) {
      if (!feedback) return;
      const alpha = Math.min(1, feedback.life / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(10, 14, 22, 0.85)";
      ctx.strokeStyle = feedback.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - 110, 48, 220, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = feedback.color;
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(feedback.text, this.width / 2, 61);
      ctx.restore();
    }

    _drawLighting(ctx, state) {
      const darkness = state.level.darknessAlpha || 0.4;
      const lctx = this.lightCtx;
      lctx.clearRect(0, 0, this.width, this.height);
      lctx.fillStyle = `rgba(3, 6, 12, ${darkness})`;
      lctx.fillRect(0, 0, this.width, this.height);

      lctx.save();
      lctx.globalCompositeOperation = "destination-out";

      // Player headlamp and selected rescue flashlight
      if (state.player) {
        const px = state.player.centerX + state.player.facing * 26;
        const py = state.player.centerY - 4;
        const radius = state.player.flashlightOn
          ? CONFIG.FLASHLIGHT_RADIUS
          : CONFIG.FLASHLIGHT_IDLE_RADIUS;
        const grad = lctx.createRadialGradient(
          px,
          py,
          12,
          px,
          py,
          radius
        );
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(px, py, radius, 0, Math.PI * 2);
        lctx.fill();
      }

      // Extraction beacon glow
      const ex = state.level.extraction;
      const exGrad = lctx.createRadialGradient(
        ex.x + ex.w / 2,
        ex.y + ex.h / 2,
        10,
        ex.x + ex.w / 2,
        ex.y + ex.h / 2,
        120
      );
      exGrad.addColorStop(0, "rgba(0,0,0,0.95)");
      exGrad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = exGrad;
      lctx.beginPath();
      lctx.arc(ex.x + ex.w / 2, ex.y + ex.h / 2, 120, 0, Math.PI * 2);
      lctx.fill();

      // Active flares
      for (const fl of state.flares) {
        const r = CONFIG.FLARE_RADIUS * Math.min(1, fl.life / 0.8);
        const fGrad = lctx.createRadialGradient(fl.x, fl.y, 14, fl.x, fl.y, r);
        fGrad.addColorStop(0, "rgba(0,0,0,1)");
        fGrad.addColorStop(1, "rgba(0,0,0,0)");
        lctx.fillStyle = fGrad;
        lctx.beginPath();
        lctx.arc(fl.x, fl.y, r, 0, Math.PI * 2);
        lctx.fill();
      }

      lctx.restore();
      ctx.drawImage(this.lightCanvas, 0, 0);
    }

    _drawHUD(ctx, state) {
      const { COLORS } = CONFIG;
      ctx.save();
      ctx.fillStyle = COLORS.hudBg;
      ctx.fillRect(0, 0, this.width, 36);
      ctx.strokeStyle = COLORS.hudBorder;
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.lineTo(this.width, 36);
      ctx.stroke();

      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textBaseline = "middle";

      // Level & Game ID
      ctx.fillStyle = COLORS.amber;
      ctx.textAlign = "left";
      ctx.fillText(`LVL ${state.level.id}: ${state.level.name.toUpperCase()}`, 14, 18);

      // Health bar
      const hpX = 205;
      const hpW = 100;
      const hpPct = Math.max(0, state.player.health / state.player.maxHealth);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(hpX, 12, hpW, 12);
      ctx.fillStyle = hpPct > 0.35 ? "#22c55e" : COLORS.danger;
      ctx.fillRect(hpX, 12, hpW * hpPct, 12);
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.strokeRect(hpX, 12, hpW, 12);
      ctx.fillStyle = COLORS.text;
      ctx.fillText("HP", hpX - 22, 18);

      // Rescued count
      const rescued = state.explorers.filter((e) => e.state === "rescued").length;
      const total = state.explorers.length;
      ctx.fillStyle = COLORS.teal;
      ctx.fillText(`SAVED ${rescued}/${total}`, 330, 18);

      // Flares
      ctx.fillStyle = COLORS.flareItem;
      ctx.fillText(`FLARES: ${state.player.flares}`, 435, 18);

      // Timer with flashing emergency warning at <= 20s
      const timeLeft = Math.max(0, Math.ceil(state.timeRemaining));
      const urgent = timeLeft <= 20 && Math.floor(state.time * 4) % 2 === 0;
      ctx.fillStyle = urgent ? "#fca5a5" : timeLeft <= 20 ? COLORS.danger : COLORS.text;
      ctx.textAlign = "right";
      ctx.fillText(timeLeft <= 20 ? `⚠ ${timeLeft}s` : `TIME: ${timeLeft}s`, 650, 18);

      // Score
      ctx.fillStyle = COLORS.amber;
      ctx.fillText(`SCORE: ${state.score}`, 784, 18);

      // Bottom-left equipment slot bar
      this._drawEquipmentBar(ctx, state.player);

      // Bottom-right dynamic multi-step objective indicator
      this._drawObjectiveIndicator(ctx, state);

      ctx.restore();
    }

    _drawObjectiveIndicator(ctx, state) {
      const doors = state.level.doors || [];
      const lockedDoor = doors.find((d) => !d.open);
      const hiddenEx = state.explorers.find((e) => e.state !== "rescued" && !e.revealed);
      const injuredEx = state.explorers.find((e) => e.state !== "rescued" && e.revealed && e.injured);
      const waitingEx = state.explorers.find((e) => e.state === "trapped" || e.state === "waiting");
      const followingEx = state.explorers.find((e) => e.state === "following");

      let text = "ALL CLEAR";
      let color = "#2dd4bf";
      if (lockedDoor) {
        text = "OBJECTIVE: ACTIVATE SWITCHES";
        color = "#f59e0b";
      } else if (hiddenEx) {
        text = "OBJECTIVE: SCAN WITH LAMP [4]+[E]";
        color = "#38bdf8";
      } else if (injuredEx) {
        text = `OBJECTIVE: TREAT ${injuredEx.name.toUpperCase()} [3]+[E]`;
        color = "#fb7185";
      } else if (waitingEx) {
        text = `OBJECTIVE: REACH ${waitingEx.name.toUpperCase()}`;
        color = "#fbbf24";
      } else if (followingEx) {
        text = "OBJECTIVE: ESCORT TO EXIT!";
        color = "#4ade80";
      }

      ctx.save();
      ctx.fillStyle = "rgba(10, 14, 22, 0.82)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(this.width - 252, this.height - 46, 238, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, this.width - 133, this.height - 31);
      ctx.restore();
    }

    _drawEquipmentBar(ctx, player) {
      if (!player || !player.inventory) return;
      const slots = [
        { key: "1", id: "rope", label: "ROPE", color: "#c99b56", qty: player.inventory.rope },
        { key: "2", id: "ladder", label: "LADR", color: "#e6c387", qty: player.inventory.ladder },
        { key: "3", id: "kit", label: "AID", color: "#22c55e", qty: player.inventory.kit },
        {
          key: "4",
          id: "flashlight",
          label: player.strictResources
            ? `LMP ${Math.ceil(player.flashlightBattery)}%`
            : player.flashlightOn
              ? "LAMP ON"
              : "LAMP",
          color: player.strictResources && player.flashlightBattery <= 20 ? "#ef4444" : "#38bdf8",
          qty: player.inventory.flashlight,
        },
      ];

      const startX = 14;
      const startY = this.height - 54;
      const boxW = 58;
      const boxH = 40;
      const gap = 8;

      ctx.save();
      slots.forEach((slot, i) => {
        const x = startX + i * (boxW + gap);
        const y = startY;
        const selected = player.selectedSlot === slot.id;

        ctx.fillStyle = selected ? "rgba(30, 41, 59, 0.92)" : "rgba(10, 14, 22, 0.78)";
        ctx.strokeStyle = selected ? "#f59e0b" : "rgba(148, 163, 184, 0.3)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(x, y, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        // Key badge
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(slot.key, x + 5, y + 11);

        // Mini icon
        if (slot.id === "rope") {
          ctx.strokeStyle = slot.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + 28, y + 8);
          ctx.lineTo(x + 28, y + 24);
          ctx.stroke();
        } else if (slot.id === "ladder") {
          ctx.strokeStyle = slot.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 23, y + 8);
          ctx.lineTo(x + 23, y + 24);
          ctx.moveTo(x + 33, y + 8);
          ctx.lineTo(x + 33, y + 24);
          ctx.moveTo(x + 23, y + 13);
          ctx.lineTo(x + 33, y + 13);
          ctx.moveTo(x + 23, y + 19);
          ctx.lineTo(x + 33, y + 19);
          ctx.stroke();
        } else if (slot.id === "kit") {
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(x + 22, y + 10, 12, 12);
          ctx.fillStyle = slot.color;
          ctx.fillRect(x + 26, y + 12, 4, 8);
          ctx.fillRect(x + 24, y + 14, 8, 4);
        } else {
          ctx.fillStyle = slot.color;
          ctx.beginPath();
          ctx.arc(x + 28, y + 15, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(x + 24, y + 20, 8, 3);
        }

        // Label + quantity
        ctx.fillStyle = slot.qty > 0 ? "#e2e8f0" : "#64748b";
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${slot.label} x${slot.qty}`, x + boxW / 2, y + 34);
      });

      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "600 10px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("[1-4] Select  [E] Use", startX + 4 * (boxW + gap) + 4, startY + 24);
      ctx.restore();
    }

    _drawMenuOverlay(ctx, state) {
      ctx.save();
      ctx.fillStyle = "rgba(6, 9, 15, 0.72)";
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.textAlign = "center";
      ctx.fillStyle = CONFIG.COLORS.amber;
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(`GAME ID ${CONFIG.GAME_ID}`, this.width / 2, 145);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 46px system-ui, sans-serif";
      ctx.fillText("CAVE RESCUE", this.width / 2, 200);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "400 16px system-ui, sans-serif";
      ctx.fillText(
        "Locate trapped explorers, collect gear, and escort them to the EXIT beacon.",
        this.width / 2,
        242
      );

      ctx.fillStyle = CONFIG.COLORS.teal;
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.fillText(
        "2 Playable Levels  •  Crystal Hollow  &  Abyssal Fault",
        this.width / 2,
        274
      );

      // Start button prompt
      const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
      ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - 125, 316, 250, 48, 10);
      ctx.fill();

      ctx.fillStyle = "#0b0e14";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.fillText("PRESS ENTER / CLICK", this.width / 2, 346);

      if (state.bestScore > 0 || state.unlockedLevel2) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 12px system-ui, sans-serif";
        const badge = state.unlockedLevel2 ? "  •  LEVEL 2 UNLOCKED" : "";
        ctx.fillText(`BEST SCORE: ${state.bestScore}${badge}`, this.width / 2, 386);
      }
      ctx.restore();
    }

    _drawLevel1Summary(ctx, state) {
      ctx.save();
      ctx.fillStyle = "rgba(6, 9, 15, 0.82)";
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
      ctx.strokeStyle = CONFIG.COLORS.teal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - 235, this.height / 2 - 125, 470, 250, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = CONFIG.COLORS.amber;
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText("ALL 10 PHASES COMPLETED", this.width / 2, this.height / 2 - 90);

      ctx.fillStyle = CONFIG.COLORS.teal;
      ctx.font = "800 28px system-ui, sans-serif";
      ctx.fillText("LEVEL 1 COMPLETE!", this.width / 2, this.height / 2 - 58);

      // Stats rows
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(
        `Explorers Rescued: ${state.level1Rescued}   |   Time Saved: ${state.level1TimeLeft}s`,
        this.width / 2,
        this.height / 2 - 16
      );
      ctx.fillText(
        `Total Score: ${state.score}   |   Gear Used: ${state.level1EquipmentUsed}`,
        this.width / 2,
        this.height / 2 + 14
      );

      // Performance rating badge
      ctx.fillStyle = CONFIG.COLORS.amber;
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.fillText(`RATING: ${state.level1Rating}`, this.width / 2, this.height / 2 + 52);

      // Level 2 unlock banner
      ctx.fillStyle = "#4ade80";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(
        "LEVEL 2 UNLOCKED: ABYSSAL FAULT",
        this.width / 2,
        this.height / 2 + 82
      );

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(
        "Press Enter, Space, or Click to enter Level 2",
        this.width / 2,
        this.height / 2 + 106
      );
      ctx.restore();
    }

    _drawOverlayCard(ctx, title, subtitle, accentColor, hint) {
      ctx.save();
      ctx.fillStyle = "rgba(6, 9, 15, 0.72)";
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.fillStyle = "rgba(17, 24, 39, 0.92)";
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - 220, this.height / 2 - 90, 440, 180, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = accentColor;
      ctx.font = "800 30px system-ui, sans-serif";
      ctx.fillText(title, this.width / 2, this.height / 2 - 25);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 15px system-ui, sans-serif";
      ctx.fillText(subtitle, this.width / 2, this.height / 2 + 16);

      if (hint) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.fillText(hint, this.width / 2, this.height / 2 + 56);
      }
      ctx.restore();
    }
  }

  CR.Renderer = Renderer;
})(window);
