import { clamp, normalizeAngle, shortestRotationPath } from './utils.js';

// Constants
const MAX_DT_MS = 100, // Cap delta time to prevent jumps after tab switch
      FPS_REFERENCE = 1000 / 60, // 60fps reference for time scaling
      EMA_ALPHA = 0.4, // Exponential moving average smoothing factor
      DEADZONE_TRANSLATION = 0.2, // Minimum instant velocity for pan/rotate
      DEADZONE_SCALE = 0.0001, // Minimum instant velocity for scale
      ARRIVAL_THRESHOLD = 0.0001, // Target proximity threshold for arrival detection
      SNAP_THRESHOLD = 0.01, // Velocity threshold to snap to zero
      SNAP_THRESHOLD_SCALE = 0.00001, // Scale velocity threshold to snap to zero
      FALLBACK_STIFFNESS = 0.4; // Spring stiffness when physics disabled

/**
 * @typedef {Object} PhysicsEngineDeps
 * @property {Object}      state        Shared transform state (includes target).
 * @property {Object}      options      Zoomer options (friction, springStiffness, etc.).
 * @property {Object}      frameMove    Frame movement accumulator { x, y, s, r }.
 * @property {Function}    getBounds    Returns translation bounds for given scale.
 * @property {Function}    render       Triggers a render of the current state.
 * @property {Function}    getOnUpdate  Returns the current onUpdate callback.
 * @property {HTMLElement} element      The DOM element (for will-change optimization).
 */

/**
 * Physics simulation engine for smooth animations and inertia.
 * Manages the requestAnimationFrame loop, applies friction and spring-back forces,
 * and handles smooth transitions to programmatic targets.
 * @exports module:PhysicsEngine
 * @requires module:utils
 * @author  Frank Kudermann - alphanull
 * @version 1.0.0
 * @license MIT
 */
export default class PhysicsEngine {

    /**
     * Creates a new PhysicsEngine.
     * @param {PhysicsEngineDeps} deps  Injected dependencies.
     */
    constructor(deps) {
        this.state = deps.state;
        this.options = deps.options;
        this.frameMove = deps.frameMove;
        this.getBounds = deps.getBounds;
        this.render = deps.render;
        this.getOnUpdate = deps.getOnUpdate;
        this.element = deps.element;

        // Local state
        this.rafId = null;
        this.lastTimestamp = 0;
    }

    /**
     * Starts the animation loop if not already running.
     */
    startLoop() {

        if (this.rafId !== null) return;

        const loop = timestamp => {

            const dt = Math.min(MAX_DT_MS, timestamp - this.lastTimestamp),
                  timeScale = dt / FPS_REFERENCE,
                  { minScale: baseMinS, maxScale: maxS, autoMinScale, fitContainer } = this.options,
                  minS = autoMinScale && fitContainer !== 'none' && this.state.fitScale > 0 ? this.state.fitScale : baseMinS;

            this.lastTimestamp = timestamp;

            // Movement Logic: Priority-based (Target > Interaction > Physics)
            if (this.state.target) {
                this.animateToTarget(timeScale);
            } else if (this.options.physicsEnabled) {
                // Physics takes over when no target and not interacting
                if (this.state.isInteracting) {
                    this.captureMomentum(timeScale);
                } else {
                    this.applyPhysics(timeScale, minS, maxS);
                }
            }

            // Clear frame-specific data
            this.frameMove.x = this.frameMove.y = this.frameMove.s = this.frameMove.r = 0;

            // Normalize rotation to prevent float precision issues
            this.state.rotation = normalizeAngle(this.state.rotation);

            const onUpdate = this.getOnUpdate();
            if (typeof onUpdate === 'function') onUpdate(this.state);
            this.render();

            // Check if loop should continue
            const needsMoreFrames = this.checkMotion(minS, maxS);
            if (needsMoreFrames || this.state.isInteracting && !this.state.target) {
                this.rafId = requestAnimationFrame(loop);
            } else {
                this.rafId = null;
                // Remove will-change when animation stops
                if (this.element) this.element.style.willChange = '';
            }
        };

        this.lastTimestamp = performance.now();
        loop(this.lastTimestamp);

    }

    /**
     * Stops the animation loop.
     */
    stop() {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    /**
     * Applies inertia, friction, and restorative spring forces.
     * @private
     * @param {number} timeScale  Scaling factor based on elapsed time.
     * @param {number} minS       Minimum allowed scale.
     * @param {number} maxS       Maximum allowed scale.
     */
    applyPhysics(timeScale, minS, maxS) {

        const { friction, springStiffness } = this.options,
              frictionFactor = (1 - friction) ** timeScale,
              interpolationFactor = Math.min(1, springStiffness * timeScale);

        // Inertia
        this.state.vx *= frictionFactor;
        this.state.vy *= frictionFactor;
        this.state.vs *= frictionFactor;
        this.state.vr *= frictionFactor;

        this.state.x += this.state.vx * timeScale;
        this.state.y += this.state.vy * timeScale;
        this.state.scale *= 1 + this.state.vs * timeScale;
        this.state.rotation += this.state.vr * timeScale;

        // Spring (Scale) - adjust translation to keep zoom center stable
        const idealScale = clamp(this.state.scale, minS, maxS),
              scaleDelta = (idealScale - this.state.scale) * interpolationFactor;

        if (scaleDelta !== 0) {
            const newScale = this.state.scale + scaleDelta;
            this.state.x += this.state.pivotX * (this.state.scale - newScale);
            this.state.y += this.state.pivotY * (this.state.scale - newScale);
            this.state.scale = newScale;
        }

        // Spring (Translation)
        const b = this.getBounds(this.state.scale, this.state.rotation);
        if (b) {
            this.state.x += (clamp(this.state.x, b.minX, b.maxX) - this.state.x) * interpolationFactor;
            this.state.y += (clamp(this.state.y, b.minY, b.maxY) - this.state.y) * interpolationFactor;
        }

    }

    /**
     * Converts raw movement from events into smoothed velocity.
     * @private
     * @param {number} timeScale  Scaling factor based on elapsed time.
     */
    captureMomentum(timeScale) {

        // The first frame of a loop runs at once, with no time elapsed: it carries no velocity, and
        // dividing by zero would put NaN into the state (0 / 0), which a tap ending before the next
        // frame carries over into the position, scale and rotation
        if (timeScale <= 0) return;

        const instantVx = this.frameMove.x / timeScale,
              instantVy = this.frameMove.y / timeScale,
              instantVs = this.frameMove.s / timeScale,
              instantVr = this.frameMove.r / timeScale;

        const integrate = (current, instant, deadzone) => Math.abs(instant) < deadzone ? 0 : current * (1 - EMA_ALPHA) + instant * EMA_ALPHA;

        this.state.vx = integrate(this.state.vx, instantVx, DEADZONE_TRANSLATION);
        this.state.vy = integrate(this.state.vy, instantVy, DEADZONE_TRANSLATION);
        this.state.vs = integrate(this.state.vs, instantVs, DEADZONE_SCALE);
        this.state.vr = integrate(this.state.vr, instantVr, DEADZONE_TRANSLATION);

    }

    /**
     * Animates the state towards a programmatic target.
     * @private
     * @param {number} timeScale  Scaling factor based on elapsed time.
     */
    animateToTarget(timeScale) {

        const { target } = this.state,
              // For rotation, check arrival using normalized angles to handle wraparound correctly
              currentRotNorm = normalizeAngle(this.state.rotation),
              targetRotNorm = normalizeAngle(target.rotation),
              rotationDelta = Math.abs(shortestRotationPath(currentRotNorm, targetRotNorm) - currentRotNorm),
              hasArrived = Math.abs(target.x - this.state.x) < ARRIVAL_THRESHOLD
                && Math.abs(target.y - this.state.y) < ARRIVAL_THRESHOLD
                && Math.abs(target.scale - this.state.scale) < ARRIVAL_THRESHOLD
                && rotationDelta < ARRIVAL_THRESHOLD;

        if (hasArrived) {
            Object.assign(this.state, {
                x: target.x,
                y: target.y,
                scale: target.scale,
                rotation: targetRotNorm // Use normalized target rotation
            });
            this.state.target = null;
        } else {
            const stiffness = this.options.physicsEnabled ? this.options.springStiffness : FALLBACK_STIFFNESS,
                  factor = Math.min(1, stiffness * timeScale);
            this.state.x += (target.x - this.state.x) * factor;
            this.state.y += (target.y - this.state.y) * factor;
            this.state.scale += (target.scale - this.state.scale) * factor;
            // Use shortest rotation path for interpolation to handle wraparound correctly
            const targetRot = shortestRotationPath(this.state.rotation, target.rotation);
            this.state.rotation += (targetRot - this.state.rotation) * factor;
        }

    }

    /**
     * Checks if there is still significant motion to keep the loop alive.
     * @private
     * @param   {number}  minS  Minimum allowed scale.
     * @param   {number}  maxS  Maximum allowed scale.
     * @returns {boolean}       True if motion is still active.
     */
    checkMotion(minS, maxS) {

        if (Math.abs(this.state.vx) < SNAP_THRESHOLD) this.state.vx = 0;
        if (Math.abs(this.state.vy) < SNAP_THRESHOLD) this.state.vy = 0;
        if (Math.abs(this.state.vs) < SNAP_THRESHOLD_SCALE) this.state.vs = 0;
        if (Math.abs(this.state.vr) < SNAP_THRESHOLD) this.state.vr = 0;

        const isMoving = this.state.vx !== 0 || this.state.vy !== 0 || this.state.vs !== 0 || this.state.vr !== 0,
              b = this.getBounds(this.state.scale, this.state.rotation),
              atScaleLimit = Math.abs(this.state.scale - clamp(this.state.scale, minS, maxS)) < ARRIVAL_THRESHOLD,
              atTranslationLimit = !b
                || Math.abs(this.state.x - clamp(this.state.x, b.minX, b.maxX)) < SNAP_THRESHOLD
                && Math.abs(this.state.y - clamp(this.state.y, b.minY, b.maxY)) < SNAP_THRESHOLD;

        return isMoving || !atScaleLimit || !atTranslationLimit || Boolean(this.state.target);

    }

}
