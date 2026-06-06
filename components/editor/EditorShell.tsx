'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { FilePlus2, FolderOpen, LayoutTemplate, Moon, Redo2, Save, Sun, Undo2 } from 'lucide-react';
import { isPristine, useEditorStore } from '@/lib/store/editorStore';
import { DEVICE_PRESETS, getPreset } from '@/lib/presets/devicePresets';
import { TextLayer } from '@/lib/model/types';
import { ensureGoogleFonts } from '@/lib/fonts';
import {
  exportProjectFile,
  importProjectFile,
  loadFromLocalStorage,
  saveToLocalStorage,
} from '@/lib/persist/projectIO';
import LayersPanel from './LayersPanel';
import PropertiesPanel from './PropertiesPanel';
import TextToolbar from './TextToolbar';
import FontModal from './FontModal';
import TemplatesModal from './TemplatesModal';

const Canvas = dynamic(() => import('./Canvas'), {
  ssr: false,
  loading: () => <div className="flex-1 grid place-items-center text-sm text-muted">Loading editor…</div>,
});

function HeaderButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel2 hover:brightness-110 text-sm font-medium transition">
      {children}
    </button>
  );
}

function IconBtn({ onClick, disabled, title, children }: { onClick: () => void; disabled?: boolean; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} title={title} aria-label={title} className="w-9 h-9 rounded-lg bg-panel2 hover:brightness-110 grid place-items-center transition disabled:opacity-40 disabled:cursor-not-allowed">
      {children}
    </button>
  );
}

export default function EditorShell() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fontsOpen, setFontsOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');

  const project = useEditorStore((s) => s.project);
  const presetId = useEditorStore((s) => s.presetId);
  const setPreset = useEditorStore((s) => s.setPreset);
  const setProjectName = useEditorStore((s) => s.setProjectName);
  const loadProject = useEditorStore((s) => s.loadProject);
  const resetProject = useEditorStore((s) => s.resetProject);
  const theme = useEditorStore((s) => s.theme);
  const toggleTheme = useEditorStore((s) => s.toggleTheme);

  const canUndo = useStore(useEditorStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useEditorStore.temporal, (s) => s.futureStates.length > 0);
  const undo = () => useEditorStore.temporal.getState().undo();
  const redo = () => useEditorStore.temporal.getState().redo();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('app-screens:theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const saved = loadFromLocalStorage();
    if (saved) loadProject(saved);
    // Clear history so the restored project isn't undoable to the blank default.
    useEditorStore.temporal.getState().clear();
  }, [loadProject]);

  useEffect(() => {
    setSaveState('saving');
    const t = setTimeout(() => {
      setSaveState(saveToLocalStorage(project) ? 'saved' : 'error');
    }, 600);
    return () => clearTimeout(t);
  }, [project]);

  // Warn before leaving if the last autosave failed (localStorage full, etc.):
  // the in-browser copy is stale, so unsaved work would be lost on reload.
  useEffect(() => {
    if (saveState !== 'error') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveState]);

  useEffect(() => {
    const families = project.scenes.flatMap((sc) =>
      sc.layers.filter((l): l is TextLayer => l.type === 'text').map((l) => l.fontFamily),
    );
    ensureGoogleFonts(families);
  }, [project]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      const meta = e.metaKey || e.ctrlKey;
      if (meta && (e.key === 'z' || e.key === 'Z')) {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (meta && (e.key === 'y' || e.key === 'Y')) {
        if (typing) return;
        e.preventDefault();
        redo();
        return;
      }
      if (typing) return;
      const st = useEditorStore.getState();
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.selectedIds.length && !st.editingId) {
        e.preventDefault();
        st.removeSelected();
        return;
      }
      if (e.key.startsWith('Arrow') && st.selectedIds.length && !st.editingId) {
        e.preventDefault();
        const preset = getPreset(st.presetId);
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const scene = st.project.scenes.find((sc) => sc.id === st.activeSceneId);
        if (!scene) return;
        const patches = st.selectedIds
          .map((id) => {
            const l = scene.layers.find((x) => x.id === id);
            return l ? { id, patch: { cx: l.cx + dx / preset.w, cy: l.cy + dy / preset.h } } : null;
          })
          .filter((p): p is { id: string; patch: { cx: number; cy: number } } => p !== null);
        if (patches.length) st.updateLayers(patches);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      loadProject(await importProjectFile(file));
      useEditorStore.temporal.getState().clear();
    } catch {
      alert('Could not read that project file.');
    }
  };

  const onReset = () => {
    if (!isPristine(project) && !window.confirm('Discard the current project and start fresh? This cannot be undone.')) return;
    resetProject();
    useEditorStore.temporal.getState().clear();
    try {
      localStorage.removeItem('app-screens:project');
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-app text-fg">
      <header className="h-14 shrink-0 border-b border-line flex items-center px-4 gap-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-brand grid place-items-center text-white text-xs font-bold">A</span>
          <span className="font-semibold tracking-tight">App Screens</span>
        </div>
        <span className="w-px h-6 bg-line" />
        <input
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
          className="bg-transparent text-sm text-muted hover:text-fg focus:text-fg outline-none focus:bg-panel2 rounded-md px-2 py-1 min-w-0 w-40 transition"
        />
        <span
          className={`text-xs hidden md:inline ${saveState === 'error' ? 'text-amber-500' : 'text-muted'}`}
          title={saveState === 'error' ? 'Autosave failed — your browser storage is likely full. Use Save to download a backup.' : undefined}
        >
          {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Autosave failed — use Save' : 'Saved'}
        </span>
        <span className="w-px h-6 bg-line" />
        <label className="flex items-center gap-2 text-sm">
          <span className="text-xs text-muted hidden sm:inline">Size</span>
          <select value={presetId} onChange={(e) => setPreset(e.target.value)} className="bg-panel2 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-brand/60 text-fg">
            {DEVICE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>

        <div className="ml-auto flex items-center gap-2 text-sm">
          <IconBtn onClick={undo} disabled={!canUndo} title="Undo (⌘Z)"><Undo2 size={16} /></IconBtn>
          <IconBtn onClick={redo} disabled={!canRedo} title="Redo (⇧⌘Z)"><Redo2 size={16} /></IconBtn>
          <span className="w-px h-6 bg-line" />
          <IconBtn onClick={toggleTheme} title="Toggle theme">
            {mounted ? theme === 'dark' ? <Sun size={16} /> : <Moon size={16} /> : <span className="w-4 h-4" />}
          </IconBtn>
          <HeaderButton onClick={() => setTemplatesOpen(true)}><LayoutTemplate size={15} /> Templates</HeaderButton>
          <HeaderButton onClick={onReset}><FilePlus2 size={15} /> New</HeaderButton>
          <HeaderButton onClick={() => fileRef.current?.click()}><FolderOpen size={15} /> Open</HeaderButton>
          <HeaderButton onClick={() => exportProjectFile(project)}><Save size={15} /> Save</HeaderButton>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <aside className="w-72 shrink-0 border-r border-line overflow-y-auto bg-app">
          <LayersPanel />
        </aside>
        <main className="flex-1 min-w-0 bg-canvas">
          <Canvas />
        </main>
        <aside className="w-80 shrink-0 border-l border-line overflow-y-auto bg-app">
          <PropertiesPanel />
        </aside>
      </div>

      <TextToolbar onOpenFonts={() => setFontsOpen(true)} />
      <FontModal open={fontsOpen} onClose={() => setFontsOpen(false)} />
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
    </div>
  );
}
