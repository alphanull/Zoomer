import { clamp, shortestRotationPath } from './utils.js';

// Constants
const DOUBLE_TAP_MS = 300, // Max interval between taps for double-tap detection
      DOUBLE_TAP_ZOOM = 2, // Zoom multiplier for double-tap (fitScale * this)
      DOUBLE_TAP_THRESHOLD = 0.01, // Scale difference threshold to detect "zoomed out" state
      WHEEL_LINE_PX = 40, // Pixels per line for deltaMode=1 (line scroll)
      WHEEL_PAGE_PX = 800, // Pixels per page for deltaMode=2 (page scroll)
      WHEEL_ROTATION_SENS = 0.1, // Rotation sensitivity multiplier for wheel (degrees per pixel)
      WHEEL_ZOOM_FACTOR = 0.999, // Zoom factor base for exponential wheel zoom
      WHEEL_DELTA_THRESHOLD = 2, // Skip tiny wheel deltas at scale limits
      WHEEL_TIMEOUT_MS = 50, // Delay before ending wheel interaction state
      PAN_STEP = 50, // Pixels to pan per keyboard arrow press
      ZOOM_STEP = 0.2, // Scale change per keyboard +/- press
      ELASTIC_CLAMP_MIN = 0.9, // Physics mode: allow zooming to minScale * this
      ELASTIC_CLAMP_MAX = 1.2, // Physics mode: allow zooming to maxScale * this
      SCALE_ELASTICITY_DIV = 100; // Divisor for maxElasticity in scale resistance

/**
 * @typedef {Object} InputHandlerDeps
 * @property {HTMLElement} element         The DOM element to attach listeners to.
 * @property {Object}      state           Shared state (includes target).
 * @property {Object}      options         Zoomer options.
 * @property {Object}      frameMove       Frame movement accumulator { x, y, s, r }.
 * @property {Function}    getBaseRect     Returns the cached base bounding rect.
 * @property {Function}    getBounds       Returns translation bounds for given scale.
 * @property {Function}    startLoop       Triggers the physics animation loop.
 * @property {Function}    updateLayout    Refreshes cached layout dimensions.
 * @property {Function}    applyTransform  Applies a programmatic transform.
 * @property {Function}    reset           Resets to initial state.
 */

/**
 * Handles all user input events and gesture processing for the Zoomer component.
 * Manages pointer (touch/mouse), wheel, keyboard interactions, and multi-touch gestures.
 * @exports module:InputHandler
 * @requires module:utils
 * @author  Frank Kudermann - alphanull
 * @version 1.0.0
 * @license MIT
 */
export default class InputHandler {

    /**
     * Creates a new InputHandler.
     * @param {InputHandlerDeps} deps  Injected dependencies.
     */
    constructor(deps) {
        this.element = deps.element;
        this.state = deps.state;
        this.options = deps.options;
        this.frameMove = deps.frameMove;
        this.getBaseRect = deps.getBaseRect;
        this.getBounds = deps.getBounds;
        this.startLoop = deps.startLoop;
        this.updateLayout = deps.updateLayout;
        this.applyTransform = deps.applyTransform;
        this.reset = deps.reset;

        // Local state
        this.pointers = new Map();
        this.lastGesture = null;
        this.lastTapTime = 0;
        this.wheelTimeout = null;
        this.activePointerType = null; // Track if current interaction is touch or mouse

        // Pre-bound handlers for consistent add/remove
        this.handlers = {
            down: this.onPointerDown.bind(this),
            move: this.onPointerMove.bind(this),
            up: this.onPointerUp.bind(this),
            wheel: this.onWheel.bind(this),
            key: this.onKeyDown.bind(this),
            dragstart: e => e.preventDefault(),
            touchmove: e => e.touches.length >= 2 && e.preventDefault() // Touch handler for iOS Safari: preventDefault on multi-touch to stop scroll
        };

        this.init();
    }

    /**
     * Initializes event listeners on the element.
     * @private
     */
    init() {

        const el = this.element;

        // Styles for proper touch handling
        // touchAction is set dynamically based on panMultiTouchOnly and pointer count
        this.updateTouchAction();
        el.style.userSelect = 'none';
        el.style.webkitUserSelect = 'none';
        el.style.transformOrigin = 'center center';

        // Prevent default drag behavior
        el.draggable = false;
        el.addEventListener('dragstart', this.handlers.dragstart, { passive: false });

        // Core event listeners
        // Use passive: false for pointerdown to allow preventDefault() for multi-touch gestures
        el.addEventListener('pointerdown', this.handlers.down, { passive: false });
        el.addEventListener('wheel', this.handlers.wheel, { passive: false });

        // For panMultiTouchOnly on iOS Safari: touchmove with passive: false
        // allows us to preventDefault() during multi-touch to stop browser scrolling
        // (iOS Safari ignores dynamic touch-action changes during an active touch)
        if (this.options.panMultiTouchOnly) {
            el.addEventListener('touchmove', this.handlers.touchmove, { passive: false });
        }

        // Keyboard support
        if (this.options.keyboardEnabled) {
            if (el.getAttribute('tabindex') === null) el.setAttribute('tabindex', '0');
            el.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown + = - _ 0');
            el.addEventListener('keydown', this.handlers.key);
        }

    }

    // ─────────────────────────────────────────────────────────────────────────
    // Pointer Events
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Internal pointer down handler.
     * @private
     * @param {PointerEvent} e  The pointer event.
     */
    onPointerDown(e) {

        const now = performance.now(),
              isDoubleTap = this.options.doubleTapEnabled
                && this.pointers.size === 0
                && now - this.lastTapTime < DOUBLE_TAP_MS;

        if (isDoubleTap) {
            this.onDoubleTap(e);
            this.lastTapTime = 0;
            return;
        }
        this.lastTapTime = now;

        // Capture pointer for events outside element
        this.element.setPointerCapture(e.pointerId);

        // User interaction clears any animation target
        this.state.target = null;

        if (this.pointers.size === 0) {
            window.addEventListener('pointermove', this.handlers.move);
            window.addEventListener('pointerup', this.handlers.up);
            window.addEventListener('pointercancel', this.handlers.up);
        }

        // Stop inertia immediately
        this.state.vx = this.state.vy = this.state.vs = this.state.vr = 0;

        // Track pointer type for panMultiTouchOnly (only first pointer determines type)
        const wasEmpty = this.pointers.size === 0;
        if (wasEmpty) {
            this.activePointerType = e.pointerType;
        }

        // If this is the second touch pointer and panMultiTouchOnly is enabled,
        // set touchAction to 'none' immediately and prevent default to stop browser pinch-to-zoom
        if (this.pointers.size === 1 && this.options.panMultiTouchOnly && this.activePointerType === 'touch') {
            this.element.style.touchAction = 'none';
            e.preventDefault();
        }

        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.updateTouchAction();
        this.lastGesture = this.getGestureState();

        this.setInteracting(true);
        this.startLoop();

    }

    /**
     * Internal pointer move handler.
     * @private
     * @param {PointerEvent} e  The pointer event.
     */
    onPointerMove(e) {

        if (!this.pointers.has(e.pointerId)) return;

        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        const currentGesture = this.getGestureState();
        if (this.lastGesture && this.pointers.size >= 2) {
            this.applyGestureDelta(this.lastGesture, currentGesture, this.getBaseRect());
        } else if (this.lastGesture) {
            // Single finger pan - skip if panMultiTouchOnly is enabled AND this is a touch event
            const skipSingleTouchPan = this.options.panMultiTouchOnly && this.activePointerType === 'touch';
            if (!skipSingleTouchPan) {
                this.applyGestureDelta(this.lastGesture, currentGesture, null);
            }
        }
        this.lastGesture = currentGesture;

    }

    /**
     * Internal pointer up/cancel handler.
     * @private
     * @param {PointerEvent} e  The pointer event.
     */
    onPointerUp(e) {

        // `releasePointerCapture` may throw (e.g. NotFoundError) if capture is not set anymore.
        try {
            if (typeof this.element.hasPointerCapture !== 'function' || this.element.hasPointerCapture(e.pointerId)) {
                this.element.releasePointerCapture(e.pointerId);
            }
        } catch { }

        this.pointers.delete(e.pointerId);

        if (this.pointers.size === 0) {
            window.removeEventListener('pointermove', this.handlers.move);
            window.removeEventListener('pointerup', this.handlers.up);
            window.removeEventListener('pointercancel', this.handlers.up);
            this.setInteracting(false);
            this.lastGesture = null;
            this.activePointerType = null;
            // Update touchAction after clearing activePointerType for next interaction
            this.updateTouchAction();
        } else {
            // Recalculate gesture with remaining pointers
            this.lastGesture = this.getGestureState();
            this.updateTouchAction();
        }

    }

    /**
     * Handles double-tap/double-click to toggle zoom.
     * @private
     * @param {PointerEvent} e  The pointer event.
     */
    onDoubleTap(e) {

        const { fitScale } = this.state,
              { state } = this,
              isZoomedOut = Math.abs(state.scale - fitScale) < DOUBLE_TAP_THRESHOLD;

        if (isZoomedOut) {
            // Zoom in to 2x or maxScale
            const baseRect = this.getBaseRect(),
                  targetScale = clamp(Math.max(fitScale * DOUBLE_TAP_ZOOM, 1), 0, this.options.maxScale),
                  pivotX = (e.clientX - baseRect.centerX - state.x) / state.scale,
                  pivotY = (e.clientY - baseRect.centerY - state.y) / state.scale;

            this.applyTransform({
                x: state.x + pivotX * (state.scale - targetScale),
                y: state.y + pivotY * (state.scale - targetScale),
                scale: targetScale
            });
        } else {
            this.reset();
        }

    }

    // ─────────────────────────────────────────────────────────────────────────
    // Wheel Events
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Internal mouse wheel handler.
     * @private
     * @param {WheelEvent} e  The wheel event.
     */
    onWheel(e) {

        const { wheelModifier, wheelRotationModifier, zoomEnabled, rotationEnabled } = this.options,
              hasModifier = key => ({ alt: e.altKey, control: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey })[key],
              isRotationMode = wheelRotationModifier !== 'none' && hasModifier(wheelRotationModifier);

        // Check if we should handle this event
        if (isRotationMode) {
            if (!rotationEnabled) return;
        } else {
            if (!zoomEnabled) return;
            if (wheelModifier !== 'none' && !hasModifier(wheelModifier)) return;
        }

        e.preventDefault();
        this.startLoop();

        if (!this.state.isInteracting) this.updateLayout();

        // Ensure we have a target for smooth wheel accumulation
        if (!this.state.target) {
            this.state.target = {
                x: this.state.x,
                y: this.state.y,
                scale: this.state.scale,
                rotation: this.state.rotation
            };
        }

        const baseRect = this.getBaseRect(),
              { target } = this.state,
              pivotX = (e.clientX - baseRect.centerX - target.x) / target.scale,
              pivotY = (e.clientY - baseRect.centerY - target.y) / target.scale,
              delta = e.deltaMode === 1
                  ? e.deltaY * WHEEL_LINE_PX
                  : e.deltaMode === 2
                      ? e.deltaY * WHEEL_PAGE_PX
                      : e.deltaY;

        if (isRotationMode) {
            // Convert delta pixels to rotation angle in radians
            // WHEEL_ROTATION_SENS is in degrees per pixel, so convert to radians
            const rotationAngle = delta * WHEEL_ROTATION_SENS * (Math.PI / 180);
            this.applyRotation(rotationAngle, pivotX, pivotY, true);
        } else {
            const factor = WHEEL_ZOOM_FACTOR ** delta,
                  { minScale: baseMinS, maxScale: maxS, autoMinScale, fitContainer, physicsEnabled } = this.options,
                  minS = autoMinScale && fitContainer !== 'none' && this.state.fitScale > 0 ? this.state.fitScale : baseMinS;

            // Skip tiny movements when already at limits
            if (physicsEnabled && (target.scale > maxS || target.scale < minS) && Math.abs(delta) < WHEEL_DELTA_THRESHOLD) {
                return;
            }

            this.applyScale(factor, pivotX, pivotY, true);
        }

        this.setInteracting(true);
        if (this.wheelTimeout) clearTimeout(this.wheelTimeout);
        this.wheelTimeout = setTimeout(() => this.setInteracting(false), WHEEL_TIMEOUT_MS);

    }

    // ─────────────────────────────────────────────────────────────────────────
    // Keyboard Events
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Internal keyboard event handler.
     * @private
     * @param {KeyboardEvent} e  The keyboard event.
     */
    onKeyDown(e) {

        let handled = true;

        switch (e.key) {
            case 'ArrowLeft': this.applyTransform({ x: this.state.x - PAN_STEP }); break;
            case 'ArrowRight': this.applyTransform({ x: this.state.x + PAN_STEP }); break;
            case 'ArrowUp': this.applyTransform({ y: this.state.y - PAN_STEP }); break;
            case 'ArrowDown': this.applyTransform({ y: this.state.y + PAN_STEP }); break;
            case '+':
            case '=': this.applyTransform({ scale: this.state.scale * (1 + ZOOM_STEP) }); break;
            case '-':
            case '_': this.applyTransform({ scale: this.state.scale * (1 - ZOOM_STEP) }); break;
            case '0': this.reset(); break;
            default: handled = false;
        }

        if (handled) e.preventDefault();

    }

    // ─────────────────────────────────────────────────────────────────────────
    // Gesture Processing
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Calculates the center point, distance, and angle of active pointers.
     * @private
     * @returns {Object|null} Gesture state { center, distance, angle }.
     */
    getGestureState() {

        const points = Array.from(this.pointers.values());
        if (points.length === 0) return null;

        // Average center of all active pointers
        const center = points.reduce(
            (acc, p) => ({
                x: acc.x + p.x / points.length,
                y: acc.y + p.y / points.length
            }), { x: 0, y: 0 }
        );

        let distance = 0,
            angle = 0;

        // Multi-touch: calculate distance and angle between first two fingers
        if (points.length >= 2) {
            const dx = points[1].x - points[0].x,
                  dy = points[1].y - points[0].y;
            distance = Math.sqrt(dx * dx + dy * dy);
            angle = Math.atan2(dy, dx);
        }

        return { center, distance, angle };

    }

    /**
     * Translates gesture movements into state changes.
     * @private
     * @param {Object}  prev      Previous gesture state.
     * @param {Object}  curr      Current gesture state.
     * @param {DOMRect} baseRect  Base bounding rect of the element.
     */
    applyGestureDelta(prev, curr, baseRect) {

        // 1. Pan (Translation of the center)
        let dx = curr.center.x - prev.center.x,
            dy = curr.center.y - prev.center.y;

        const { panEnabled, zoomEnabled, rotationEnabled } = this.options;

        if (panEnabled === 'off') {
            dx = 0;
            dy = 0;
        } else if (panEnabled === 'xAxis') {
            dy = 0;
        } else if (panEnabled === 'yAxis') {
            dx = 0;
        }

        // Apply boundary resistance to panning
        const b = this.getBounds(this.state.scale, this.state.rotation);
        if (b && (dx !== 0 || dy !== 0)) {
            dx = this.applyClamp(this.state.x, dx, b.minX, b.maxX);
            dy = this.applyClamp(this.state.y, dy, b.minY, b.maxY);
        }

        this.state.x += dx;
        this.state.y += dy;

        // Track movement for this frame (cumulative)
        this.frameMove.x += dx;
        this.frameMove.y += dy;

        // Need at least 2 pointers and valid previous distance for zoom/rotate
        if (!baseRect || prev.distance <= 0) return;

        // Calculate pivot in local coordinates (relative to element center)
        const pivotX = (curr.center.x - baseRect.centerX - this.state.x) / this.state.scale,
              pivotY = (curr.center.y - baseRect.centerY - this.state.y) / this.state.scale;

        // Zoom around pivot
        if (zoomEnabled) this.applyScale(curr.distance / prev.distance, pivotX, pivotY, false);

        // Rotate around pivot
        if (rotationEnabled) this.applyRotation(curr.angle - prev.angle, pivotX, pivotY, false);

    }

    /**
     * Applies resistance to a delta if it moves a value further out of bounds.
     * @private
     * @param   {number} value  Current value.
     * @param   {number} delta  Proposed change.
     * @param   {number} min    Lower limit.
     * @param   {number} max    Upper limit.
     * @returns {number}        The resisted delta.
     */
    applyClamp(value, delta, min, max) {

        const { maxElasticity, physicsEnabled, resistance } = this.options;

        if (!maxElasticity || !physicsEnabled) {
            const next = value + delta;
            return clamp(next, min, max) - value;
        }

        if (value > max && delta > 0) {
            // Already over max, trying to move further
            const res = Math.max(0, 1 - (value - max) / maxElasticity);
            return delta * res * (1 - resistance);
        }

        if (value < min && delta < 0) {
            // Already under min, trying to move further
            const res = Math.max(0, 1 - (min - value) / maxElasticity);
            return delta * res * (1 - resistance);
        }

        return delta;

    }

    /**
     * Scales the element around a specified pivot point with boundary resistance.
     * @private
     * @param {number}  factor          Desired scale factor (relative to current).
     * @param {number}  [pivotX=0]      Pivot X coordinate (local, unscaled).
     * @param {number}  [pivotY=0]      Pivot Y coordinate (local, unscaled).
     * @param {boolean} [smooth=false]  Whether to use smooth animation (for wheel zoom).
     */
    applyScale(factor, pivotX = 0, pivotY = 0, smooth = false) {

        if (factor === 1) return;

        const { minScale: baseMinS, maxScale: maxS, autoMinScale, fitContainer, maxElasticity, resistance, physicsEnabled } = this.options,
              minS = autoMinScale && fitContainer !== 'none' && this.state.fitScale > 0 ? this.state.fitScale : baseMinS,
              base = this.state.target || this.state,
              scaleElasticity = physicsEnabled ? (factor > 1 ? maxS : minS) * (maxElasticity / SCALE_ELASTICITY_DIV) : 0;

        let delta = factor - 1;

        // Resistance when beyond limits
        if (base.scale > maxS && factor > 1) {
            const res = scaleElasticity ? Math.max(0, 1 - (base.scale - maxS) / scaleElasticity) : 0;
            delta *= res * (1 - resistance);
        } else if (base.scale < minS && factor < 1) {
            const res = scaleElasticity ? Math.max(0, 1 - (minS - base.scale) / scaleElasticity) : 0;
            delta *= res * (1 - resistance);
        }

        const scaleFactor = 1 + delta,
              // Hard limits for elastic stretching
              clampMin = physicsEnabled ? minS * ELASTIC_CLAMP_MIN : minS,
              clampMax = physicsEnabled ? maxS * ELASTIC_CLAMP_MAX : maxS,
              nextScale = clamp(base.scale * scaleFactor, clampMin, clampMax),
              actualFactor = nextScale / base.scale,
              // Translation adjustment to zoom around pivot
              translateDeltaX = pivotX * (base.scale - nextScale),
              translateDeltaY = pivotY * (base.scale - nextScale);

        // Store pivot for spring physics
        this.state.pivotX = pivotX;
        this.state.pivotY = pivotY;

        if (smooth || this.state.target) {
            // Smooth accumulation for wheel/target
            this.state.target = {
                x: base.x + translateDeltaX,
                y: base.y + translateDeltaY,
                scale: nextScale,
                rotation: base.rotation
            };
        } else {
            // Direct update for touch
            this.state.x += translateDeltaX;
            this.state.y += translateDeltaY;
            this.state.scale = nextScale;
            this.frameMove.s += actualFactor - 1;
        }

    }

    /**
     * Rotates the element around a specified pivot point.
     * @private
     * @param {number}  angle           Rotation angle in radians.
     * @param {number}  [pivotX=0]      Pivot X coordinate (local, unscaled).
     * @param {number}  [pivotY=0]      Pivot Y coordinate (local, unscaled).
     * @param {boolean} [smooth=false]  Whether to use smooth animation (for wheel).
     */
    applyRotation(angle, pivotX = 0, pivotY = 0, smooth = false) {

        if (angle === 0) return;

        const base = this.state.target || this.state,
              cos = Math.cos(angle),
              sin = Math.sin(angle),
              translateDeltaX = base.scale * (pivotX * (1 - cos) + pivotY * sin),
              translateDeltaY = base.scale * (pivotY * (1 - cos) - pivotX * sin),
              rotationDeltaDeg = angle * (180 / Math.PI);

        if (smooth || this.state.target) {
            // Smooth accumulation for wheel/target
            // Use shortestRotationPath to handle rotation normalization correctly
            const currentRotation = this.state.rotation,
                  targetRotation = base.rotation + rotationDeltaDeg,
                  newTargetRotation = shortestRotationPath(currentRotation, targetRotation);

            this.state.target = {
                x: base.x + translateDeltaX,
                y: base.y + translateDeltaY,
                scale: base.scale,
                rotation: newTargetRotation
            };
        } else {
            // Direct update for touch
            this.state.x += translateDeltaX;
            this.state.y += translateDeltaY;
            this.state.rotation += rotationDeltaDeg;
            this.frameMove.r += rotationDeltaDeg;
        }

    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Updates touchAction CSS property based on panMultiTouchOnly and pointer count.
     * @private
     */
    updateTouchAction() {
        // If panMultiTouchOnly is enabled, allow browser scrolling/panning with single touch
        // but prevent it with 2+ fingers so we can handle gestures
        if (this.options.panMultiTouchOnly) {
            // If no pointers active, allow browser handling the gesture
            if (this.pointers.size === 0) {
                this.element.style.touchAction = '';
            } else if (this.activePointerType === 'touch' && this.pointers.size === 1) {
                // If touch event and only one pointer, allow browser handling the gesture
                this.element.style.touchAction = '';
            } else {
                // Otherwise (mouse or 2+ touch pointers), we handle it
                this.element.style.touchAction = 'none';
            }
        } else {
            // Default: prevent browser default touch actions - we handle it
            this.element.style.touchAction = 'none';
        }
    }

    /**
     * Updates the interaction state and triggers callbacks.
     * @private
     * @param {boolean} value  Whether interaction is active.
     */
    setInteracting(value) {

        if (this.state.isInteracting === value) return;

        this.state.isInteracting = value;
        this.element.style.willChange = value ? 'transform' : '';

        const callback = value ? this.options.onInteractionStart : this.options.onInteractionEnd;
        if (typeof callback === 'function') callback();

    }

    /**
     * Cleans up all event listeners.
     */
    destroy() {

        this.element.removeEventListener('pointerdown', this.handlers.down);
        this.element.removeEventListener('wheel', this.handlers.wheel);
        this.element.removeEventListener('keydown', this.handlers.key);
        this.element.removeEventListener('dragstart', this.handlers.dragstart);
        this.element.removeEventListener('touchmove', this.handlers.touchmove);

        window.removeEventListener('pointermove', this.handlers.move);
        window.removeEventListener('pointerup', this.handlers.up);
        window.removeEventListener('pointercancel', this.handlers.up);

        if (this.wheelTimeout) clearTimeout(this.wheelTimeout);

    }

}
