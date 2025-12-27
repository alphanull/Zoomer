/**
 * Utility functions for Zoomer.
 * Pure functions with no side effects.
 * @module utils
 * @author  Frank Kudermann - alphanull
 * @version 1.0.0
 * @license MIT
 */

/**
 * Clamps a value between min and max (inclusive).
 * @param   {number} value  The value to clamp.
 * @param   {number} min    The minimum allowed value.
 * @param   {number} max    The maximum allowed value.
 * @returns {number}        The clamped value.
 */
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Normalizes an angle to the range [0, 360).
 * @param   {number} angle  The angle in degrees.
 * @returns {number}        The normalized angle.
 */
export function normalizeAngle(angle) {
    return (angle % 360 + 360) % 360;
}

/**
 * Calculates the target angle for shortest-path rotation animation.
 * @param   {number} from  Current angle in degrees.
 * @param   {number} to    Target angle in degrees.
 * @returns {number}       Adjusted target angle (may be outside 0-360 for smooth animation).
 */
export function shortestRotationPath(from, to) {
    const normalFrom = normalizeAngle(from),
          normalTo = normalizeAngle(to);
    let delta = normalTo - normalFrom;
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
    return from + delta;
}

/**
 * Validates the Zoomer constructor arguments.
 * @param  {HTMLElement} element  The DOM element to manipulate.
 * @param  {Object}      options  The options object to validate.
 * @throws {Error}                If the arguments are invalid.
 */
export function validateArgs(element, options) {

    if (!(element instanceof HTMLElement || element instanceof SVGElement)) throw new Error('Element must be an HTMLElement');
    if (typeof options !== 'object') throw new Error('Options must be an object');
    if (options.container && !(options.container instanceof HTMLElement || options.container instanceof SVGElement)) throw new Error('Container must be an HTMLElement');

    ['initialX', 'initialY', 'initialScale', 'initialRotation', 'minScale', 'maxScale', 'friction', 'springStiffness', 'resistance', 'maxElasticity'].forEach(key => {
        if (key in options && (typeof options[key] !== 'number' || !Number.isFinite(options[key]))) {
            throw new Error(`${key} must be a number`);
        }
    });

    ['physicsEnabled', 'zoomEnabled', 'rotationEnabled', 'keyboardEnabled', 'doubleTapEnabled'].forEach(key => {
        if (key in options && typeof options[key] !== 'boolean') {
            throw new Error(`${key} must be a boolean`);
        }
    });

    ['wheelModifier', 'wheelRotationModifier'].forEach(key => {
        if (options[key] && !['none', 'alt', 'control', 'meta', 'shift'].includes(options[key])) {
            throw new Error(`${key} must be one of: none, alt, control, meta, shift`);
        }
    });

    if (options.panEnabled && !['on', 'off', 'xAxis', 'yAxis'].includes(options.panEnabled)) {
        throw new Error('panEnabled must be one of: on, off, xAxis, yAxis');
    }

    if (options.fitContainer && !['none', 'contain', 'cover'].includes(options.fitContainer)) {
        throw new Error('fitContainer must be one of: none, contain, cover');
    }

    ['onRender', 'onUpdate', 'onInteractionStart', 'onInteractionEnd'].forEach(key => {
        if (options[key] && typeof options[key] !== 'function') {
            throw new Error(`${key} must be a function`);
        }
    });

    // Check scale constraints against defaults if not both provided
    const minS = options.minScale ?? 0.5,
          maxS = options.maxScale ?? 2;
    if (minS >= maxS) throw new Error('minScale must be less than maxScale');

}
