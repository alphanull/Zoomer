import { describe, it, expect, beforeEach } from 'vitest';
import PhysicsEngine from '../src/PhysicsEngine.js';

describe('PhysicsEngine', () => {
    let engine, state, options, frameMove;

    beforeEach(() => {
        state = {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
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
        options = {
            friction: 0.1,
            springStiffness: 0.2,
            physicsEnabled: true,
            minScale: 0.5,
            maxScale: 4
        };
        frameMove = { x: 0, y: 0, s: 0, r: 0 };

        engine = new PhysicsEngine({
            state,
            options,
            frameMove,
            getBounds: () => ({ minX: -100, maxX: 100, minY: -100, maxY: 100 }),
            render: () => {},
            getOnUpdate: () => null,

            element: document.createElement('div')
        });
    });

    describe('velocity decay (friction)', () => {
        it('applies friction to reduce velocity over time', () => {
            state.vx = 10;
            state.vy = 10;

            // Simulate physics frame (timeScale = 1)
            engine.applyPhysics(1, 0.5, 4);

            // Velocity should decrease due to friction
            expect(state.vx).toBeLessThan(10);
            expect(state.vy).toBeLessThan(10);
            expect(state.vx).toBeGreaterThan(0);
        });

        it('moves position based on velocity', () => {
            state.vx = 10;
            state.vy = 5;

            engine.applyPhysics(1, 0.5, 4);

            // Position should have changed
            expect(state.x).toBeGreaterThan(0);
            expect(state.y).toBeGreaterThan(0);
        });

        it('higher friction means faster velocity decay', () => {
            state.vx = 10;
            const lowFriction = { ...options, friction: 0.05 };
            const highFriction = { ...options, friction: 0.3 };

            const engine1 = new PhysicsEngine({
                state: { ...state },
                options: lowFriction,
                frameMove,
                getBounds: () => null,
                render: () => {},
                getOnUpdate: () => null,
                element: document.createElement('div')
            });

            const engine2 = new PhysicsEngine({
                state: { ...state, vx: 10 },
                options: highFriction,
                frameMove,
                getBounds: () => null,
                render: () => {},
                getOnUpdate: () => null,
                element: document.createElement('div')
            });

            const state1 = { ...state, vx: 10 };
            const state2 = { ...state, vx: 10 };
            engine1.state = state1;
            engine2.state = state2;

            engine1.applyPhysics(1, 0.5, 4);
            engine2.applyPhysics(1, 0.5, 4);

            expect(state1.vx).toBeGreaterThan(state2.vx);
        });
    });

    describe('spring back to bounds', () => {
        it('springs back when position exceeds bounds', () => {
            state.x = 150; // Beyond maxX of 100

            engine.applyPhysics(1, 0.5, 4);

            // Should move back towards bounds
            expect(state.x).toBeLessThan(150);
        });

        it('springs back when scale exceeds limits', () => {
            state.scale = 5; // Beyond maxScale of 4

            engine.applyPhysics(1, 0.5, 4);

            // Should move back towards maxScale
            expect(state.scale).toBeLessThan(5);
        });
    });

    describe('animateToTarget', () => {
        it('moves state towards target', () => {
            state.target = { x: 100, y: 100, scale: 2, rotation: 45 };

            engine.animateToTarget(1);

            expect(state.x).toBeGreaterThan(0);
            expect(state.y).toBeGreaterThan(0);
            expect(state.scale).toBeGreaterThan(1);
            expect(state.rotation).toBeGreaterThan(0);
        });

        it('clears target when arrived', () => {
            state.x = 99.99999;
            state.y = 99.99999;
            state.scale = 1.99999;
            state.rotation = 44.99999;
            state.target = { x: 100, y: 100, scale: 2, rotation: 45 };

            engine.animateToTarget(1);

            expect(state.target).toBeNull();
            expect(state.x).toBe(100);
            expect(state.y).toBe(100);
        });
    });

    describe('captureMomentum', () => {
        it('captures velocity from frame movement', () => {
            frameMove.x = 10;
            frameMove.y = 5;
            state.isInteracting = true;

            engine.captureMomentum(1);

            expect(state.vx).toBeGreaterThan(0);
            expect(state.vy).toBeGreaterThan(0);
        });

        it('applies EMA smoothing to velocity', () => {
            state.vx = 10;
            frameMove.x = 0;
            state.isInteracting = true;

            engine.captureMomentum(1);

            // Velocity should decay but not instantly to 0
            expect(state.vx).toBeLessThan(10);
        });

        it('ignores small movements (deadzone)', () => {
            frameMove.x = 0.1; // Below deadzone threshold
            state.isInteracting = true;

            engine.captureMomentum(1);

            expect(state.vx).toBe(0);
        });

        it('ignores a frame with no elapsed time', () => {
            state.isInteracting = true;

            engine.captureMomentum(0);

            expect(state.vx).toBe(0);
            expect(state.vy).toBe(0);
            expect(state.vs).toBe(0);
            expect(state.vr).toBe(0);
        });

        it('keeps the state finite when interaction ends before the next frame', () => {
            // pointerdown: interaction starts, the first frame of the loop runs at once
            state.isInteracting = true;
            engine.startLoop();
            engine.stop();

            // A quick tap: pointerup comes before the next animation frame
            state.isInteracting = false;
            engine.applyPhysics(1, 0.5, 4);

            expect(Number.isFinite(state.x)).toBe(true);
            expect(Number.isFinite(state.y)).toBe(true);
            expect(Number.isFinite(state.scale)).toBe(true);
            expect(Number.isFinite(state.rotation)).toBe(true);
        });
    });

    describe('checkMotion', () => {
        it('returns true when velocity is significant', () => {
            state.vx = 1;
            expect(engine.checkMotion(0.5, 4)).toBe(true);
        });

        it('returns false when all motion stopped', () => {
            state.vx = 0;
            state.vy = 0;
            state.vs = 0;
            state.vr = 0;
            expect(engine.checkMotion(0.5, 4)).toBe(false);
        });

        it('snaps small velocities to zero', () => {
            state.vx = 0.005; // Below snap threshold
            engine.checkMotion(0.5, 4);
            expect(state.vx).toBe(0);
        });

        it('returns true when target exists', () => {
            state.target = { x: 100, y: 100, scale: 1, rotation: 0 };
            expect(engine.checkMotion(0.5, 4)).toBe(true);
        });
    });
});
