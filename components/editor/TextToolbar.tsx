'use client';

import { useEffect, useRef, useState } from 'react';
import { HexColorPicker } from 'react-colorful';
import { Bold, ChevronDown, Copy, GripVertical, Italic, RotateCw, Trash2, Type } from 'lucide-react';
import { useActiveScene, useEditorStore } from '@/lib/store/editorStore';
import { getPreset } from '@/lib/presets/devicePresets';
import { useDraggable } from '@/lib/hooks/useDraggable';
import { TextLayer } from '@/lib/model/types';

const SWATCHES = [
  '#ffffff', '#000000', '#1a1a1f', '#6b7280', '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#22c55e', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
];

const Divider = () => <span className="w-px h-6 bg-line mx-1" />;

function IconButton({
  active,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-9 h-9 rounded-lg grid place-items-center transition-colors ${
        active ? 'bg-brand text-white' : 'text-fg hover:bg-panel2'
      }`}
    >
      {children}
    </button>
  );
}

function ColorControl({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} title="Text color" className="w-9 h-9 rounded-lg grid place-items-center text-fg hover:bg-panel2">
        <span className="w-5 h-5 rounded-md border border-line shadow-inner" style={{ background: color }} />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 w-56 bg-panel border border-line rounded-xl shadow-2xl p-3 z-10">
          <HexColorPicker color={color} onChange={onChange} />
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-muted">Hex</span>
            <input
              value={color.toUpperCase()}
              onChange={(e) => {
                const v = e.target.value;
                if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
              }}
              className="flex-1 bg-panel2 rounded px-2 py-1 text-fg outline-none focus:ring-2 focus:ring-brand/60"
            />
          </div>
          <div className="grid grid-cols-8 gap-1.5 mt-3">
            {SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => onChange(c)}
                title={c}
                className="w-full aspect-square rounded-md border border-line"
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TextToolbar({ onOpenFonts }: { onOpenFonts: () => void }) {
  const { pos, dragHandleProps } = useDraggable({ x: 360, y: 64 });
  const scene = useActiveScene();
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const duplicateLayer = useEditorStore((s) => s.duplicateLayer);
  const presetH = getPreset(useEditorStore((s) => s.presetId)).h;

  const layer = selectedIds.length === 1 ? scene.layers.find((l) => l.id === selectedIds[0]) : undefined;
  if (!layer || layer.type !== 'text') return null;

  const set = (p: Partial<TextLayer>) => updateLayer(layer.id, p);

  return (
    <div
      style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 50 }}
      className="bg-panel border border-line rounded-2xl shadow-2xl text-fg select-none"
    >
      <div {...dragHandleProps} className="flex justify-center py-1 text-muted/70">
        <GripVertical size={14} className="rotate-90" />
      </div>
      <div className="px-2 pb-2 space-y-2">
        <div className="flex items-center gap-0.5">
          <button
            onClick={onOpenFonts}
            title="Choose font"
            className="h-9 px-3 rounded-lg bg-panel2 hover:brightness-110 flex items-center gap-1.5 max-w-[150px]"
          >
            <span className="truncate text-sm" style={{ fontFamily: layer.fontFamily }}>{layer.fontFamily}</span>
            <ChevronDown size={14} className="text-muted shrink-0" />
          </button>
          <Divider />
          <IconButton active={layer.bold} title="Bold" onClick={() => set({ bold: !layer.bold })}>
            <Bold size={17} />
          </IconButton>
          <IconButton active={layer.italic} title="Italic" onClick={() => set({ italic: !layer.italic })}>
            <Italic size={17} />
          </IconButton>
          <Divider />
          <ColorControl color={layer.fill} onChange={(c) => set({ fill: c })} />
          <Divider />
          <IconButton title="Duplicate" onClick={() => duplicateLayer(layer.id)}>
            <Copy size={16} />
          </IconButton>
          <IconButton title="Delete (or press Delete)" onClick={() => removeLayer(layer.id)}>
            <Trash2 size={17} />
          </IconButton>
        </div>

        <div className="flex items-center gap-3 px-1 text-xs">
          <div className="flex items-center gap-2 flex-1">
            <Type size={15} className="text-muted shrink-0" />
            <input
              type="range"
              min={0.012}
              max={0.08}
              step={0.001}
              value={layer.fontSizeFrac}
              onChange={(e) => set({ fontSizeFrac: Number(e.target.value) })}
              className="flex-1 min-w-[80px]"
            />
            <span className="text-muted tabular-nums w-8 text-right">{Math.round(layer.fontSizeFrac * presetH)}</span>
          </div>
          <div className="flex items-center gap-2 flex-1">
            <RotateCw size={15} className="text-muted shrink-0" />
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={layer.rotation}
              onChange={(e) => set({ rotation: Number(e.target.value) })}
              className="flex-1 min-w-[80px]"
            />
            <span className="text-muted tabular-nums w-8 text-right">{Math.round(layer.rotation)}°</span>
          </div>
        </div>
      </div>
    </div>
  );
}
