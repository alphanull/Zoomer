/**
 * Zoomer - A lightweight, dependency-free, physics-based pan/zoom/rotate library.
 * @module Zoomer
 * @author Frank Kudermann - alphanull
 * @license MIT
 */

/** Pan interaction mode */
export type PanMode = 'on' | 'off' | 'xAxis' | 'yAxis';

/** Keyboard modifier for wheel events */
export type WheelModifier = 'none' | 'alt' | 'control' | 'meta' | 'shift';

/** Fitting strategy for container */
export type FitContainer = 'none' | 'contain' | 'cover';

/** Target state for smooth transitions */
export interface ZoomerTarget {
    x: number;
    y: number;
    scale: number;
    rotation: number;
}

/** Current transformation state of the Zoomer element */
export interface ZoomerState {
    /** Current X translation in pixels */
    x: number;
    /** Current Y translation in pixels */
    y: number;
    /** Current scale factor */
    scale: number;
    /** Current rotation in degrees */
    rotation: number;
    /** Last zoom/rotation pivot X (local coordinates) */
    pivotX: number;
    /** Last zoom/rotation pivot Y (local coordinates) */
    pivotY: number;
    /** Current velocity on the X axis */
    vx: number;
    /** Current velocity on the Y axis */
    vy: number;
    /** Current scale velocity */
    vs: number;
    /** Current rotation velocity in degrees */
    vr: number;
    /** Whether a user interaction is in progress */
    isInteracting: boolean;
    /** Target state for smooth transitions */
    target: ZoomerTarget | null;
    /** Calculated scale factor for fitContainer strategy */
    fitScale: number;
}

/** Partial transform for applyTransform() */
export interface ZoomerTransform {
    /** Target X translation */
    x?: number;
    /** Target Y translation */
    y?: number;
    /** Target scale factor */
    scale?: number;
    /** Target rotation in degrees */
    rotation?: number;
}

/** Configuration options for the Zoomer instance */
export interface ZoomerOptions {
    /** Initial translation on the X axis in pixels @default 0 */
    initialX?: number;
    /** Initial translation on the Y axis in pixels @default 0 */
    initialY?: number;
    /** Initial scale factor @default 1 */
    initialScale?: number;
    /** Initial rotation in degrees @default 0 */
    initialRotation?: number;
    /** Minimum allowed scale factor @default 0.5 */
    minScale?: number;
    /** Maximum allowed scale factor @default 2 */
    maxScale?: number;
    /** Friction factor (0 to 1). Higher = stops faster @default 0.1 */
    friction?: number;
    /** Stiffness of the spring-back motion when limits are exceeded @default 0.2 */
    springStiffness?: number;
    /** Resistance factor when dragging/zooming beyond limits (0 to 1) @default 0.8 */
    resistance?: number;
    /** Maximum distance the element can stretch beyond limits @default 100 */
    maxElasticity?: number;
    /** Whether inertia and spring-back effects are enabled @default true */
    physicsEnabled?: boolean;
    /** Pan interaction mode @default 'on' */
    panEnabled?: PanMode;
    /** If true, panning with single touch is disabled (allows normal scrolling on touch devices) @default false */
    panMultiTouchOnly?: boolean;
    /** Whether pinch-to-zoom and mouse wheel zoom are enabled @default true */
    zoomEnabled?: boolean;
    /** Whether two-finger rotation is enabled @default true */
    rotationEnabled?: boolean;
    /** Whether arrow keys and +/- zoom are enabled @default true */
    keyboardEnabled?: boolean;
    /** Whether double-tap/click to toggle zoom is enabled @default true */
    doubleTapEnabled?: boolean;
    /** Keyboard modifier for mouse wheel zoom @default 'none' */
    wheelModifier?: WheelModifier;
    /** Keyboard modifier for mouse wheel rotation @default 'alt' */
    wheelRotationModifier?: WheelModifier;
    /** Container element for boundary calculations @default null */
    container?: HTMLElement | null;
    /** Whether translation boundaries are enforced @default false */
    boundsEnabled?: boolean;
    /** Fitting strategy: 'none', 'cover', 'contain' @default 'none' */
    fitContainer?: FitContainer;
    /** If true, prevents zooming below fitScale when fitContainer is set @default false */
    autoMinScale?: boolean;
    /** Custom render function */
    onRender?: ((state: ZoomerState, element: HTMLElement) => void) | null;
    /** Callback for every state update */
    onUpdate?: ((state: ZoomerState) => void) | null;
    /** Callback for when interaction begins */
    onInteractionStart?: (() => void) | null;
    /** Callback for when interaction ends */
    onInteractionEnd?: (() => void) | null;
}

/**
 * Lightweight, dependency-free, physics-based pan/zoom/rotate library.
 * Provides smooth inertia, elastic rubber-banding at limits, and stable pivot-point tracking.
 * Designed to feel like native iOS interaction.
 */
export default class Zoomer {
    /** The DOM element that is being manipulated */
    readonly element: HTMLElement;
    /** Instance configuration */
    readonly options: Required<ZoomerOptions>;
    /** Current transformation state */
    readonly state: ZoomerState;

    /**
     * Creates a new Zoomer instance.
     * @param element The DOM element to manipulate
     * @param options Configuration options
     */
    constructor(element: HTMLElement, options?: ZoomerOptions);

    /**
     * Updates cached dimensions and applies fitting strategies.
     * @param applyFit If true, reapplies the fitContainer scaling
     */
    updateLayout(applyFit?: boolean): void;

    /**
     * Programmatically sets the transformation state.
     * @param transform The state parameters to update
     * @param immediate If true, jumps to the state without animation
     */
    applyTransform(transform: ZoomerTransform, immediate?: boolean): void;

    /**
     * Resets the element to its initial transformation state.
     * @param immediate If true, bypasses animation
     */
    reset(immediate?: boolean): void;

    /**
     * Cleans up all resources and event listeners.
     */
    destroy(): void;
}

