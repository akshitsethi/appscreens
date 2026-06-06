import { create } from 'zustand';
import { temporal } from 'zundo';
import { Background, DeviceLayer, Layer, Project, Scene, SCHEMA_VERSION, TextLayer } from '@/lib/model/types';
import { uid } from '@/lib/util/id';
import { Template } from '@/lib/templates';

function newDevice(): DeviceLayer {
  return { id: uid(), type: 'device', cx: 0.5, cy: 0.5, rotation: 0, frameId: 'iphone-67', screenshotSrc: null, heightFrac: 0.82, tilt: 0 };
}

function newText(): TextLayer {
  return {
    id: uid(),
    type: 'text',
    cx: 0.5,
    cy: 0.12,
    rotation: 0,
    text: 'Your text here',
    fontFamily: 'Poppins',
    fontSizeFrac: 0.032,
    fill: '#ffffff',
    align: 'center',
    bold: true,
    italic: false,
  };
}

function newScene(name: string): Scene {
  return { id: uid(), name, background: { type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 }, layers: [newDevice()] };
}

function cloneScene(scene: Scene): Scene {
  return { ...scene, id: uid(), layers: scene.layers.map((l) => ({ ...l, id: uid() })) };
}

function renumber(scenes: Scene[]): Scene[] {
  return scenes.map((sc, i) => (sc.name === `Screen ${i + 1}` ? sc : { ...sc, name: `Screen ${i + 1}` }));
}

function freshProject(): Project {
  return { schemaVersion: SCHEMA_VERSION, id: uid(), name: 'My screenshots', scenes: [newScene('Screen 1')] };
}

const initialScene: Scene = {
  id: 'scene-1',
  name: 'Screen 1',
  background: { type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 },
  layers: [{ ...newDevice(), id: 'device-1' }],
};
const initialProject: Project = { schemaVersion: SCHEMA_VERSION, id: 'project-1', name: 'My screenshots', scenes: [initialScene] };

interface LayerPatch {
  id: string;
  patch: Partial<Layer>;
}

interface EditorState {
  project: Project;
  activeSceneId: string;
  presetId: string;
  exportPresetId: string;
  selectedIds: string[];
  editingId: string | null;
  theme: 'dark' | 'light';

  toggleTheme: () => void;

  setActiveScene: (id: string) => void;
  addScene: () => void;
  duplicateScene: (id: string) => void;
  deleteScene: (id: string) => void;
  reorderScene: (id: string, dir: 'left' | 'right') => void;

  setPreset: (id: string) => void;
  setExportPreset: (id: string) => void;
  setBackground: (bg: Background) => void;
  addText: () => void;
  addDevice: () => void;
  select: (id: string | null) => void;
  toggleSelect: (id: string) => void;
  setSelection: (ids: string[]) => void;
  setEditing: (id: string | null) => void;
  applyTemplate: (tpl: Template) => void;

  updateLayer: (id: string, patch: Partial<Layer>) => void;
  updateLayers: (patches: LayerPatch[]) => void;
  removeLayer: (id: string) => void;
  removeSelected: () => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (id: string, dir: 'up' | 'down') => void;
  reorderActiveLayers: (orderedIds: string[]) => void;

  setProjectName: (name: string) => void;
  loadProject: (p: Project) => void;
  resetProject: () => void;
}

function mapActiveScene(s: EditorState, fn: (scene: Scene) => Scene): Partial<EditorState> {
  return { project: { ...s.project, scenes: s.project.scenes.map((sc) => (sc.id === s.activeSceneId ? fn(sc) : sc)) } };
}

function mapSceneWithLayer(s: EditorState, layerId: string, fn: (scene: Scene) => Scene): Partial<EditorState> {
  return { project: { ...s.project, scenes: s.project.scenes.map((sc) => (sc.layers.some((l) => l.id === layerId) ? fn(sc) : sc)) } };
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set) => ({
      project: initialProject,
      activeSceneId: initialScene.id,
      presetId: 'ios-6.7',
      exportPresetId: 'ios-6.7',
      selectedIds: [],
      editingId: null,
      theme:
        typeof localStorage !== 'undefined' && localStorage.getItem('app-screens:theme') === 'light' ? 'light' : 'dark',

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),

      setActiveScene: (id) => set({ activeSceneId: id, selectedIds: [], editingId: null }),

      addScene: () =>
        set((s) => {
          const scene = newScene(`Screen ${s.project.scenes.length + 1}`);
          return { project: { ...s.project, scenes: renumber([...s.project.scenes, scene]) }, activeSceneId: scene.id, selectedIds: [], editingId: null };
        }),

      duplicateScene: (id) =>
        set((s) => {
          const idx = s.project.scenes.findIndex((sc) => sc.id === id);
          if (idx < 0) return s;
          const copy = cloneScene(s.project.scenes[idx]);
          const scenes = [...s.project.scenes];
          scenes.splice(idx + 1, 0, copy);
          return { project: { ...s.project, scenes: renumber(scenes) }, activeSceneId: copy.id, selectedIds: [], editingId: null };
        }),

      deleteScene: (id) =>
        set((s) => {
          if (s.project.scenes.length <= 1) return s;
          const idx = s.project.scenes.findIndex((sc) => sc.id === id);
          const scenes = s.project.scenes.filter((sc) => sc.id !== id);
          const activeSceneId = s.activeSceneId === id ? scenes[Math.max(0, idx - 1)].id : s.activeSceneId;
          return { project: { ...s.project, scenes: renumber(scenes) }, activeSceneId, selectedIds: [], editingId: null };
        }),

      reorderScene: (id, dir) =>
        set((s) => {
          const scenes = [...s.project.scenes];
          const i = scenes.findIndex((sc) => sc.id === id);
          const j = dir === 'left' ? i - 1 : i + 1;
          if (i < 0 || j < 0 || j >= scenes.length) return s;
          [scenes[i], scenes[j]] = [scenes[j], scenes[i]];
          return { project: { ...s.project, scenes: renumber(scenes) } };
        }),

      setPreset: (id) => set({ presetId: id }),
      setExportPreset: (id) => set({ exportPresetId: id }),
      setBackground: (bg) => set((s) => mapActiveScene(s, (sc) => ({ ...sc, background: bg }))),

      addText: () =>
        set((s) => {
          const layer = newText();
          return { ...mapActiveScene(s, (sc) => ({ ...sc, layers: [...sc.layers, layer] })), selectedIds: [layer.id], editingId: null };
        }),

      addDevice: () =>
        set((s) => {
          const layer = newDevice();
          return { ...mapActiveScene(s, (sc) => ({ ...sc, layers: [...sc.layers, layer] })), selectedIds: [layer.id], editingId: null };
        }),

      select: (id) => set((s) => ({ selectedIds: id ? [id] : [], editingId: id && s.editingId === id ? s.editingId : null })),
      toggleSelect: (id) =>
        set((s) => ({ selectedIds: s.selectedIds.includes(id) ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id], editingId: null })),
      setSelection: (ids) => set({ selectedIds: ids, editingId: null }),
      setEditing: (id) => set({ editingId: id }),

      applyTemplate: (tpl) =>
        set((s) => {
          const { background, layers } = tpl.build();
          return { ...mapActiveScene(s, (sc) => ({ ...sc, background, layers })), selectedIds: [], editingId: null };
        }),

      updateLayer: (id, patch) =>
        set((s) => mapSceneWithLayer(s, id, (sc) => ({ ...sc, layers: sc.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)) }))),

      updateLayers: (patches) =>
        set((s) =>
          mapActiveScene(s, (sc) => ({
            ...sc,
            layers: sc.layers.map((l) => {
              const p = patches.find((x) => x.id === l.id);
              return p ? ({ ...l, ...p.patch } as Layer) : l;
            }),
          })),
        ),

      removeLayer: (id) =>
        set((s) => ({
          ...mapSceneWithLayer(s, id, (sc) => ({ ...sc, layers: sc.layers.filter((l) => l.id !== id) })),
          selectedIds: s.selectedIds.filter((x) => x !== id),
          editingId: s.editingId === id ? null : s.editingId,
        })),

      removeSelected: () =>
        set((s) => ({
          ...mapActiveScene(s, (sc) => ({ ...sc, layers: sc.layers.filter((l) => !s.selectedIds.includes(l.id)) })),
          selectedIds: [],
          editingId: null,
        })),

      duplicateLayer: (id) =>
        set((s) => {
          let createdId: string | null = null;
          const next = mapSceneWithLayer(s, id, (sc) => {
            const idx = sc.layers.findIndex((l) => l.id === id);
            if (idx < 0) return sc;
            const src = sc.layers[idx];
            const copy = { ...src, id: uid(), cx: Math.min(0.97, src.cx + 0.03), cy: Math.min(0.97, src.cy + 0.03) } as Layer;
            createdId = copy.id;
            const layers = [...sc.layers];
            layers.splice(idx + 1, 0, copy);
            return { ...sc, layers };
          });
          return { ...next, selectedIds: createdId ? [createdId] : s.selectedIds, editingId: null };
        }),

      moveLayer: (id, dir) =>
        set((s) =>
          mapSceneWithLayer(s, id, (sc) => {
            const layers = [...sc.layers];
            const i = layers.findIndex((l) => l.id === id);
            const j = dir === 'up' ? i + 1 : i - 1;
            if (j < 0 || j >= layers.length) return sc;
            [layers[i], layers[j]] = [layers[j], layers[i]];
            return { ...sc, layers };
          }),
        ),

      reorderActiveLayers: (orderedIds) =>
        set((s) =>
          mapActiveScene(s, (sc) => ({ ...sc, layers: orderedIds.map((id) => sc.layers.find((l) => l.id === id)).filter(Boolean) as Layer[] })),
        ),

      setProjectName: (name) => set((s) => ({ project: { ...s.project, name } })),
      loadProject: (p) => set({ project: p, activeSceneId: p.scenes[0]?.id ?? '', selectedIds: [], editingId: null }),
      resetProject: () =>
        set(() => {
          const p = freshProject();
          return { project: p, activeSceneId: p.scenes[0].id, selectedIds: [], editingId: null, presetId: 'ios-6.7', exportPresetId: 'ios-6.7' };
        }),
    }),
    {
      limit: 60,
      partialize: (state) => ({ project: state.project }),
      equality: (a, b) => a.project === b.project,
      handleSet: (handleSet) => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let earliest: unknown;
        let hasEarliest = false;
        const record = handleSet as (...args: unknown[]) => void;
        const wrapped = (state: unknown) => {
          if (!hasEarliest) {
            earliest = state;
            hasEarliest = true;
          }
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            record(earliest);
            hasEarliest = false;
            timer = null;
          }, 350);
        };
        return wrapped as typeof handleSet;
      },
    },
  ),
);

export const useActiveScene = (): Scene =>
  useEditorStore((s) => s.project.scenes.find((sc) => sc.id === s.activeSceneId) ?? s.project.scenes[0]);

export function isPristine(p: Project): boolean {
  if (p.scenes.length !== 1) return false;
  const sc = p.scenes[0];
  if (sc.layers.length !== 1) return false;
  const l = sc.layers[0];
  if (l.type !== 'device' || l.screenshotSrc) return false;
  const bg = sc.background;
  return bg.type === 'gradient' && bg.from === '#6366f1' && bg.to === '#a855f7' && bg.angle === 135;
}
