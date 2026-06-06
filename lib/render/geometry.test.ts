import { describe, expect, it } from 'vitest';
import { fitRect, gradientPoints, roundRectPath } from './geometry';

describe('gradientPoints', () => {
  it('maps 0° to a horizontal left→right gradient', () => {
    const { start, end } = gradientPoints(100, 200, 0);
    expect(start).toEqual({ x: 0, y: 100 });
    expect(end).toEqual({ x: 100, y: 100 });
  });

  it('maps 90° to a vertical top→bottom gradient', () => {
    const { start, end } = gradientPoints(100, 200, 90);
    expect(start.x).toBeCloseTo(50);
    expect(start.y).toBeCloseTo(0);
    expect(end.x).toBeCloseTo(50);
    expect(end.y).toBeCloseTo(200);
  });
});

describe('fitRect', () => {
  it('cover fills the box and crops the overflow, centered', () => {
    // box 100×100, image 200×100 → scale by max(0.5, 1) = 1 → 200×100, centered
    const r = fitRect(0, 0, 100, 100, 200, 100, 'cover');
    expect(r).toEqual({ x: -50, y: 0, w: 200, h: 100 });
  });

  it('contain letterboxes inside the box, centered', () => {
    const r = fitRect(0, 0, 100, 100, 200, 100, 'contain');
    expect(r).toEqual({ x: 0, y: 25, w: 100, h: 50 });
  });

  it('respects the box origin offset', () => {
    const r = fitRect(10, 20, 100, 100, 100, 100, 'cover');
    expect(r).toEqual({ x: 10, y: 20, w: 100, h: 100 });
  });
});

describe('roundRectPath', () => {
  it('emits a closed path using arcTo for the four corners', () => {
    const calls: string[] = [];
    const ctx = {
      beginPath: () => calls.push('begin'),
      moveTo: () => calls.push('move'),
      arcTo: () => calls.push('arc'),
      closePath: () => calls.push('close'),
    };
    roundRectPath(ctx, 0, 0, 10, 10, 2);
    expect(calls[0]).toBe('begin');
    expect(calls.filter((c) => c === 'arc')).toHaveLength(4);
    expect(calls[calls.length - 1]).toBe('close');
  });
});
