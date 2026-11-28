// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 04 — Responsive 8-Way Keyboard, Buffered Actions, Decoy & Debug Keys
// ============================================================================

import { STORYBOOK_CANVAS_DIMENSIONS } from '../config/campaign-balance.js';
import { normalizeVector2D } from '../core/seeded-random-and-math.js';

const BUFFER_WINDOW_SECONDS = 0.15;

export class KeyboardAndPointerControls {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.heldKeys = new Set();

    this.pointerCanvasX = STORYBOOK_CANVAS_DIMENSIONS.width * 0.65;
    this.pointerCanvasY = STORYBOOK_CANVAS_DIMENSIONS.height * 0.5;
    this.pointerActive = false;
    this.leftMouseDown = false;
    this.rightMouseDown = false;

    this.jumpBufferTimer = 0;
    this.dashBufferTimer = 0;
    this.dashUsedPointerAim = false;
    this.decoyBufferTimer = 0;
    this.decoyUsedPointerAim = false;

    this.hideToggleQueued = false;
    this.gobbleCallQueued = false;
    this.pauseToggleQueued = false;
    this.restartQueued = false;
    this.muteToggleQueued = false;
    this.debugPresetQueued = null;

    this.firstInteractionUnlocked = false;
    this.onFirstUserGesture = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    if (this.canvas) {
      this.canvas.addEventListener('pointermove', this.handlePointerMove);
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
      this.canvas.addEventListener('pointerup', this.handlePointerUp);
      this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    }
  }

  notifyGestureUnlock() {
    if (!this.firstInteractionUnlocked) {
      this.firstInteractionUnlocked = true;
      if (typeof this.onFirstUserGesture === 'function') {
        this.onFirstUserGesture();
      }
    }
  }

  updateCanvasPointerCoordinates(clientX, clientY) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scaleX = STORYBOOK_CANVAS_DIMENSIONS.width / rect.width;
    const scaleY = STORYBOOK_CANVAS_DIMENSIONS.height / rect.height;
    this.pointerCanvasX = (clientX - rect.left) * scaleX;
    this.pointerCanvasY = (clientY - rect.top) * scaleY;
    this.pointerActive = true;
  }

  handlePointerMove(event) {
    this.updateCanvasPointerCoordinates(event.clientX, event.clientY);
  }

  handlePointerDown(event) {
    this.notifyGestureUnlock();
    this.updateCanvasPointerCoordinates(event.clientX, event.clientY);
    if (event.button === 2) {
      // Right-Click throws tactical Gobble Decoy toward mouse cursor!
      this.rightMouseDown = true;
      this.decoyBufferTimer = BUFFER_WINDOW_SECONDS;
      this.decoyUsedPointerAim = true;
    } else if (event.button === 0) {
      // Left-Click triggers Feather Dash aimed toward mouse cursor!
      this.leftMouseDown = true;
      this.dashBufferTimer = BUFFER_WINDOW_SECONDS;
      this.dashUsedPointerAim = true;
    }
  }

  handlePointerUp(event) {
    if (event.button === 0) {
      this.leftMouseDown = false;
    } else if (event.button === 2) {
      this.rightMouseDown = false;
    }
  }

  handleContextMenu(event) {
    event.preventDefault();
  }

  handleWindowBlur() {
    this.heldKeys.clear();
    this.leftMouseDown = false;
    this.rightMouseDown = false;
  }

  handleKeyDown(event) {
    this.notifyGestureUnlock();
    const code = event.code;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'F1' ||
      code === 'F2' ||
      code === 'F3' ||
      code === 'F4' ||
      code === 'F6' ||
      code === 'F7' ||
      code === 'F8' ||
      code === 'F9' ||
      code === 'F10'
    ) {
      event.preventDefault();
    }

    const wasAlreadyHeld = this.heldKeys.has(code);
    this.heldKeys.add(code);

    if (!wasAlreadyHeld) {
      // Internal testing & scene jump hotkeys (100% live game engine states)
      if (code === 'F1') {
        this.debugPresetQueued = 'title';
        return;
      }
      if (code === 'F2' || (event.altKey && code === 'Digit1')) {
        this.debugPresetQueued = 'stage1';
        return;
      }
      if (code === 'F3' || (event.altKey && code === 'Digit2')) {
        this.debugPresetQueued = 'stage2';
        return;
      }
      if (code === 'F4' || (event.altKey && code === 'Digit3')) {
        this.debugPresetQueued = 'stage3';
        return;
      }
      if (code === 'F6' || (event.altKey && code === 'Digit4')) {
        this.debugPresetQueued = 'stage4';
        return;
      }
      if (code === 'F7') {
        this.debugPresetQueued = 'shop';
        return;
      }
      if (code === 'F8') {
        this.debugPresetQueued = 'escaped';
        return;
      }
      if (code === 'F9') {
        this.debugPresetQueued = 'caught';
        return;
      }
      if (code === 'F10' || (event.altKey && code === 'Digit5')) {
        this.debugPresetQueued = 'journal';
        return;
      }

      if (code === 'Space' || code === 'KeyK') {
        this.jumpBufferTimer = BUFFER_WINDOW_SECONDS;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') {
        this.dashBufferTimer = BUFFER_WINDOW_SECONDS;
        this.dashUsedPointerAim = false;
      } else if (code === 'KeyE' || code === 'KeyQ') {
        // Key E / Q deploys Gobble Decoy (matching Right-Click / E requirement!)
        this.decoyBufferTimer = BUFFER_WINDOW_SECONDS;
        this.decoyUsedPointerAim = this.pointerActive;
      } else if (code === 'KeyC' || code === 'KeyF' || code === 'ControlLeft' || code === 'ControlRight') {
        this.hideToggleQueued = true;
      } else if (code === 'KeyG') {
        this.gobbleCallQueued = true;
      } else if (code === 'Escape' || code === 'KeyP') {
        this.pauseToggleQueued = true;
      } else if (code === 'KeyR') {
        this.restartQueued = true;
      } else if (code === 'KeyM') {
        this.muteToggleQueued = true;
      }
    }
  }

  handleKeyUp(event) {
    this.heldKeys.delete(event.code);
  }

  clearTransientActionBuffers() {
    this.jumpBufferTimer = 0;
    this.dashBufferTimer = 0;
    this.dashUsedPointerAim = false;
    this.decoyBufferTimer = 0;
    this.decoyUsedPointerAim = false;
    this.hideToggleQueued = false;
    this.gobbleCallQueued = false;
    this.pauseToggleQueued = false;
    this.restartQueued = false;
  }

  stepInputBuffers(dtSeconds) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtSeconds);
    }
    if (this.dashBufferTimer > 0) {
      this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dtSeconds);
    }
    if (this.decoyBufferTimer > 0) {
      this.decoyBufferTimer = Math.max(0, this.decoyBufferTimer - dtSeconds);
    }
  }

  sampleEightWayMovementVector() {
    let rawX = 0;
    let rawY = 0;

    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) rawX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) rawX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) rawY -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) rawY += 1;

    return normalizeVector2D(rawX, rawY);
  }

  isCrouchKeyHeld() {
    return (
      this.heldKeys.has('KeyC') ||
      this.heldKeys.has('KeyF') ||
      this.heldKeys.has('ControlLeft') ||
      this.heldKeys.has('ControlRight')
    );
  }

  consumeBufferedFlutterJump() {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumeBufferedFeatherDash() {
    if (this.dashBufferTimer > 0) {
      const preferPointer = this.dashUsedPointerAim;
      this.dashBufferTimer = 0;
      this.dashUsedPointerAim = false;
      return { triggered: true, preferPointer };
    }
    return { triggered: false, preferPointer: false };
  }

  consumeBufferedGobbleDecoy() {
    if (this.decoyBufferTimer > 0) {
      const preferPointer = this.decoyUsedPointerAim;
      this.decoyBufferTimer = 0;
      this.decoyUsedPointerAim = false;
      return { triggered: true, preferPointer };
    }
    return { triggered: false, preferPointer: false };
  }

  consumeHideInteraction() {
    if (this.hideToggleQueued) {
      this.hideToggleQueued = false;
      return true;
    }
    return false;
  }

  consumeGobbleCall() {
    if (this.gobbleCallQueued) {
      this.gobbleCallQueued = false;
      return true;
    }
    return false;
  }

  consumePauseToggle() {
    if (this.pauseToggleQueued) {
      this.pauseToggleQueued = false;
      return true;
    }
    return false;
  }

  consumeQuickRestart() {
    if (this.restartQueued) {
      this.restartQueued = false;
      return true;
    }
    return false;
  }

  consumeMuteToggle() {
    if (this.muteToggleQueued) {
      this.muteToggleQueued = false;
      return true;
    }
    return false;
  }

  consumeDebugScenePreset() {
    if (this.debugPresetQueued) {
      const preset = this.debugPresetQueued;
      this.debugPresetQueued = null;
      return preset;
    }
    return null;
  }

  computeWorldPointerPosition(cameraFocusX, cameraFocusY = null, cameraZoom = 1) {
    if (cameraFocusY === null || cameraFocusY === undefined) {
      return {
        worldX: this.pointerCanvasX + cameraFocusX,
        worldY: this.pointerCanvasY,
        screenX: this.pointerCanvasX,
        screenY: this.pointerCanvasY,
        active: this.pointerActive,
      };
    }
    const anchorX = STORYBOOK_CANVAS_DIMENSIONS.anchorScreenX || 640;
    const anchorY = STORYBOOK_CANVAS_DIMENSIONS.anchorScreenY || 398;
    const zoom = cameraZoom > 0 ? cameraZoom : 1;
    return {
      worldX: (this.pointerCanvasX - anchorX) / zoom + cameraFocusX,
      worldY: (this.pointerCanvasY - anchorY) / zoom + cameraFocusY,
      screenX: this.pointerCanvasX,
      screenY: this.pointerCanvasY,
      active: this.pointerActive,
    };
  }
}
