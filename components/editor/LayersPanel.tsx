'use client';

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Copy, GripVertical, Smartphone, Trash2, Type } from 'lucide-react';
import { useActiveScene, useEditorStore } from '@/lib/store/editorStore';
import { getFrame } from '@/lib/frames/catalog';
import { Layer } from '@/lib/model/types';

function layerLabel(l: Layer): string {
  if (l.type === 'device') return getFrame(l.frameId).name;
  return l.text.length > 24 ? l.text.slice(0, 24) + '…' : l.text || 'Text';
}

export default function LayersPanel() {
  const layers = useActiveScene().layers;
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const select = useEditorStore((s) => s.select);
  const toggleSelect = useEditorStore((s) => s.toggleSelect);
  const addText = useEditorStore((s) => s.addText);
  const addDevice = useEditorStore((s) => s.addDevice);
  const moveLayer = useEditorStore((s) => s.moveLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const duplicateLayer = useEditorStore((s) => s.duplicateLayer);
  const reorderActiveLayers = useEditorStore((s) => s.reorderActiveLayers);

  const dragId = useRef<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const display = [...layers].reverse();

  const onDrop = (targetId: string) => {
    const id = dragId.current;
    dragId.current = null;
    setOverId(null);
    if (!id || id === targetId) return;
    const next = [...display];
    const from = next.findIndex((l) => l.id === id);
    const to = next.findIndex((l) => l.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    reorderActiveLayers(next.reverse().map((l) => l.id));
  };

  return (
    <div className="p-3 space-y-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1">Layers</h2>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => addText()} className="flex items-center justify-center gap-1.5 bg-panel2 hover:brightness-110 rounded-lg py-2 text-sm font-medium transition">
          <Type size={15} /> Text
        </button>
        <button onClick={() => addDevice()} className="flex items-center justify-center gap-1.5 bg-panel2 hover:brightness-110 rounded-lg py-2 text-sm font-medium transition">
          <Smartphone size={15} /> Device
        </button>
      </div>

      <ul className="space-y-1">
        {display.map((l) => (
          <li
            key={l.id}
            draggable
            onDragStart={() => { dragId.current = l.id; }}
            onDragOver={(e) => { e.preventDefault(); if (overId !== l.id) setOverId(l.id); }}
            onDragLeave={() => setOverId((cur) => (cur === l.id ? null : cur))}
            onDrop={() => onDrop(l.id)}
            onDragEnd={() => { dragId.current = null; setOverId(null); }}
            onClick={(e) => (e.shiftKey || e.metaKey || e.ctrlKey ? toggleSelect(l.id) : select(l.id))}
            className={`group flex items-center gap-2 rounded-lg pl-1.5 pr-1 py-1.5 text-sm cursor-grab active:cursor-grabbing transition ${
              selectedIds.includes(l.id) ? 'bg-brand/15 ring-1 ring-brand' : 'hover:bg-panel2'
            } ${overId === l.id ? 'shadow-[inset_0_2px_0_0_var(--brand)]' : ''}`}
          >
            <GripVertical size={14} className="text-muted/60 shrink-0" />
            {l.type === 'device' ? <Smartphone size={15} className="text-muted shrink-0" /> : <Type size={15} className="text-muted shrink-0" />}
            <span className="flex-1 truncate text-fg">{layerLabel(l)}</span>
            <div className="flex items-center opacity-0 group-hover:opacity-100 transition">
              <button onClick={(e) => { e.stopPropagation(); moveLayer(l.id, 'up'); }} className="p-1 rounded text-muted hover:text-fg hover:bg-panel" title="Bring forward">
                <ChevronUp size={14} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); moveLayer(l.id, 'down'); }} className="p-1 rounded text-muted hover:text-fg hover:bg-panel" title="Send backward">
                <ChevronDown size={14} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); duplicateLayer(l.id); }} className="p-1 rounded text-muted hover:text-fg hover:bg-panel" title="Duplicate">
                <Copy size={13} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); removeLayer(l.id); }} className="p-1 rounded text-muted hover:text-red-400 hover:bg-panel" title="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
