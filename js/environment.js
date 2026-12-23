(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});
  const { CONFIG } = CR;

  const DEFAULT_THEME = {
    bgTop: "#0e131c",
    bgBottom: "#06080d",
    farWall: "#111824",
    midWall: "#182130",
    pathway: "#090d14",
    crystalColor: "45, 212, 191", // RGB triplet for rgba()
    rockFill: "#2a3140",
    rockFacet: "#364054",
    rockEdge: "#4e5c78",
    rockShadow: "#151a24",
    boundaryTrim: "#64748b",
  };

  /**
   * Reusable 2D Canvas environment renderer supporting multiple cave levels.
   * All cave structures are built from simple geometric primitives with
   * deterministic seeded detail so there is zero frame-to-frame flicker.
   */
  class EnvironmentRenderer {
    constructor(width = CONFIG.CANVAS_WIDTH, height = CONFIG.CANVAS_HEIGHT) {
      this.width = width;
      this.height = height;

      // Precomputed deterministic cave background shapes
      this.stalactites = [
        { x: 60, w: 34, h: 68 },
        { x: 145, w: 22, h: 48 },
        { x: 265, w: 42, h: 86 },
        { x: 380, w: 26, h: 54 },
        { x: 495, w: 46, h: 78 },
        { x: 620, w: 30, h: 60 },
        { x: 715, w: 40, h: 74 },
      ];

      this.stalagmites = [
        { x: 110, w: 36, h: 44 },
        { x: 295, w: 44, h: 52 },
        { x: 450, w: 30, h: 38 },
        { x: 640, w: 48, h: 56 },
      ];

      this.archways = [
        { x: 150, y: 240, w: 120, h: 110 },
        { x: 420, y: 220, w: 150, h: 130 },
        { x: 640, y: 290, w: 100, h: 95 },
      ];

      this.crystals = [
        { x: 140, y: 292, s: 1.0 },
        { x: 492, y: 142, s: 0.9 },
        { x: 696, y: 342, s: 1.1 },
        { x: 330, y: 462, s: 0.85 },
        { x: 72, y: 242, s: 0.75 },
        { x: 560, y: 410, s: 0.9 },
      ];
    }

    _theme(level) {
      return Object.assign({}, DEFAULT_THEME, level && level.theme);
    }

    /**
     * Draw the full static cave background (sky/depth gradient, far walls,
     * underground pathways/arches, stalactites, stalagmites, and glowing crystals).
     */
    drawBackground(ctx, level, time) {
      const theme = this._theme(level);

      // Base subterranean gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      this.drawRockyWalls(ctx, theme);
      this.drawUndergroundPathways(ctx, theme);
      this.drawStalactitesAndStalagmites(ctx, theme);
      this.drawCrystals(ctx, theme, time);
    }

    /**
     * Draw distant layered rocky wall silhouettes for depth.
     */
    drawRockyWalls(ctx, theme) {
      ctx.save();

      // Far stratified rock ridge
      ctx.fillStyle = theme.farWall;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 195);
      ctx.lineTo(130, 160);
      ctx.lineTo(270, 210);
      ctx.lineTo(410, 170);
      ctx.lineTo(560, 215);
      ctx.lineTo(690, 155);
      ctx.lineTo(this.width, 190);
      ctx.lineTo(this.width, 0);
      ctx.closePath();
      ctx.fill();

      // Lower mid-ground rock mass
      ctx.fillStyle = theme.midWall;
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      ctx.lineTo(0, 345);
      ctx.lineTo(110, 325);
      ctx.lineTo(250, 365);
      ctx.lineTo(395, 330);
      ctx.lineTo(540, 368);
      ctx.lineTo(680, 332);
      ctx.lineTo(this.width, 355);
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    /**
     * Draw dark recessed underground tunnel arches to suggest deeper cave pathways.
     */
    drawUndergroundPathways(ctx, theme) {
      ctx.save();
      for (const arch of this.archways) {
        const cx = arch.x + arch.w / 2;
        const bottom = arch.y + arch.h;

        ctx.fillStyle = theme.pathway;
        ctx.beginPath();
        ctx.moveTo(arch.x, bottom);
        ctx.lineTo(arch.x, arch.y + arch.h * 0.45);
        ctx.quadraticCurveTo(cx, arch.y - 12, arch.x + arch.w, arch.y + arch.h * 0.45);
        ctx.lineTo(arch.x + arch.w, bottom);
        ctx.closePath();
        ctx.fill();

        // Subtle rim highlight around tunnel opening
        ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    /**
     * Draw hanging stalactites and rising stalagmites using faceted triangles.
     */
    drawStalactitesAndStalagmites(ctx, theme) {
      ctx.save();
      for (const s of this.stalactites) {
        ctx.fillStyle = theme.farWall;
        ctx.beginPath();
        ctx.moveTo(s.x, 0);
        ctx.lineTo(s.x + s.w, 0);
        ctx.lineTo(s.x + s.w * 0.5, s.h);
        ctx.closePath();
        ctx.fill();

        // Facet highlight
        ctx.fillStyle = theme.midWall;
        ctx.beginPath();
        ctx.moveTo(s.x + s.w * 0.5, 0);
        ctx.lineTo(s.x + s.w, 0);
        ctx.lineTo(s.x + s.w * 0.5, s.h);
        ctx.closePath();
        ctx.fill();
      }

      for (const m of this.stalagmites) {
        ctx.fillStyle = theme.midWall;
        ctx.beginPath();
        ctx.moveTo(m.x, this.height - 24);
        ctx.lineTo(m.x + m.w, this.height - 24);
        ctx.lineTo(m.x + m.w * 0.5, this.height - 24 - m.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Draw softly pulsing mineral crystals embedded in the cavern walls.
     */
    drawCrystals(ctx, theme, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      ctx.save();
      for (const c of this.crystals) {
        const s = c.s;
        ctx.fillStyle = `rgba(${theme.crystalColor}, ${0.22 + pulse * 0.14})`;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 8 * s);
        ctx.lineTo(c.x + 5 * s, c.y);
        ctx.lineTo(c.x, c.y + 8 * s);
        ctx.lineTo(c.x - 5 * s, c.y);
        ctx.closePath();
        ctx.fill();

        // Outer soft glow
        ctx.fillStyle = `rgba(${theme.crystalColor}, ${0.08 + pulse * 0.06})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 9 * s + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Draw all solid cave structures: outer boundaries, cave floor, and platforms.
     */
    drawPlatforms(ctx, platforms, level) {
      const theme = this._theme(level);
      ctx.save();
      for (const p of platforms) {
        const isBoundary =
          p.x === 0 && p.y === 0 && p.w === this.width || // ceiling
          p.x === 0 && p.y >= this.height - 28 && p.w === this.width || // floor
          p.x === 0 && p.h === this.height || // left wall
          p.x >= this.width - 24 && p.h === this.height; // right wall

        if (isBoundary) {
          this._drawBoundaryBlock(ctx, p, theme);
        } else {
          this._drawPlatformLedge(ctx, p, theme);
        }
      }
      ctx.restore();
    }

    _drawBoundaryBlock(ctx, p, theme) {
      ctx.fillStyle = theme.rockShadow;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Subtle inner stone strata bands
      ctx.fillStyle = theme.rockFill;
      if (p.w > p.h) {
        // Floor or ceiling
        const isFloor = p.y > this.height / 2;
        ctx.fillRect(p.x, isFloor ? p.y : p.y + p.h - 10, p.w, 10);
        ctx.fillStyle = theme.rockEdge;
        ctx.fillRect(p.x, isFloor ? p.y : p.y + p.h - 3, p.w, 3);
      } else {
        // Left or right wall
        const isLeft = p.x < this.width / 2;
        ctx.fillRect(isLeft ? p.x + p.w - 8 : p.x, p.y, 8, p.h);
        ctx.fillStyle = theme.boundaryTrim;
        ctx.fillRect(isLeft ? p.x + p.w - 2 : p.x, p.y, 2, p.h);
      }
    }

    _drawPlatformLedge(ctx, p, theme) {
      // Base rock body
      ctx.fillStyle = theme.rockFill;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Geometric rock facets along the body
      ctx.fillStyle = theme.rockFacet;
      const step = 42;
      for (let x = p.x + 6; x < p.x + p.w - 18; x += step) {
        const fw = Math.min(24, p.x + p.w - x - 4);
        ctx.beginPath();
        ctx.moveTo(x, p.y + 4);
        ctx.lineTo(x + fw, p.y + 4);
        ctx.lineTo(x + fw * 0.72, p.y + p.h - 4);
        ctx.lineTo(x + 4, p.y + p.h - 4);
        ctx.closePath();
        ctx.fill();
      }

      // Top walkable ledge highlight
      ctx.fillStyle = theme.rockEdge;
      ctx.fillRect(p.x, p.y, p.w, 4);

      // Bottom under-ledge shadow
      ctx.fillStyle = theme.rockShadow;
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
    }

    /**
     * Draw climbable rescue ropes and twin-rail ladders with rungs.
     */
    drawRopes(ctx, ropes) {
      ctx.save();
      for (const r of ropes) {
        if (r.kind === "ladder") {
          // Twin-rail rescue ladder
          ctx.strokeStyle = "#e6c387";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(r.x - 6, r.y);
          ctx.lineTo(r.x - 6, r.y + r.h);
          ctx.moveTo(r.x + 6, r.y);
          ctx.lineTo(r.x + 6, r.y + r.h);
          ctx.stroke();

          ctx.lineWidth = 2;
          for (let y = r.y + 10; y < r.y + r.h - 4; y += 16) {
            ctx.beginPath();
            ctx.moveTo(r.x - 6, y);
            ctx.lineTo(r.x + 6, y);
            ctx.stroke();
          }
        } else {
          // Standard rescue rope
          ctx.strokeStyle = CONFIG.COLORS.rope;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x, r.y + r.h);
          ctx.stroke();

          // Anchor piton at top
          ctx.fillStyle = "#cbd5e1";
          ctx.fillRect(r.x - 5, r.y - 2, 10, 5);

          // Rope knots / rungs
          ctx.fillStyle = "#e6c387";
          for (let y = r.y + 14; y < r.y + r.h; y += 22) {
            ctx.fillRect(r.x - 4, y, 8, 3);
          }
        }
      }
      ctx.restore();
    }

    /**
     * Draw the surface extraction beacon zone.
     */
    drawExtractionZone(ctx, ex, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.5);
      ctx.save();
      ctx.fillStyle = `rgba(45, 212, 191, ${0.1 + pulse * 0.12})`;
      ctx.strokeStyle = `rgba(45, 212, 191, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
      ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);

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

    /**
     * Draw interactive cave doors with smooth upward sliding open animation.
     */
    drawDoors(ctx, doors, time) {
      if (!doors || doors.length === 0) return;
      ctx.save();
      for (const d of doors) {
        const prog = d.openProgress || 0;
        if (prog >= 1) {
          ctx.strokeStyle = "rgba(74, 222, 128, 0.25)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(d.x, d.y, d.w, d.h);
          ctx.setLineDash([]);
          continue;
        }
        const curH = Math.max(0, d.h * (1 - prog));
        ctx.fillStyle = "#475569";
        ctx.fillRect(d.x, d.y, d.w, curH);
        ctx.strokeStyle = d.open ? "#4ade80" : "#f59e0b";
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, curH);
        if (curH > 12) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 4);
          ctx.fillStyle = d.open
            ? `rgba(74, 222, 128, ${0.5 + pulse * 0.4})`
            : `rgba(245, 158, 11, ${0.45 + pulse * 0.4})`;
          ctx.beginPath();
          ctx.arc(d.x + d.w / 2, d.y + curH / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    /**
     * Draw mechanical moving platforms and their guide rails.
     */
    drawMovingPlatforms(ctx, platforms, time) {
      if (!platforms || platforms.length === 0) return;
      ctx.save();
      for (const mp of platforms) {
        // Guide rail
        ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(mp.startX + mp.w / 2, mp.startY + mp.h / 2);
        ctx.lineTo(mp.endX + mp.w / 2, mp.endY + mp.h / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Platform body
        ctx.fillStyle = "#334155";
        ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
        ctx.fillStyle = mp.active ? "#38bdf8" : "#64748b";
        ctx.fillRect(mp.x, mp.y, mp.w, 4);
        ctx.strokeStyle = mp.active ? "#0ea5e9" : "#475569";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mp.x, mp.y, mp.w, mp.h);

        // Status indicator light
        const pulse = mp.active ? 0.6 + 0.4 * Math.sin(time * 5) : 0.3;
        ctx.fillStyle = mp.active
          ? `rgba(56, 189, 248, ${pulse})`
          : "rgba(245, 158, 11, 0.5)";
        ctx.beginPath();
        ctx.arc(mp.x + mp.w / 2, mp.y + mp.h / 2 + 1, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Draw interactive lever switches and pressure plates.
     */
    drawSwitches(ctx, switches, time) {
      if (!switches || switches.length === 0) return;
      ctx.save();
      for (const sw of switches) {
        const color = sw.active ? "#2dd4bf" : "#f59e0b";
        if (sw.kind === "plate") {
          const offset = sw.active ? 4 : 0;
          ctx.fillStyle = color;
          ctx.fillRect(sw.x, sw.y + offset, sw.w, sw.h - offset);
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth = 1;
          ctx.strokeRect(sw.x, sw.y + offset, sw.w, sw.h - offset);
        } else {
          // Lever switch
          ctx.fillStyle = "#334155";
          ctx.fillRect(sw.x, sw.y + sw.h - 6, sw.w, 6);
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          const baseX = sw.x + sw.w / 2;
          const baseY = sw.y + sw.h - 6;
          const tipX = baseX + (sw.active ? 9 : -9);
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(tipX, sw.y + 4);
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(tipX, sw.y + 4, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (sw.sequenceOrder) {
          const glow = 0.7 + 0.3 * Math.sin(time * 4);
          ctx.fillStyle = sw.active ? "#4ade80" : `rgba(253, 224, 71, ${glow})`;
          ctx.font = "bold 9px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`#${sw.sequenceOrder}`, sw.x + sw.w / 2, sw.y - 5);
        }
      }
      ctx.restore();
    }

    /**
     * Draw animated underground water pools for flooded Level 2 chambers.
     */
    drawWater(ctx, pools, time) {
      if (!pools || pools.length === 0) return;
      ctx.save();
      for (const w of pools) {
        const grad = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
        grad.addColorStop(0, "rgba(14, 165, 233, 0.55)");
        grad.addColorStop(1, "rgba(7, 89, 133, 0.85)");
        ctx.fillStyle = grad;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Animated surface ripple line
        ctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = w.x; x <= w.x + w.w; x += 12) {
          const wy = w.y + Math.sin(time * 4 + x * 0.06) * 2;
          if (x === w.x) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();

        // Subtle danger warning indicator along water surface
        const warnPulse = 0.45 + 0.4 * Math.sin(time * 5);
        ctx.fillStyle = `rgba(251, 191, 36, ${warnPulse})`;
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        for (let x = w.x + 90; x < w.x + w.w - 40; x += 180) {
          ctx.fillText("⚠ HAZARD", x, w.y + 14);
        }
      }
      ctx.restore();
    }

    /**
     * Draw cave obstacles and hazards (floor spikes and falling boulders).
     */
    drawHazards(ctx, hazards, time) {
      const { COLORS } = CONFIG;
      ctx.save();
      for (const h of hazards) {
        if (h.type === "spikes") {
          const count = Math.max(2, Math.floor(h.w / 12));
          const step = h.w / count;
          for (let i = 0; i < count; i++) {
            const sx = h.x + i * step;
            ctx.fillStyle = COLORS.hazardSpike;
            ctx.beginPath();
            ctx.moveTo(sx, h.y + h.h);
            ctx.lineTo(sx + step / 2, h.y);
            ctx.lineTo(sx + step, h.y + h.h);
            ctx.closePath();
            ctx.fill();

            // Specular edge
            ctx.fillStyle = "rgba(255, 220, 220, 0.35)";
            ctx.beginPath();
            ctx.moveTo(sx + step / 2, h.y);
            ctx.lineTo(sx + step * 0.72, h.y + h.h);
            ctx.lineTo(sx + step / 2, h.y + h.h);
            ctx.closePath();
            ctx.fill();
          }
        } else if (h.type === "falling_rock") {
          const shakeX = h.state === "shaking" ? Math.sin(time * 55) * 2.5 : 0;
          const rx = h.x + shakeX;

          // Telegraph warning line & marker before the rock falls
          if (h.state === "shaking") {
            ctx.save();
            ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(h.x + h.w / 2, h.y + h.h);
            ctx.lineTo(h.x + h.w / 2, this.height - 24);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = "#fca5a5";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("!", h.x + h.w / 2, h.y + h.h + 14);
            ctx.restore();
          }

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
  }

  CR.EnvironmentRenderer = EnvironmentRenderer;
})(window);
