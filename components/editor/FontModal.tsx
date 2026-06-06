'use client';

import { useEffect, useRef, useState } from 'react';
import { GripVertical, Search, X } from 'lucide-react';
import { useActiveScene, useEditorStore } from '@/lib/store/editorStore';
import { GOOGLE_FONTS, ensureGoogleFonts } from '@/lib/fonts';
import { useDraggable } from '@/lib/hooks/useDraggable';
import { useEscapeKey } from '@/lib/hooks/useEscapeKey';

function FontRow({
  family,
  selected,
  root,
  onPick,
}: {
  family: string;
  selected: boolean;
  root: HTMLElement | null;
  onPick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  // Load the preview font only when the row scrolls into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          ensureGoogleFonts([family]);
          io.disconnect();
        }
      },
      { root, rootMargin: '160px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [family, root]);

  return (
    <button
      ref={ref}
      onClick={onPick}
      style={{ fontFamily: family }}
      className={`w-full text-left px-3 py-2 rounded-lg text-[17px] leading-tight transition-colors ${
        selected ? 'bg-brand/15 ring-1 ring-brand text-fg' : 'hover:bg-panel2 text-fg'
      }`}
    >
      {family}
    </button>
  );
}

export default function FontModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pos, dragHandleProps } = useDraggable({ x: 330, y: 140 });
  const [q, setQ] = useState('');
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const scene = useActiveScene();
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const layer = selectedIds.length === 1 ? scene.layers.find((l) => l.id === selectedIds[0]) : undefined;

  useEscapeKey(open, onClose);

  if (!open || !layer || layer.type !== 'text') return null;

  const list = GOOGLE_FONTS.filter((f) => f.toLowerCase().includes(q.toLowerCase()));

  return (
    <div
      style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 60 }}
      className="w-80 bg-panel border border-line rounded-2xl shadow-2xl text-sm overflow-hidden"
    >
      <div {...dragHandleProps} className="flex items-center gap-2 px-3 py-2.5 border-b border-line select-none">
        <GripVertical size={15} className="text-muted" />
        <span className="font-semibold text-fg flex-1">Fonts</span>
        <button onClick={onClose} className="p-1 rounded-md text-muted hover:text-fg hover:bg-panel2" title="Close" aria-label="Close">
          <X size={16} />
        </button>
      </div>
      <div className="p-3">
        <div className="relative mb-2">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search fonts…"
            className="w-full bg-panel2 rounded-lg pl-8 pr-2 py-2 outline-none focus:ring-2 focus:ring-brand/60 text-fg placeholder:text-muted"
          />
        </div>
        <div ref={setRoot} data-fontlist className="max-h-[60vh] overflow-y-auto pr-1 space-y-0.5">
          {list.map((f) => (
            <FontRow key={f} family={f} selected={layer.fontFamily === f} root={root} onPick={() => updateLayer(layer.id, { fontFamily: f })} />
          ))}
          {!list.length && <p className="text-muted px-2 py-6 text-center">No fonts match “{q}”.</p>}
        </div>
      </div>
    </div>
  );
}
