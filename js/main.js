(function () {
  "use strict";

  const { GameEngine } = window.CaveRescue;

  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;

    const engine = new GameEngine(canvas);
    engine.start();

    canvas.addEventListener("click", () => {
      canvas.focus();
      engine.handleCanvasClick();
    });

    const btnMute = document.getElementById("btn-mute");
    if (btnMute) {
      btnMute.addEventListener("click", () => {
        const on = engine.toggleMute();
        btnMute.textContent = on ? "SFX: ON" : "SFX: OFF";
      });
    }

    const btnPause = document.getElementById("btn-pause");
    if (btnPause) {
      btnPause.addEventListener("click", () => {
        engine.togglePause();
      });
    }

    const btnRestart = document.getElementById("btn-restart");
    if (btnRestart) {
      btnRestart.addEventListener("click", () => {
        engine.restartLevel();
      });
    }

    // Expose handle for debugging / inspection if needed
    window.caveRescueEngine = engine;
  });
})();
