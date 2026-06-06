'use client';

import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useEditorStore } from '@/lib/store/editorStore';
import { getPreset } from '@/lib/presets/devicePresets';
import { renderSceneToCanvas } from '@/lib/render/renderScene';
import { TEMPLATES } from '@/lib/templates';
import { useEscapeKey } from '@/lib/hooks/useEscapeKey';

export default function TemplatesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const presetId = useEditorStore((s) => s.presetId);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);
  const preset = getPreset(presetId);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const dialogRef = useRef<HTMLDivElement>(null);

  useEscapeKey(open, onClose);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const out: Record<string, string> = {};
      for (const t of TEMPLATES) {
        const { background, layers } = t.build();
        const canvas = await renderSceneToCanvas({ id: t.id, name: t.name, background, layers }, preset, 420 / preset.h);
        if (cancelled) return;
        out[t.id] = canvas.toDataURL('image/png');
        setThumbs((prev) => ({ ...prev, [t.id]: out[t.id] }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, preset]);

  // Move focus into the dialog on open so it's keyboard/screen-reader reachable.
  useEffect(() => {
    if (open) dialogRef.current?.focus();
  }, [open]);

  if (!open) return null;

  // Keep Tab focus within the dialog while it's open.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const f = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm grid place-items-center p-6" onClick={onClose}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Start from a template" onKeyDown={onKeyDown} className="bg-app border border-line rounded-2xl shadow-2xl w-full max-w-3xl p-5 outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Start from a template</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted hover:text-fg hover:bg-panel2 transition" title="Close" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => { applyTemplate(t); onClose(); }} className="group text-left">
              <div className="rounded-xl overflow-hidden ring-1 ring-line group-hover:ring-2 group-hover:ring-brand transition bg-panel2 grid place-items-center" style={{ aspectRatio: `${preset.w} / ${preset.h}` }}>
                {thumbs[t.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- dynamic data-URL thumbnail
                  <img src={thumbs[t.id]} alt={t.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-muted">…</span>
                )}
              </div>
              <p className="mt-2 text-sm text-center text-fg group-hover:text-brand transition">{t.name}</p>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted mt-4 text-center">Applying a template replaces the current screen&apos;s background and layers.</p>
      </div>
    </div>
  );
}
