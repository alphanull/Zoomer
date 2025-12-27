import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Zoomer from '../src/Zoomer.js';

describe('Zoomer', () => {
    let element, container, zoomer;

    beforeEach(() => {
        container = document.createElement('div');
        container.style.width = '800px';
        container.style.height = '600px';
        Object.defineProperty(container, 'getBoundingClientRect', {
            value: () => ({ width: 800, height: 600, left: 0, top: 0, right: 800, bottom: 600 })
        });

        element = document.createElement('div');
        element.style.width = '400px';
        element.style.height = '300px';
        Object.defineProperty(element, 'getBoundingClientRect', {
            value: () => ({ width: 400, height: 300, left: 200, top: 150, right: 600, bottom: 450 })
        });

        container.appendChild(element);
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (zoomer) zoomer.destroy();
        document.body.removeChild(container);
    });

    describe('constructor', () => {
        it('creates instance with default options', () => {
            zoomer = new Zoomer(element);

            expect(zoomer.element).toBe(element);
            expect(zoomer.state.x).toBe(0);
            expect(zoomer.state.y).toBe(0);
            expect(zoomer.state.scale).toBe(1);
            expect(zoomer.state.rotation).toBe(0);
        });

        it('applies initial transform from options', () => {
            zoomer = new Zoomer(element, {
                initialX: 50,
                initialY: 100,
                initialScale: 2,
                initialRotation: 45
            });

            expect(zoomer.state.x).toBe(50);
            expect(zoomer.state.y).toBe(100);
            expect(zoomer.state.scale).toBe(2);
            expect(zoomer.state.rotation).toBe(45);
        });

        it('sets default options correctly', () => {
            zoomer = new Zoomer(element);

            expect(zoomer.options.minScale).toBe(0.25);
            expect(zoomer.options.maxScale).toBe(4);
            expect(zoomer.options.friction).toBe(0.1);
            expect(zoomer.options.springStiffness).toBe(0.2);
            expect(zoomer.options.physicsEnabled).toBe(true);
        });

        it('merges custom options with defaults', () => {
            zoomer = new Zoomer(element, {
                minScale: 0.25,
                maxScale: 8,
                physicsEnabled: false
            });

            expect(zoomer.options.minScale).toBe(0.25);
            expect(zoomer.options.maxScale).toBe(8);
            expect(zoomer.options.physicsEnabled).toBe(false);
            expect(zoomer.options.friction).toBe(0.1);
        });
    });

    describe('applyTransform', () => {
        beforeEach(() => {
            zoomer = new Zoomer(element);
        });

        it('applies immediate transform', () => {
            zoomer.applyTransform({ x: 100, y: 50 }, true);

            expect(zoomer.state.x).toBe(100);
            expect(zoomer.state.y).toBe(50);
        });

        it('applies scale immediately with clamping', () => {
            zoomer.applyTransform({ scale: 10 }, true);

            expect(zoomer.state.scale).toBe(4);
        });

        it('applies rotation immediately', () => {
            zoomer.applyTransform({ rotation: 90 }, true);

            expect(zoomer.state.rotation).toBe(90);
        });

        it('sets target for animated transform', () => {
            zoomer.applyTransform({ x: 100, scale: 2 });

            expect(zoomer.state.target).not.toBeNull();
            expect(zoomer.state.target.x).toBe(100);
            expect(zoomer.state.target.scale).toBe(2);
        });

        it('clears velocity on immediate transform', () => {
            zoomer.state.vx = 10;
            zoomer.state.vy = 5;

            zoomer.applyTransform({ x: 0 }, true);

            expect(zoomer.state.vx).toBe(0);
            expect(zoomer.state.vy).toBe(0);
        });

        it('ignores non-numeric values', () => {
            zoomer.applyTransform({ x: 'abc', y: null, scale: NaN }, true);

            expect(zoomer.state.x).toBe(0);
            expect(zoomer.state.y).toBe(0);
            expect(zoomer.state.scale).toBe(1);
        });
    });

    describe('reset', () => {
        it('resets to initial state immediately', () => {
            zoomer = new Zoomer(element, {
                initialX: 10,
                initialY: 20,
                initialScale: 1.5,
                initialRotation: 30,
                fitContainer: 'none'
            });
            zoomer.applyTransform({ x: 500, y: 500, scale: 2, rotation: 180 }, true);
            zoomer.reset(true);

            expect(zoomer.state.x).toBe(10);
            expect(zoomer.state.y).toBe(20);
            expect(zoomer.state.scale).toBe(1.5);
            expect(zoomer.state.rotation).toBe(30);
        });

        it('sets target for animated reset', () => {
            zoomer = new Zoomer(element, { initialX: 50 });
            zoomer.applyTransform({ x: 500 }, true);
            zoomer.reset();

            expect(zoomer.state.target).not.toBeNull();
            expect(zoomer.state.target.x).toBe(50);
        });

        it('resets to fitScale when fitContainer is set', () => {
            zoomer = new Zoomer(element, {
                container,
                fitContainer: 'contain'
            });
            const { fitScale } = zoomer.state;
            zoomer.applyTransform({ scale: 4 }, true);
            zoomer.reset(true);

            expect(zoomer.state.scale).toBe(fitScale);
        });
    });

    describe('getBounds', () => {
        it('returns null when boundsEnabled is false', () => {
            zoomer = new Zoomer(element, { boundsEnabled: false });

            expect(zoomer.getBounds(1)).toBeNull();
        });

        it('returns null without container', () => {
            zoomer = new Zoomer(element, { boundsEnabled: true });

            expect(zoomer.getBounds(1)).toBeNull();
        });

        it('returns bounds with container', () => {
            zoomer = new Zoomer(element, {
                container,
                boundsEnabled: true
            });

            const bounds = zoomer.getBounds(1);

            expect(bounds).not.toBeNull();
            expect(bounds).toHaveProperty('minX');
            expect(bounds).toHaveProperty('maxX');
            expect(bounds).toHaveProperty('minY');
            expect(bounds).toHaveProperty('maxY');
        });

        it('expands bounds at higher scale', () => {
            zoomer = new Zoomer(element, {
                container,
                boundsEnabled: true
            });

            const boundsSmall = zoomer.getBounds(1);
            const boundsLarge = zoomer.getBounds(3);

            expect(Math.abs(boundsLarge.maxX)).toBeGreaterThan(Math.abs(boundsSmall.maxX));
        });
    });

    describe('destroy', () => {
        it('cleans up without errors', () => {
            zoomer = new Zoomer(element);

            expect(() => zoomer.destroy()).not.toThrow();
        });

        it('stops physics loop', () => {
            zoomer = new Zoomer(element);
            zoomer.physics.startLoop();

            zoomer.destroy();

            expect(zoomer.physics.rafId).toBeNull();
        });
    });

    describe('state', () => {
        it('tracks fitScale', () => {
            zoomer = new Zoomer(element, {
                container,
                fitContainer: 'contain'
            });

            expect(zoomer.state.fitScale).toBeDefined();
            expect(typeof zoomer.state.fitScale).toBe('number');
        });

        it('tracks isInteracting', () => {
            zoomer = new Zoomer(element);

            expect(zoomer.state.isInteracting).toBe(false);
        });
    });

    describe('updateLayout edge cases', () => {
        it('handles container with zero width', () => {
            const zeroContainer = document.createElement('div');
            zeroContainer.style.width = '0px';
            zeroContainer.style.height = '600px';
            Object.defineProperty(zeroContainer, 'getBoundingClientRect', {
                value: () => ({ width: 0, height: 600, left: 0, top: 0, right: 0, bottom: 600 })
            });

            zoomer = new Zoomer(element, {
                container: zeroContainer,
                fitContainer: 'contain'
            });

            // fitScale should default to 1 when container has invalid dimensions
            expect(zoomer.state.fitScale).toBe(1);
            expect(zoomer.state.fitScale).toBeGreaterThan(0);
            expect(Number.isFinite(zoomer.state.fitScale)).toBe(true);
        });

        it('handles container with zero height', () => {
            const zeroContainer = document.createElement('div');
            zeroContainer.style.width = '800px';
            zeroContainer.style.height = '0px';
            Object.defineProperty(zeroContainer, 'getBoundingClientRect', {
                value: () => ({ width: 800, height: 0, left: 0, top: 0, right: 800, bottom: 0 })
            });

            zoomer = new Zoomer(element, {
                container: zeroContainer,
                fitContainer: 'cover'
            });

            expect(zoomer.state.fitScale).toBe(1);
            expect(zoomer.state.fitScale).toBeGreaterThan(0);
            expect(Number.isFinite(zoomer.state.fitScale)).toBe(true);
        });

        it('ensures fitScale is always finite and positive', () => {
            zoomer = new Zoomer(element, {
                container,
                fitContainer: 'contain'
            });

            // Force updateLayout with various scenarios
            zoomer.updateLayout();
            expect(Number.isFinite(zoomer.state.fitScale)).toBe(true);
            expect(zoomer.state.fitScale).toBeGreaterThan(0);
        });

        it('handles very small container dimensions', () => {
            const tinyContainer = document.createElement('div');
            tinyContainer.style.width = '1px';
            tinyContainer.style.height = '1px';
            Object.defineProperty(tinyContainer, 'getBoundingClientRect', {
                value: () => ({ width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1 })
            });

            zoomer = new Zoomer(element, {
                container: tinyContainer,
                fitContainer: 'contain'
            });

            // Should calculate a valid (though very small) fitScale
            expect(Number.isFinite(zoomer.state.fitScale)).toBe(true);
            expect(zoomer.state.fitScale).toBeGreaterThan(0);
        });
    });
});
