import { beforeEach, describe, expect, it } from 'vitest';
import { isPristine, useEditorStore } from './editorStore';

const store = () => useEditorStore.getState();

beforeEach(() => {
  store().resetProject();
});

describe('scene operations', () => {
  it('addScene appends a scene, renumbers names, and activates it', () => {
    store().addScene();
    const { project, activeSceneId } = store();
    expect(project.scenes).toHaveLength(2);
    expect(project.scenes.map((s) => s.name)).toEqual(['Screen 1', 'Screen 2']);
    expect(activeSceneId).toBe(project.scenes[1].id);
  });

  it('duplicateScene inserts a copy after the original with fresh ids', () => {
    const original = store().project.scenes[0];
    store().duplicateScene(original.id);
    const { project } = store();
    expect(project.scenes).toHaveLength(2);
    expect(project.scenes[1].id).not.toBe(original.id);
    expect(project.scenes[1].layers[0].id).not.toBe(original.layers[0].id);
  });

  it('deleteScene refuses to remove the last scene', () => {
    const only = store().project.scenes[0];
    store().deleteScene(only.id);
    expect(store().project.scenes).toHaveLength(1);
  });

  it('deleteScene reselects a neighbor when the active scene is removed', () => {
    store().addScene();
    const second = store().project.scenes[1].id;
    store().deleteScene(second);
    expect(store().project.scenes).toHaveLength(1);
    expect(store().activeSceneId).toBe(store().project.scenes[0].id);
  });

  it('reorderScene swaps positions and renumbers', () => {
    store().addScene();
    const firstId = store().project.scenes[0].id;
    store().reorderScene(firstId, 'right');
    const { project } = store();
    expect(project.scenes[1].id).toBe(firstId);
    expect(project.scenes.map((s) => s.name)).toEqual(['Screen 1', 'Screen 2']);
  });
});

describe('layer operations', () => {
  it('addText adds a text layer to the active scene and selects it', () => {
    const before = store().project.scenes[0].layers.length;
    store().addText();
    const scene = store().project.scenes[0];
    expect(scene.layers).toHaveLength(before + 1);
    const added = scene.layers[scene.layers.length - 1];
    expect(added.type).toBe('text');
    expect(store().selectedIds).toEqual([added.id]);
  });

  it('removeSelected removes the selected layers and clears selection', () => {
    store().addText();
    const id = store().selectedIds[0];
    store().removeSelected();
    expect(store().project.scenes[0].layers.find((l) => l.id === id)).toBeUndefined();
    expect(store().selectedIds).toEqual([]);
  });

  it('reorderActiveLayers applies the given draw order', () => {
    store().addText(); // device + text
    const ids = store().project.scenes[0].layers.map((l) => l.id);
    const reversed = [...ids].reverse();
    store().reorderActiveLayers(reversed);
    expect(store().project.scenes[0].layers.map((l) => l.id)).toEqual(reversed);
  });
});

describe('isPristine', () => {
  it('is true for a freshly reset project', () => {
    expect(isPristine(store().project)).toBe(true);
  });

  it('is false once the scene has been edited', () => {
    store().addText();
    expect(isPristine(store().project)).toBe(false);
  });
});
