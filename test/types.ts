/**
 * Type tests for Zoomer.d.ts
 * Run with: npx tsc --noEmit
 * These tests verify that the type definitions are correct.
 */

import Zoomer, {
    ZoomerOptions,
    ZoomerState,
    ZoomerTransform,
    ZoomerTarget,
    PanMode,
    WheelModifier,
    FitContainer
} from '../src/Zoomer';

// Test: Constructor with element only
const element = document.getElementById('test')!;
const zoomer1 = new Zoomer(element);

// Test: Constructor with all options
const options: ZoomerOptions = {
    initialX: 0,
    initialY: 0,
    initialScale: 1,
    initialRotation: 0,
    minScale: 0.5,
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
    wheelModifier: 'none',
    wheelRotationModifier: 'alt',
    container: element,
    boundsEnabled: true,
    fitContainer: 'contain',
    onRender: (state, el) => console.log(state.scale, el.id),
    onUpdate: (state) => console.log(state.x, state.y),
    onInteractionStart: () => console.log('start'),
    onInteractionEnd: () => console.log('end')
};
const zoomer2 = new Zoomer(element, options);

// Test: State properties
const state: ZoomerState = zoomer2.state;
const x: number = state.x;
const y: number = state.y;
const scale: number = state.scale;
const rotation: number = state.rotation;
const pivotX: number = state.pivotX;
const pivotY: number = state.pivotY;
const vx: number = state.vx;
const vy: number = state.vy;
const vs: number = state.vs;
const vr: number = state.vr;
const isInteracting: boolean = state.isInteracting;
const target: ZoomerTarget | null = state.target;
const fitScale: number = state.fitScale;

// Test: Target properties (when not null)
if (target) {
    const tx: number = target.x;
    const ty: number = target.y;
    const ts: number = target.scale;
    const tr: number = target.rotation;
}

// Test: applyTransform with partial transform
const transform: ZoomerTransform = { x: 100 };
zoomer2.applyTransform(transform);
zoomer2.applyTransform({ scale: 2 });
zoomer2.applyTransform({ x: 0, y: 0, scale: 1, rotation: 0 });
zoomer2.applyTransform({ rotation: 45 }, true);

// Test: reset
zoomer2.reset();
zoomer2.reset(true);

// Test: updateLayout
zoomer2.updateLayout();
zoomer2.updateLayout(true);

// Test: destroy
zoomer2.destroy();

// Test: Type aliases
const pan1: PanMode = 'on';
const pan2: PanMode = 'off';
const pan3: PanMode = 'xAxis';
const pan4: PanMode = 'yAxis';

const wheel1: WheelModifier = 'none';
const wheel2: WheelModifier = 'alt';
const wheel3: WheelModifier = 'control';
const wheel4: WheelModifier = 'meta';
const wheel5: WheelModifier = 'shift';

const fit1: FitContainer = 'none';
const fit2: FitContainer = 'contain';
const fit3: FitContainer = 'cover';
// scale-down removed - use 'contain' with autoMinScale: true instead

// Test: readonly properties (should error if uncommented)
// zoomer2.element = element;  // Error: readonly
// zoomer2.state = state;      // Error: readonly
// zoomer2.options = options;  // Error: readonly

console.log('All type tests passed!');

