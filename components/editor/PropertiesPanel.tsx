'use client';

import { useState } from 'react';
import { Download, FileArchive, RotateCw, Scaling, Sparkles } from 'lucide-react';
import { useActiveScene, useEditorStore } from '@/lib/store/editorStore';
import { DEVICE_PRESETS, getPreset } from '@/lib/presets/devicePresets';
import { FRAMES } from '@/lib/frames/catalog';
import { exportScenePng } from '@/lib/export/exportPng';
import { exportZip } from '@/lib/export/zipExport';
import { fileToDataUrl } from '@/lib/persist/projectIO';
import { DeviceLayer, Layer } from '@/lib/model/types';

const Label = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted">{children}</h2>
);

const selectCls = 'w-full bg-panel2 rounded-lg px-2.5 py-2 outline-none focus:ring-2 focus:ring-brand/60 text-fg';

function Slider({
  label,
  icon,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  icon?: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-1.5">{icon}{label}</span>
        <span className="tabular-nums text-fg">{display}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
    </label>
  );
}

function PositionControls({ layer }: { layer: Layer }) {
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const preset = getPreset(useEditorStore((s) => s.presetId));
  const x = Math.round(layer.cx * preset.w);
  const y = Math.round(layer.cy * preset.h);
  const field = 'w-full bg-panel2 rounded-lg pl-6 pr-2 py-1.5 outline-none focus:ring-2 focus:ring-brand/60 text-fg tabular-nums';
  return (
    <section className="space-y-2">
      <Label>Position</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted">X</span>
          <input type="number" value={x} onChange={(e) => updateLayer(layer.id, { cx: Number(e.target.value) / preset.w })} className={field} />
        </div>
        <div className="relative flex-1">
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted">Y</span>
          <input type="number" value={y} onChange={(e) => updateLayer(layer.id, { cy: Number(e.target.value) / preset.h })} className={field} />
        </div>
      </div>
    </section>
  );
}

function DeviceControls({ layer }: { layer: DeviceLayer }) {
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const set = (patch: Partial<DeviceLayer>) => updateLayer(layer.id, patch);
  const onShot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) set({ screenshotSrc: await fileToDataUrl(file) });
  };
  return (
    <section className="space-y-3">
      <Label>Device</Label>
      <label className="block w-full text-center text-sm font-medium bg-panel2 hover:brightness-110 rounded-lg py-2 cursor-pointer transition">
        {layer.screenshotSrc ? 'Replace screenshot' : 'Upload screenshot'}
        <input type="file" accept="image/*" className="hidden" onChange={onShot} />
      </label>
      {layer.screenshotSrc && (
        <button onClick={() => set({ screenshotSrc: null })} className="text-xs text-muted hover:text-fg">Remove screenshot</button>
      )}
      <select value={layer.frameId} onChange={(e) => set({ frameId: e.target.value })} className={selectCls}>
        {FRAMES.map((f) => (
          <option key={f.id} value={f.id}>{f.name}</option>
        ))}
      </select>
      <Slider label="Size" icon={<Scaling size={13} />} min={0.2} max={1.3} step={0.01} value={layer.heightFrac} display={`${Math.round(layer.heightFrac * 100)}%`} onChange={(v) => set({ heightFrac: v })} />
      <Slider label="Rotate" icon={<RotateCw size={13} />} min={-180} max={180} step={1} value={layer.rotation} display={`${Math.round(layer.rotation)}°`} onChange={(v) => set({ rotation: v })} />
      <Slider label="Tilt" min={-0.4} max={0.4} step={0.01} value={layer.tilt} display={`${Math.round(layer.tilt * 100)}`} onChange={(v) => set({ tilt: v })} />
      <p className="text-xs text-muted">Tip: drag, resize, and rotate directly on the screen.</p>
      <button onClick={() => removeLayer(layer.id)} className="w-full text-sm text-red-400 hover:text-red-300 border border-line rounded-lg py-1.5 transition">
        Delete device
      </button>
    </section>
  );
}

function Swatch({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`flex-1 px-2 py-1.5 rounded-lg text-sm transition ${active ? 'bg-brand text-white' : 'bg-panel2 hover:brightness-110 text-fg'}`}>
      {children}
    </button>
  );
}

function BackgroundControls() {
  const bg = useActiveScene().background;
  const setBackground = useEditorStore((s) => s.setBackground);
  const onBgImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setBackground({ type: 'image', src: await fileToDataUrl(file), fit: 'cover' });
  };
  return (
    <section className="space-y-3">
      <Label>Background</Label>
      <div className="flex gap-2">
        <Swatch active={bg.type === 'solid'} onClick={() => setBackground({ type: 'solid', color: bg.type === 'solid' ? bg.color : '#6366f1' })}>Solid</Swatch>
        <Swatch active={bg.type === 'gradient'} onClick={() => setBackground(bg.type === 'gradient' ? bg : { type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 })}>Gradient</Swatch>
        <label className={`flex-1 px-2 py-1.5 rounded-lg text-sm text-center cursor-pointer transition ${bg.type === 'image' ? 'bg-brand text-white' : 'bg-panel2 hover:brightness-110 text-fg'}`}>
          Image
          <input type="file" accept="image/*" className="hidden" onChange={onBgImage} />
        </label>
      </div>
      {bg.type === 'solid' && (
        <label className="flex items-center justify-between text-sm">
          <span className="text-muted">Color</span>
          <input type="color" value={bg.color} onChange={(e) => setBackground({ type: 'solid', color: e.target.value })} className="w-9 h-9 rounded cursor-pointer bg-transparent" />
        </label>
      )}
      {bg.type === 'gradient' && (
        <div className="space-y-2.5">
          <label className="flex items-center justify-between text-sm">
            <span className="text-muted">From</span>
            <input type="color" value={bg.from} onChange={(e) => setBackground({ ...bg, from: e.target.value })} className="w-9 h-9 rounded cursor-pointer bg-transparent" />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span className="text-muted">To</span>
            <input type="color" value={bg.to} onChange={(e) => setBackground({ ...bg, to: e.target.value })} className="w-9 h-9 rounded cursor-pointer bg-transparent" />
          </label>
          <Slider label="Angle" min={0} max={360} step={1} value={bg.angle} display={`${bg.angle}°`} onChange={(v) => setBackground({ ...bg, angle: v })} />
        </div>
      )}
      {bg.type === 'image' && (
        <label className="block space-y-1.5 text-sm">
          <span className="text-muted text-xs">Fit</span>
          <select value={bg.fit} onChange={(e) => setBackground({ ...bg, fit: e.target.value as 'cover' | 'contain' })} className={selectCls}>
            <option value="cover">Cover</option>
            <option value="contain">Contain</option>
          </select>
        </label>
      )}
    </section>
  );
}

function ExportControls() {
  const project = useEditorStore((s) => s.project);
  const activeScene = useActiveScene();
  const presetId = useEditorStore((s) => s.presetId);
  const exportPresetId = useEditorStore((s) => s.exportPresetId);
  const setExportPreset = useEditorStore((s) => s.setExportPreset);
  const previewPreset = getPreset(presetId);
  const [busy, setBusy] = useState<string | null>(null);
  const [pngBusy, setPngBusy] = useState(false);

  const onZip = async () => {
    setBusy('Rendering…');
    try {
      await exportZip(project, exportPresetId, (done, total) => setBusy(`Rendering ${done}/${total}…`));
    } catch (err) {
      console.error(err);
      alert('Export failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const onPng = async () => {
    setPngBusy(true);
    try {
      await exportScenePng(activeScene, previewPreset);
    } catch (err) {
      console.error(err);
      alert('Could not export this screen. Please try again.');
    } finally {
      setPngBusy(false);
    }
  };

  return (
    <section className="space-y-3">
      <Label>Export</Label>
      <button onClick={onPng} disabled={pngBusy} className="w-full flex items-center justify-center gap-2 bg-panel2 hover:brightness-110 disabled:opacity-50 rounded-lg py-2 text-sm font-medium transition">
        <Download size={15} /> {pngBusy ? 'Exporting…' : `This screen · ${previewPreset.w}×${previewPreset.h}`}
      </button>
      <label className="block space-y-1.5">
        <span className="text-xs text-muted">ZIP export size</span>
        <select value={exportPresetId} onChange={(e) => setExportPreset(e.target.value)} className={selectCls}>
          {DEVICE_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </label>
      <button onClick={onZip} disabled={!!busy} className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg py-2.5 text-sm font-semibold transition">
        <FileArchive size={15} />
        {busy ?? `Export all ${project.scenes.length} screen${project.scenes.length === 1 ? '' : 's'}`}
      </button>
    </section>
  );
}

export default function PropertiesPanel() {
  const scene = useActiveScene();
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const selected = selectedIds.length === 1 ? scene.layers.find((l) => l.id === selectedIds[0]) : undefined;
  const multi = selectedIds.length > 1;

  return (
    <div className="p-4 space-y-6 text-sm">
      {!selectedIds.length && <p className="text-xs text-muted">Select a layer to edit it, or change the background and export below.</p>}
      {multi && (
        <p className="flex items-start gap-2 text-xs text-muted bg-panel2/60 rounded-lg p-3">
          <Sparkles size={14} className="mt-0.5 shrink-0 text-brand" />
          {selectedIds.length} layers selected — drag on the canvas or use arrow keys to move them together.
        </p>
      )}

      {selected?.type === 'device' && <DeviceControls layer={selected} />}
      {selected && <PositionControls layer={selected} />}
      {selected?.type === 'text' && (
        <p className="flex items-start gap-2 text-xs text-muted bg-panel2/60 rounded-lg p-3">
          <Sparkles size={14} className="mt-0.5 shrink-0 text-brand" />
          Text formatting is in the floating toolbar. Double-click the text to edit it.
        </p>
      )}

      <BackgroundControls />
      <ExportControls />
    </div>
  );
}
