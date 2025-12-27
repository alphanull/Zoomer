import { describe, it, expect, beforeEach } from 'vitest';
import { clamp, normalizeAngle, shortestRotationPath, validateArgs } from '../src/utils.js';

describe('clamp', () => {
    it('returns value when within range', () => {
        expect(clamp(5, 0, 10)).toBe(5);
        expect(clamp(0, 0, 10)).toBe(0);
        expect(clamp(10, 0, 10)).toBe(10);
    });

    it('clamps to min when below range', () => {
        expect(clamp(-5, 0, 10)).toBe(0);
        expect(clamp(-100, -50, 50)).toBe(-50);
    });

    it('clamps to max when above range', () => {
        expect(clamp(15, 0, 10)).toBe(10);
        expect(clamp(100, -50, 50)).toBe(50);
    });

    it('handles negative ranges', () => {
        expect(clamp(-25, -50, -10)).toBe(-25);
        expect(clamp(-5, -50, -10)).toBe(-10);
        expect(clamp(-75, -50, -10)).toBe(-50);
    });

    it('handles decimal values', () => {
        expect(clamp(0.5, 0, 1)).toBe(0.5);
        expect(clamp(1.5, 0, 1)).toBe(1);
        expect(clamp(-0.5, 0, 1)).toBe(0);
    });
});

describe('normalizeAngle', () => {
    it('returns angle within 0-360 range unchanged', () => {
        expect(normalizeAngle(0)).toBe(0);
        expect(normalizeAngle(90)).toBe(90);
        expect(normalizeAngle(180)).toBe(180);
        expect(normalizeAngle(270)).toBe(270);
        expect(normalizeAngle(359)).toBe(359);
    });

    it('normalizes angles >= 360', () => {
        expect(normalizeAngle(360)).toBe(0);
        expect(normalizeAngle(450)).toBe(90);
        expect(normalizeAngle(540)).toBe(180);
        expect(normalizeAngle(720)).toBe(0);
    });

    it('normalizes negative angles to 0-360', () => {
        expect(normalizeAngle(-90)).toBe(270);
        expect(normalizeAngle(-180)).toBe(180);
        expect(normalizeAngle(-270)).toBe(90);
        expect(normalizeAngle(-360)).toBe(0);
    });

    it('handles multiple rotations', () => {
        expect(normalizeAngle(720)).toBe(0);
        expect(normalizeAngle(720 + 45)).toBe(45);
        expect(normalizeAngle(-720)).toBe(0);
        expect(normalizeAngle(-720 - 45)).toBe(315);
    });
});

describe('shortestRotationPath', () => {
    it('returns target when no wrapping needed', () => {
        expect(shortestRotationPath(0, 90)).toBe(90);
        expect(shortestRotationPath(0, -90)).toBe(-90);
        expect(shortestRotationPath(45, 90)).toBe(90);
    });

    it('takes shorter path across 180/-180 boundary', () => {
    // From 170 to -170 should go +20 (to 190), not -340
        expect(shortestRotationPath(170, -170)).toBe(190);
        // From -170 to 170 should go -20 (to -190), not +340
        expect(shortestRotationPath(-170, 170)).toBe(-190);
    });

    it('handles current angle outside -180/180', () => {
        expect(shortestRotationPath(360, 45)).toBe(360 + 45);
        expect(shortestRotationPath(-360, -45)).toBe(-360 - 45);
    });
});

describe('validateArgs', () => {
    let el;

    beforeEach(() => {
        el = document.createElement('div');
    });

    it('throws on non-HTMLElement', () => {
        expect(() => validateArgs(null, {})).toThrow('Element must be an HTMLElement');
        expect(() => validateArgs('div', {})).toThrow('Element must be an HTMLElement');
        expect(() => validateArgs(123, {})).toThrow('Element must be an HTMLElement');
    });

    it('accepts valid HTMLElement', () => {
        expect(() => validateArgs(el, {})).not.toThrow();
    });

    it('throws on invalid option types', () => {
        expect(() => validateArgs(el, { minScale: 'abc' }))
            .toThrow('minScale must be a number');
        expect(() => validateArgs(el, { physicsEnabled: 'yes' }))
            .toThrow('physicsEnabled must be a boolean');
        expect(() => validateArgs(el, { panEnabled: 123 }))
            .toThrow('panEnabled must be one of');
        expect(() => validateArgs(el, { onUpdate: 'callback' }))
            .toThrow('onUpdate must be a function');
    });

    it('accepts valid option types', () => {
        expect(() => validateArgs(el, {
            minScale: 0.5,
            maxScale: 4,
            physicsEnabled: true,
            panEnabled: 'xAxis',
            onUpdate: () => {}
        })).not.toThrow();
    });

    it('throws on invalid wheelModifier', () => {
        expect(() => validateArgs(el, { wheelModifier: 'invalid' }))
            .toThrow('wheelModifier must be one of');
    });

    it('accepts valid wheelModifier values', () => {
        expect(() => validateArgs(el, { wheelModifier: 'none' })).not.toThrow();
        expect(() => validateArgs(el, { wheelModifier: 'alt' })).not.toThrow();
        expect(() => validateArgs(el, { wheelModifier: 'control' })).not.toThrow();
        expect(() => validateArgs(el, { wheelModifier: 'meta' })).not.toThrow();
        expect(() => validateArgs(el, { wheelModifier: 'shift' })).not.toThrow();
    });

    it('throws on invalid fitContainer', () => {
        expect(() => validateArgs(el, { fitContainer: 'invalid' }))
            .toThrow('fitContainer must be one of');
    });

    it('accepts valid fitContainer values', () => {
        expect(() => validateArgs(el, { fitContainer: 'none' })).not.toThrow();
        expect(() => validateArgs(el, { fitContainer: 'contain' })).not.toThrow();
        expect(() => validateArgs(el, { fitContainer: 'cover' })).not.toThrow();
    });

    it('throws when minScale >= maxScale', () => {
        expect(() => validateArgs(el, { minScale: 2, maxScale: 1 }))
            .toThrow('minScale must be less than maxScale');
        expect(() => validateArgs(el, { minScale: 2, maxScale: 2 }))
            .toThrow('minScale must be less than maxScale');
    });

    it('throws on invalid container', () => {
        expect(() => validateArgs(el, { container: 'div' }))
            .toThrow('Container must be an HTMLElement');
    });

    it('accepts SVGElement as element', () => {

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        expect(() => validateArgs(svg, {})).not.toThrow();
    });
});
