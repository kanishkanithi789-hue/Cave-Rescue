(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  class InputManager {
    constructor() {
      this.keys = {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        flare: false,
      };
      this.justPressed = {
        jump: false,
        flare: false,
        useEquip: false,
        slot1: false,
        slot2: false,
        slot3: false,
        slot4: false,
        start: false,
        pause: false,
        restart: false,
        mute: false,
      };

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._boundTouch = [];
    }

    attach() {
      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      this._bindTouchControls();
    }

    detach() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      for (const { el, type, fn } of this._boundTouch) {
        el.removeEventListener(type, fn);
      }
      this._boundTouch = [];
    }

    _bindTouchControls() {
      const container = document.getElementById("touch-controls");
      if (!container) return;

      const buttons = container.querySelectorAll("button[data-key]");
      buttons.forEach((btn) => {
        const key = btn.getAttribute("data-key");
        const onStart = (e) => {
          e.preventDefault();
          if (key === "jump") {
            if (!this.keys.jump) this.justPressed.jump = true;
            this.keys.jump = true;
            this.keys.up = true;
          } else if (key === "ladder") {
            this.justPressed.slot2 = true;
          } else if (key === "firstAid") {
            this.justPressed.slot3 = true;
          } else if (key === "flashlight") {
            this.justPressed.slot4 = true;
          } else if (key === "useEquip") {
            this.justPressed.useEquip = true;
          } else if (key === "flare") {
            this.justPressed.flare = true;
            this.keys.flare = true;
          } else if (key in this.keys) {
            this.keys[key] = true;
          }
        };
        const onEnd = (e) => {
          e.preventDefault();
          if (key === "jump") {
            this.keys.jump = false;
            this.keys.up = false;
          } else if (key in this.keys) {
            this.keys[key] = false;
          }
        };

        btn.addEventListener("touchstart", onStart, { passive: false });
        btn.addEventListener("touchend", onEnd, { passive: false });
        btn.addEventListener("touchcancel", onEnd, { passive: false });
        btn.addEventListener("mousedown", onStart);
        btn.addEventListener("mouseup", onEnd);
        btn.addEventListener("mouseleave", onEnd);

        this._boundTouch.push(
          { el: btn, type: "touchstart", fn: onStart },
          { el: btn, type: "touchend", fn: onEnd },
          { el: btn, type: "touchcancel", fn: onEnd },
          { el: btn, type: "mousedown", fn: onStart },
          { el: btn, type: "mouseup", fn: onEnd },
          { el: btn, type: "mouseleave", fn: onEnd }
        );
      });
    }

    _handleKeyDown(e) {
      const code = e.code;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Space",
        ].includes(code)
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      switch (code) {
        case "ArrowLeft":
        case "KeyA":
          this.keys.left = true;
          break;
        case "ArrowRight":
        case "KeyD":
          this.keys.right = true;
          break;
        case "ArrowUp":
        case "KeyW":
          this.keys.up = true;
          this.keys.jump = true;
          this.justPressed.jump = true;
          break;
        case "Space":
          this.keys.jump = true;
          this.justPressed.jump = true;
          this.justPressed.start = true;
          break;
        case "ArrowDown":
        case "KeyS":
          this.keys.down = true;
          break;
        case "KeyF":
          this.keys.flare = true;
          this.justPressed.flare = true;
          break;
        case "KeyE":
          this.justPressed.useEquip = true;
          break;
        case "Digit1":
          this.justPressed.slot1 = true;
          break;
        case "Digit2":
          this.justPressed.slot2 = true;
          break;
        case "Digit3":
          this.justPressed.slot3 = true;
          break;
        case "Digit4":
          this.justPressed.slot4 = true;
          break;
        case "Enter":
          this.justPressed.start = true;
          break;
        case "KeyP":
        case "Escape":
          this.justPressed.pause = true;
          break;
        case "KeyR":
          this.justPressed.restart = true;
          break;
        case "KeyM":
          this.justPressed.mute = true;
          break;
      }
    }

    _handleKeyUp(e) {
      switch (e.code) {
        case "ArrowLeft":
        case "KeyA":
          this.keys.left = false;
          break;
        case "ArrowRight":
        case "KeyD":
          this.keys.right = false;
          break;
        case "ArrowUp":
        case "KeyW":
          this.keys.up = false;
          this.keys.jump = false;
          break;
        case "Space":
          this.keys.jump = false;
          break;
        case "ArrowDown":
        case "KeyS":
          this.keys.down = false;
          break;
        case "KeyF":
          this.keys.flare = false;
          break;
      }
    }

    consume(action) {
      const value = Boolean(this.justPressed[action]);
      this.justPressed[action] = false;
      return value;
    }

    clearJustPressed() {
      for (const k of Object.keys(this.justPressed)) {
        this.justPressed[k] = false;
      }
    }
  }

  CR.InputManager = InputManager;
})(window);
