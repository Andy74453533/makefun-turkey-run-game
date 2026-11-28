// Gobble Dash — input: keyboard and mouse, one small state object the game
// loop reads. Space / ArrowUp / W jump, ArrowDown / S duck, Shift dashes,
// P pauses, M mutes, R restarts, Enter starts. Clicking also jumps, and
// clicking a menu button activates it.
export class Input {
  constructor(canvas) {
    this.jumpQueued = false;
    this.duckHeld = false;
    this.dashQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.startQueued = false;
    this.clickX = 0;
    this.clickY = 0;
    this.clickQueued = false;
    this._keys = new Set();

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const code = event.code;
      this._keys.add(code);
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        this.jumpQueued = true;
        this.startQueued = true;
        event.preventDefault();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.duckHeld = true;
        event.preventDefault();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashQueued = true;
      } else if (code === 'KeyP') {
        this.pauseQueued = true;
      } else if (code === 'KeyM') {
        this.muteQueued = true;
      } else if (code === 'KeyR') {
        this.restartQueued = true;
      } else if (code === 'Enter') {
        this.startQueued = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this._keys.delete(event.code);
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.duckHeld = false;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = ((event.clientX - rect.left) / rect.width) * 960;
      this.clickY = ((event.clientY - rect.top) / rect.height) * 540;
      this.clickQueued = true;
      this.jumpQueued = true;
      this.startQueued = true;
    });
    window.addEventListener('blur', () => {
      this._keys.clear();
      this.duckHeld = false;
    });
  }

  // The loop consumes queued presses once per frame so a single press is
  // never read twice.
  consumeJump() {
    const v = this.jumpQueued;
    this.jumpQueued = false;
    return v;
  }

  consumeDash() {
    const v = this.dashQueued;
    this.dashQueued = false;
    return v;
  }

  consumePause() {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  consumeMute() {
    const v = this.muteQueued;
    this.muteQueued = false;
    return v;
  }

  consumeRestart() {
    const v = this.restartQueued;
    this.restartQueued = false;
    return v;
  }

  consumeStart() {
    const v = this.startQueued;
    this.startQueued = false;
    return v;
  }

  consumeClick() {
    const v = this.clickQueued;
    this.clickQueued = false;
    return v ? { x: this.clickX, y: this.clickY } : null;
  }

  clearQueues() {
    this.jumpQueued = false;
    this.dashQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.startQueued = false;
    this.clickQueued = false;
  }
}
