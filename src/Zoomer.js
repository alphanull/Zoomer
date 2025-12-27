/**
 * The `Zoomer` is a lightweight, dependency-free, physics-based pan/zoom/rotate library
 * for the browser. It is designed to feel like native iOS interaction, providing
 * smooth inertia, elastic rubber-banding at limits, and stable pivot-point tracking.
 * @exports module:Zoomer
 * @author    Frank Kudermann - alphanull
 * @version   1.0.0
 * @license   MIT
 */

import { validateArgs, clamp, normalizeAngle, shortestRotationPath } from './utils.js';
import PhysicsEngine from './PhysicsEngine.js';
import InputHandler from './InputHandler.js';

/**
 * Lightweight, dependency-free, physics-based pan/zoom/rotate library.
 * Provides smooth inertia, elastic rubber-banding at limits, and stable pivot-point tracking.
 * Designed to feel like native iOS interaction.
 * @exports module:Zoomer
 * @requires module:utils
 * @requires module:PhysicsEngine
 * @requires module:InputHandler
 * @author  Frank Kudermann - alphanull
 * @version 1.0.0
 * @license MIT
 */
export default class Zoomer {

    /**
     * Creates a new Zoomer instance.
     * @param {HTMLElement}   element    The DOM element to manipulate.
     * @param {ZoomerOptions} [options]  Configuration options.
     */
    constructor(element, options = {}) {

        validateArgs(element, options);

        /**
         * The DOM element that is being manipulated.
         * @type {HTMLElement}
         */
        this.element = element;

        /**
         * Holds the instance configuration for this component.
         * @type {ZoomerOptions}
         */
        this.options = {
            initialX: 0,
            initialY: 0,
            initialScale: 1,
            initialRotation: 0,
            minScale: 0.25,
            maxScale: 4,
            friction: 0.1,
            springStiffness: 0.2,
            resistance: 0.8,
            maxElasticity: 100,
            physicsEnabled: true,
            panEnabled: 'on',
            zoomEnabled: true,
            rotationEnabled: true,
            keyboardEnabled: true,
            doubleTapEnabled: true,
            onRender: null,
            onUpdate: null,
            onInteractionStart: null,
            onInteractionEnd: null,
            wheelModifier: 'none',
            wheelRotationModifier: 'alt',
            autoMinScale: false,
            panMultiTouchOnly: false,
            ...options
        };

        /**
         * The current transformation state of the element.
         * @type {ZoomerState}
         */
        this.state = {
            x: this.options.initialX,
            y: this.options.initialY,
            scale: this.options.initialScale,
            rotation: this.options.initialRotation,
            pivotX: 0,
            pivotY: 0,
            vx: 0,
            vy: 0,
            vs: 0,
            vr: 0,
            isInteracting: false,
            target: null,
            fitScale: 1
        };

        /**
         * Cached bounding client rect of the element (untransformed).
         * @private
         * @type {DOMRect|null}
         */
        this.baseRect = null;

        /**
         * Cached bounding client rect of the container.
         * @private
         * @type {DOMRect|null}
         */
        this.containerRect = null;

        /**
         * Frame movement accumulator for velocity calculation.
         * @private
         * @type {Object}
         */
        this.frameMove = { x: 0, y: 0, s: 0, r: 0 };

        /**
         * ResizeObserver for tracking size changes.
         * @private
         * @type {ResizeObserver|null}
         */
        this.resizeObserver = null;

        /**
         * Resize handler for window resize events.
         * @private
         * @type {Function|null}
         */
        this.resizeHandler = null;

        // Initialize sub-modules with dependency injection
        this.initModules();

        // Setup resize handling and initial layout
        this.initResizeObserver();
        this.updateLayout();

    }

    /**
     * Initializes sub-modules with their required dependencies.
     * @private
     */
    initModules() {

        // PhysicsEngine - handles animation loop and physics
        this.physics = new PhysicsEngine({
            element: this.element,
            state: this.state,
            options: this.options,
            frameMove: this.frameMove,
            getBounds: (s, r) => this.getBounds(s, r),
            render: () => this.render(),
            getOnUpdate: () => this.options.onUpdate
        });

        // InputHandler - handles all user input events and gestures
        this.input = new InputHandler({
            element: this.element,
            state: this.state,
            options: this.options,
            frameMove: this.frameMove,
            getBaseRect: () => this.baseRect,
            getBounds: (s, r) => this.getBounds(s, r),
            startLoop: () => this.physics.startLoop(),
            updateLayout: () => this.updateLayout(),
            applyTransform: (t, i) => this.applyTransform(t, i),
            reset: i => this.reset(i)
        });

    }

    /**
     * Sets up ResizeObserver for layout tracking.
     * @private
     */
    initResizeObserver() {

        const handleResize = () => this.updateLayout();

        if (window.ResizeObserver) {
            this.resizeObserver = new ResizeObserver(handleResize);
            this.resizeObserver.observe(this.element);
            if (this.options.container instanceof HTMLElement) {
                this.resizeObserver.observe(this.options.container);
            }
        } else {
            window.addEventListener('resize', handleResize);
            this.resizeHandler = handleResize;
        }

    }

    /**
     * Updates cached dimensions and applies fitting strategies.
     * @param {boolean} [applyFit=false]  If true, reapplies the fitContainer scaling.
     */
    updateLayout(applyFit = false) {

        // Cache element base size (without transforms)
        const prevTransform = this.element.style.transform;
        this.element.style.transform = 'none';
        this.baseRect = this.element.getBoundingClientRect();
        this.baseRect.centerX = this.baseRect.left + this.baseRect.width / 2;
        this.baseRect.centerY = this.baseRect.top + this.baseRect.height / 2;
        this.element.style.transform = prevTransform;
        this.state.fitScale = 1;

        const { container, fitContainer } = this.options;

        // Cache container size
        if (container instanceof HTMLElement) {
            this.containerRect = container.getBoundingClientRect();

            const { width: cw, height: ch } = this.containerRect,
                  { width: bw, height: bh } = this.baseRect;

            // Validate both element and container have valid dimensions
            if (bw > 0 && bh > 0 && cw > 0 && ch > 0) {
                const sw = cw / bw,
                      sh = ch / bh;

                // Ensure calculated values are finite numbers
                if (Number.isFinite(sw) && Number.isFinite(sh)) {
                    if (fitContainer === 'contain') this.state.fitScale = Math.min(sw, sh);
                    else if (fitContainer === 'cover') this.state.fitScale = Math.max(sw, sh);

                    // Ensure fitScale is always > 0 and finite
                    if (!Number.isFinite(this.state.fitScale) || this.state.fitScale <= 0) {
                        this.state.fitScale = 1;
                    }

                    if (applyFit) this.state.scale = this.state.fitScale;
                }
            }
        }

        this.physics.startLoop();

    }

    /**
     * Programmatically sets the transformation state.
     * @param {Object}  transform             The state parameters to update.
     * @param {number}  [transform.x]         Target X translation.
     * @param {number}  [transform.y]         Target Y translation.
     * @param {number}  [transform.scale]     Target scale factor.
     * @param {number}  [transform.rotation]  Target rotation in DEGREES.
     * @param {boolean} [immediate=false]     If true, jumps to the state without animation.
     */
    applyTransform(transform, immediate = false) {

        const s = this.state,
              p = transform,
              isNum = val => typeof val === 'number' && Number.isFinite(val);

        if (immediate) {

            // Apply scale first (needed for bounds calculation)
            if (isNum(p.scale)) {
                const { minScale: baseMinS, maxScale: maxS, autoMinScale, fitContainer } = this.options,
                      minS = autoMinScale && fitContainer !== 'none' && s.fitScale > 0 ? Math.max(baseMinS, s.fitScale) : baseMinS;
                s.scale = clamp(p.scale, minS, maxS);
            }

            // Apply rotation
            if (isNum(p.rotation)) {
                s.rotation = normalizeAngle(p.rotation);
            }

            // Apply translation with bounds checking
            if (isNum(p.x) || isNum(p.y)) {
                const b = this.getBounds(s.scale, s.rotation);
                if (b) {
                    if (isNum(p.x)) s.x = clamp(p.x, b.minX, b.maxX);
                    if (isNum(p.y)) s.y = clamp(p.y, b.minY, b.maxY);
                } else {
                    if (isNum(p.x)) s.x = p.x;
                    if (isNum(p.y)) s.y = p.y;
                }
            }

            s.vx = s.vy = s.vs = s.vr = 0;
            s.target = null;
            this.render();

        } else {
            // Set target and let physics handle the transition
            s.target = {
                x: isNum(p.x) ? p.x : s.x,
                y: isNum(p.y) ? p.y : s.y,
                scale: isNum(p.scale) ? p.scale : s.scale,
                rotation: isNum(p.rotation) ? shortestRotationPath(s.rotation, p.rotation) : s.rotation
            };
            this.physics.startLoop();
        }

    }

    /**
     * Resets the element to its initial transformation state.
     * @param {boolean} [immediate=false]  If true, bypasses animation.
     */
    reset(immediate = false) {

        const { initialX, initialY, initialScale, initialRotation } = this.options,
              fitScale = Number.isFinite(this.state.fitScale) && this.state.fitScale > 0
                  ? this.state.fitScale
                  : initialScale,
              targetScale = this.options.fitContainer === 'none' ? initialScale : fitScale;

        this.applyTransform({
            x: initialX,
            y: initialY,
            scale: targetScale,
            rotation: initialRotation
        }, immediate);

    }

    /**
     * Calculates translation boundaries for a given scale and rotation.
     * @private
     * @param   {number}      scale       The scale factor to calculate bounds for.
     * @param   {number}      [rotation]  The rotation angle in degrees.
     * @returns {Object|null}             Bounds object { minX, maxX, minY, maxY } or null.
     */
    getBounds(scale, rotation = this.state.rotation) {

        const { containerRect, baseRect } = this;

        if (!this.options.boundsEnabled
          || !containerRect || !containerRect.width || !containerRect.height
          || !baseRect || !baseRect.width || !baseRect.height) {
            return null;
        }

        const scaledWidth = baseRect.width * scale,
              scaledHeight = baseRect.height * scale;

        // Calculate bounding box of rotated rectangle
        const angleRad = rotation * Math.PI / 180,
              cos = Math.abs(Math.cos(angleRad)),
              sin = Math.abs(Math.sin(angleRad)),
              rotatedWidth = scaledWidth * cos + scaledHeight * sin,
              rotatedHeight = scaledWidth * sin + scaledHeight * cos;

        const horizMargin = Math.max(0, (rotatedWidth - containerRect.width) / 2),
              vertMargin = Math.max(0, (rotatedHeight - containerRect.height) / 2);

        return {
            minX: -horizMargin,
            maxX: horizMargin,
            minY: -vertMargin,
            maxY: vertMargin
        };

    }

    /**
     * Updates the element's CSS transform, or calls custom render function.
     * @private
     */
    render() {

        if (typeof this.options.onRender === 'function') {
            this.options.onRender(this.state, this.element);
            return;
        }

        const { x, y, scale, rotation } = this.state;
        this.element.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotation}deg)`;

    }

    /**
     * Cleans up all resources and event listeners.
     */
    destroy() {

        // Cleanup sub-modules
        this.input.destroy();
        this.physics.stop();

        // Cleanup resize observer
        if (this.resizeObserver) this.resizeObserver.disconnect();
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
        }

    }

}

/**
 * Configuration options for the Zoomer instance.
 * @typedef {Object} ZoomerOptions
 * @property {number}      [initialX=0]                   Initial translation on the X axis in pixels.
 * @property {number}      [initialY=0]                   Initial translation on the Y axis in pixels.
 * @property {number}      [initialScale=1]               Initial scale factor.
 * @property {number}      [initialRotation=0]            Initial rotation in degrees.
 * @property {number}      [minScale=0.25]                Minimum allowed scale factor.
 * @property {number}      [maxScale=4]                   Maximum allowed scale factor.
 * @property {number}      [friction=0.1]                 Friction factor (0 to 1). Higher = stops faster.
 * @property {number}      [springStiffness=0.2]          Stiffness of the spring-back motion when limits are exceeded.
 * @property {number}      [resistance=0.8]               Resistance factor when dragging/zooming beyond limits (0 to 1).
 * @property {number}      [maxElasticity=100]            Maximum distance the element can stretch beyond limits.
 * @property {boolean}     [physicsEnabled=true]          Whether inertia and spring-back effects are enabled.
 * @property {string}      [panEnabled='on']              Pan interaction mode: 'on', 'off', 'xAxis', or 'yAxis'.
 * @property {boolean}     [panMultiTouchOnly=false]      If true, panning with single touch is disabled (allows normal scrolling on touch devices).
 * @property {boolean}     [zoomEnabled=true]             Whether pinch-to-zoom and mouse wheel zoom are enabled.
 * @property {boolean}     [rotationEnabled=true]         Whether two-finger rotation is enabled.
 * @property {boolean}     [keyboardEnabled=true]         Whether arrow keys and +/- zoom are enabled.
 * @property {boolean}     [doubleTapEnabled=true]        Whether double-tap/click to toggle zoom is enabled.
 * @property {string}      [wheelModifier='none']         Keyboard modifier for mouse wheel zoom.
 * @property {string}      [wheelRotationModifier='alt']  Keyboard modifier for mouse wheel rotation.
 * @property {HTMLElement} [container=null]               Container element for boundary calculations.
 * @property {boolean}     [boundsEnabled=false]          Whether translation boundaries are enforced.
 * @property {string}      [fitContainer='none']          Fitting strategy: 'none', 'cover', 'contain'.
 * @property {boolean}     [autoMinScale=false]           If true, prevents zooming below fitScale when fitContainer is set.
 * @property {Function}    [onRender=null]                Custom render function: `(state, element) => void`.
 * @property {Function}    [onUpdate=null]                Callback for every state update: `(state) => void`.
 * @property {Function}    [onInteractionStart=null]      Callback for when interaction begins.
 * @property {Function}    [onInteractionEnd=null]        Callback for when interaction ends.
 */

/**
 * Current transformation state of the Zoomer element.
 * @typedef {Object} ZoomerState
 * @property {number}      x              Current X translation in pixels.
 * @property {number}      y              Current Y translation in pixels.
 * @property {number}      scale          Current scale factor.
 * @property {number}      rotation       Current rotation in degrees.
 * @property {number}      pivotX         Last zoom/rotation pivot X (local coordinates).
 * @property {number}      pivotY         Last zoom/rotation pivot Y (local coordinates).
 * @property {number}      vx             Current velocity on the X axis.
 * @property {number}      vy             Current velocity on the Y axis.
 * @property {number}      vs             Current scale velocity.
 * @property {number}      vr             Current rotation velocity in degrees.
 * @property {boolean}     isInteracting  Whether a user interaction is in progress.
 * @property {Object|null} target         Target state for smooth transitions.
 * @property {number}      fitScale       Calculated scale factor for fitContainer strategy.
 */
