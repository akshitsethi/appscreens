import { describe, expect, it, vi } from 'vitest';

// file-saver touches browser-only globals; we only exercise the pure migration
// logic here, so stub it to keep the module import side-effect free in Node.
vi.mock('file-saver', () => ({ saveAs: () => {} }));

import { normalizeProject } from './projectIO';

const scene = { id: 's1', name: 'Screen 1', background: { type: 'solid', color: '#fff' }, layers: [] };

describe('normalizeProject', () => {
  it('rejects values that are not a project', () => {
    expect(normalizeProject(null)).toBeNull();
    expect(normalizeProject('nope')).toBeNull();
    expect(normalizeProject({})).toBeNull();
    expect(normalizeProject({ scenes: [] })).toBeNull();
    expect(normalizeProject({ scenes: 'x' })).toBeNull();
  });

  it('stamps a missing schemaVersion as 1 for legacy files', () => {
    const p = normalizeProject({ id: 'p', name: 'Old', scenes: [scene] });
    expect(p).not.toBeNull();
    expect(p!.schemaVersion).toBe(1);
    expect(p!.scenes).toHaveLength(1);
  });

  it('preserves an existing schemaVersion', () => {
    const p = normalizeProject({ schemaVersion: 5, id: 'p', name: 'New', scenes: [scene] });
    expect(p!.schemaVersion).toBe(5);
  });

  it('fills in a missing id and name', () => {
    const p = normalizeProject({ scenes: [scene] });
    expect(typeof p!.id).toBe('string');
    expect(p!.id.length).toBeGreaterThan(0);
    expect(p!.name).toBe('My screenshots');
  });
});

describe('normalizeProject hardening', () => {
  const deviceLayer = { id: 'd1', type: 'device', cx: 0.5, cy: 0.5, rotation: 0, frameId: 'iphone-67', screenshotSrc: null, heightFrac: 0.82, tilt: 0 };

  it('drops layers that are malformed or have an unknown type', () => {
    const dirty = { id: 's', name: 'S', background: { type: 'solid', color: '#000' }, layers: [deviceLayer, null, { type: 'mystery' }, { id: 'x' }, 'nope'] };
    const p = normalizeProject({ scenes: [dirty] });
    expect(p!.scenes[0].layers).toHaveLength(1);
    expect(p!.scenes[0].layers[0].id).toBe('d1');
  });

  it('replaces an invalid background with the default gradient', () => {
    const p = normalizeProject({ scenes: [{ id: 's', name: 'S', layers: [], background: { type: 'bogus' } }] });
    expect(p!.scenes[0].background).toEqual({ type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 });
  });

  it('drops scenes lacking a layers array, and returns null if none survive', () => {
    expect(normalizeProject({ scenes: [{ id: 'x', name: 'no layers' }] })).toBeNull();
    const mixed = normalizeProject({ scenes: [{ id: 'x' }, { id: 's', name: 'S', layers: [], background: { type: 'solid', color: '#fff' } }] });
    expect(mixed!.scenes).toHaveLength(1);
  });

  it('defaults a missing scene id and name', () => {
    const p = normalizeProject({ scenes: [{ layers: [], background: { type: 'solid', color: '#fff' } }] });
    expect(typeof p!.scenes[0].id).toBe('string');
    expect(p!.scenes[0].name).toBe('Screen');
  });
});
