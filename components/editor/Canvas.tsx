'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Stage,
  Layer as KLayer,
  Rect,
  Group,
  Image as KImage,
  Text as KText,
  Transformer,
} from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from 'lucide-react';
import { useEditorStore } from '@/lib/store/editorStore';
import { getPreset } from '@/lib/presets/devicePresets';
import { getFrame } from '@/lib/frames/catalog';
import { Background, DeviceLayer, DevicePreset, FrameSpec, Layer, Scene, TextLayer } from '@/lib/model/types';
import { fitRect, gradientPoints, roundRectPath } from '@/lib/render/geometry';
import { renderSceneToCanvas } from '@/lib/render/renderScene';

type KEvt = Konva.KonvaEventObject<MouseEvent | TouchEvent>;

function BgImage({ src, fit, w, h }: { src: string; fit: 'cover' | 'contain'; w: number; h: number }) {
  const [img] = useImage(src, 'anonymous');
  if (!img) return null;
  const r = fitRect(0, 0, w, h, img.width, img.height, fit);
  return <KImage image={img} x={r.x} y={r.y} width={r.w} height={r.h} listening={false} />;
}

function BackgroundNode({ bg, w, h }: { bg: Background; w: number; h: number }) {
  if (bg.type === 'solid') return <Rect x={0} y={0} width={w} height={h} fill={bg.color} listening={false} />;
  if (bg.type === 'gradient') {
    const { start, end } = gradientPoints(w, h, bg.angle);
    return (
      <Rect x={0} y={0} width={w} height={h} fillLinearGradientStartPoint={start} fillLinearGradientEndPoint={end} fillLinearGradientColorStops={[0, bg.from, 1, bg.to]} listening={false} />
    );
  }
  return (
    <>
      <Rect x={0} y={0} width={w} height={h} fill="#000000" listening={false} />
      <BgImage src={bg.src} fit={bg.fit} w={w} h={h} />
    </>
  );
}

interface NodeHandlers {
  onSelect: (e: KEvt) => void;
  onDragStart: () => void;
  onDragMove: (node: Konva.Node) => void;
  onDragEnd: () => void;
  onTransform: (patch: Partial<Layer>) => void;
}

function DeviceNode({ layer, frame, W, H, onSelect, onDragStart, onDragMove, onDragEnd, onTransform }: { layer: DeviceLayer; frame: FrameSpec; W: number; H: number } & NodeHandlers) {
  const [frameImg] = useImage(frame.svgUrl);
  const [shot] = useImage(layer.screenshotSrc ?? '', 'anonymous');
  const groupScale = (layer.heightFrac * H) / frame.frameH;
  const sc = frame.screen;
  const cover = shot ? fitRect(sc.x, sc.y, sc.w, sc.h, shot.width, shot.height, 'cover') : null;

  return (
    <Group
      id={layer.id}
      name="layer"
      x={layer.cx * W}
      y={layer.cy * H}
      offsetX={frame.frameW / 2}
      offsetY={frame.frameH / 2}
      scaleX={groupScale}
      scaleY={groupScale}
      rotation={layer.rotation}
      skewX={layer.tilt}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onDragStart}
      onDragMove={(e) => onDragMove(e.target)}
      onDragEnd={onDragEnd}
      onTransformEnd={(e) => {
        const n = e.target;
        onTransform({ cx: n.x() / W, cy: n.y() / H, heightFrac: (n.scaleY() * frame.frameH) / H, rotation: n.rotation() });
      }}
    >
      <Group clipFunc={(ctx) => roundRectPath(ctx, sc.x, sc.y, sc.w, sc.h, sc.radius)}>
        {cover && shot ? (
          <KImage image={shot} x={cover.x} y={cover.y} width={cover.w} height={cover.h} />
        ) : (
          <>
            <Rect x={sc.x} y={sc.y} width={sc.w} height={sc.h} fill="#e5e7eb" />
            <KText text="Upload a screenshot" x={sc.x} y={sc.y + sc.h / 2 - 16} width={sc.w} align="center" fontSize={28} fill="#9ca3af" />
          </>
        )}
      </Group>
      {frameImg && <KImage image={frameImg} x={0} y={0} width={frame.frameW} height={frame.frameH} />}
    </Group>
  );
}

function TextNode({ layer, W, H, editing, onSelect, onEdit, onDragStart, onDragMove, onDragEnd, onTransform }: { layer: TextLayer; W: number; H: number; editing: boolean; onEdit: () => void } & NodeHandlers) {
  const ref = useRef<Konva.Text>(null);
  const fontSizePx = layer.fontSizeFrac * H;
  const fontStyle = `${layer.bold ? 'bold' : ''} ${layer.italic ? 'italic' : ''}`.trim() || 'normal';

  // Hug the text, but wrap once it would exceed the screen width; keep the
  // pivot centered on the resulting box.
  useEffect(() => {
    const n = ref.current;
    if (!n) return;
    const maxW = W * 0.92;
    n.setAttr('width', undefined);
    if (n.width() > maxW) n.width(maxW);
    n.offsetX(n.width() / 2);
    n.offsetY(n.height() / 2);
    n.getLayer()?.batchDraw();
  }, [layer.text, fontSizePx, fontStyle, layer.fontFamily, layer.align, W]);

  return (
    <KText
      ref={ref}
      id={layer.id}
      name="layer"
      visible={!editing}
      listening={!editing}
      text={layer.text}
      x={layer.cx * W}
      y={layer.cy * H}
      fontSize={fontSizePx}
      fontFamily={layer.fontFamily}
      fontStyle={fontStyle}
      fill={layer.fill}
      align={layer.align}
      rotation={layer.rotation}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={onEdit}
      onDblTap={onEdit}
      onDragStart={onDragStart}
      onDragMove={(e) => onDragMove(e.target)}
      onDragEnd={onDragEnd}
      onTransformEnd={(e) => {
        const n = e.target as Konva.Text;
        const newFs = n.fontSize() * Math.max(n.scaleX(), n.scaleY());
        n.scaleX(1);
        n.scaleY(1);
        onTransform({ cx: n.x() / W, cy: n.y() / H, fontSizeFrac: newFs / H, rotation: n.rotation() });
      }}
    />
  );
}

function InlineTextEditor({ layer, W, H, onChange, onDone }: { layer: TextLayer; W: number; H: number; onChange: (patch: Partial<TextLayer>) => void; onDone: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const resize = (el: HTMLTextAreaElement) => {
    const maxW = W * 0.92;
    el.style.whiteSpace = 'pre';
    el.style.width = '0px';
    el.style.height = '0px';
    const natural = el.scrollWidth + 2;
    if (natural > maxW) {
      el.style.whiteSpace = 'pre-wrap';
      el.style.width = maxW + 'px';
    } else {
      el.style.width = natural + 'px';
    }
    el.style.height = el.scrollHeight + 'px';
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    resize(el);
    el.focus();
    el.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <textarea
      ref={ref}
      value={layer.text}
      onChange={(e) => {
        onChange({ text: e.target.value });
        resize(e.currentTarget);
      }}
      onBlur={onDone}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onDone();
        }
      }}
      style={{
        position: 'absolute',
        left: layer.cx * W,
        top: layer.cy * H,
        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
        transformOrigin: 'center center',
        fontSize: layer.fontSizeFrac * H,
        fontFamily: layer.fontFamily,
        fontWeight: layer.bold ? 700 : 400,
        fontStyle: layer.italic ? 'italic' : 'normal',
        color: layer.fill,
        textAlign: layer.align,
        lineHeight: 1,
        background: 'transparent',
        border: 'none',
        outline: '2px dashed rgba(99,102,241,0.9)',
        resize: 'none',
        overflow: 'hidden',
        padding: 0,
        margin: 0,
        boxSizing: 'content-box',
      }}
    />
  );
}

// Render inactive-scene thumbnails one at a time. Each offscreen render briefly
// allocates a full-resolution Konva stage, so generating every thumbnail at once
// (e.g. on first load with many screens) would spike memory; a serial queue
// keeps the peak at roughly one stage.
let thumbQueue: Promise<unknown> = Promise.resolve();
function enqueueThumb<T>(task: () => Promise<T>): Promise<T> {
  const run = thumbQueue.then(task, task);
  thumbQueue = run.catch(() => {});
  return run;
}

// Shared chrome around a scene in the filmstrip: the name chip, hover controls
// (reorder / duplicate / delete), and the framed preview box. Used by both the
// live active scene and the static inactive thumbnails.
function SceneFrame({ scene, isActive, total, fit, W, H, children }: { scene: Scene; isActive: boolean; total: number; fit: number; W: number; H: number; children: ReactNode }) {
  const setActiveScene = useEditorStore((s) => s.setActiveScene);
  const duplicateScene = useEditorStore((s) => s.duplicateScene);
  const deleteScene = useEditorStore((s) => s.deleteScene);
  const reorderScene = useEditorStore((s) => s.reorderScene);
  const activate = () => {
    if (!isActive) setActiveScene(scene.id);
  };

  return (
    <div className="group shrink-0 flex flex-col items-center gap-2" onMouseDown={activate}>
      <div className="flex items-center gap-1 h-6">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full transition ${isActive ? 'bg-brand text-white shadow-sm' : 'text-muted'}`}>{scene.name}</span>
        <div className="opacity-0 group-hover:opacity-100 flex items-center text-muted transition">
          <button onClick={(e) => { e.stopPropagation(); reorderScene(scene.id, 'left'); }} className="p-1 rounded hover:text-fg hover:bg-panel2" title="Move left"><ChevronLeft size={14} /></button>
          <button onClick={(e) => { e.stopPropagation(); reorderScene(scene.id, 'right'); }} className="p-1 rounded hover:text-fg hover:bg-panel2" title="Move right"><ChevronRight size={14} /></button>
          <button onClick={(e) => { e.stopPropagation(); duplicateScene(scene.id); }} className="p-1 rounded hover:text-fg hover:bg-panel2" title="Duplicate screen"><Copy size={13} /></button>
          {total > 1 && (
            <button onClick={(e) => { e.stopPropagation(); deleteScene(scene.id); }} className="p-1 rounded hover:text-red-400 hover:bg-panel2" title="Delete screen"><Trash2 size={13} /></button>
          )}
        </div>
      </div>
      <div className={`rounded-[20px] overflow-hidden transition ${isActive ? 'ring-2 ring-brand shadow-2xl shadow-brand/10' : 'ring-1 ring-line shadow-xl shadow-black/20'}`} style={{ width: W * fit, height: H * fit }}>
        {children}
      </div>
    </div>
  );
}

// Inactive scenes render as a static raster thumbnail instead of a live Konva
// stage, so a project with many screens doesn't mount many full-resolution
// (retina-scaled) canvases at once. While a scene is inactive its content can't
// change (editing requires activating it first), so this regenerates only on
// scene / preset / fit changes.
function SceneThumb({ scene, preset, fit, total }: { scene: Scene; preset: DevicePreset; fit: number; total: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const W = preset.w;
  const H = preset.h;

  useEffect(() => {
    let cancelled = false;
    // Raster at a fixed height and let CSS scale it to the on-screen size, so a
    // thumbnail regenerates only when the scene or preset changes — not on every
    // window resize (which changes `fit`).
    const ratio = Math.min(1, 1440 / preset.h);
    enqueueThumb(() => renderSceneToCanvas(scene, preset, ratio))
      .then((canvas) => {
        if (!cancelled) setUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [scene, preset]);

  return (
    <SceneFrame scene={scene} isActive={false} total={total} fit={fit} W={W} H={H}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- offscreen-rendered data-URL thumbnail
        <img src={url} alt={scene.name} className="w-full h-full" draggable={false} />
      ) : (
        <div className="w-full h-full grid place-items-center bg-panel2 text-xs text-muted">…</div>
      )}
    </SceneFrame>
  );
}

function SceneStage({ scene, preset, fit, isActive, total }: { scene: Scene; preset: DevicePreset; fit: number; isActive: boolean; total: number }) {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editingId = useEditorStore((s) => s.editingId);
  const select = useEditorStore((s) => s.select);
  const toggleSelect = useEditorStore((s) => s.toggleSelect);
  const setSelection = useEditorStore((s) => s.setSelection);
  const setEditing = useEditorStore((s) => s.setEditing);
  const setActiveScene = useEditorStore((s) => s.setActiveScene);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const updateLayers = useEditorStore((s) => s.updateLayers);

  const W = preset.w;
  const H = preset.h;
  const stageRef = useRef<Konva.Stage>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const dragRef = useRef<{ ids: string[]; start: Record<string, { cx: number; cy: number }> } | null>(null);
  const marqueeStart = useRef<{ x: number; y: number } | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; x2: number; y2: number } | null>(null);

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const nodes = editingId ? [] : (selectedIds.map((id) => stage.findOne('#' + id)).filter(Boolean) as Konva.Node[]);
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, editingId, scene, fit]);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;
    document.fonts.ready.then(() => layerRef.current?.batchDraw());
    const handler = () => layerRef.current?.batchDraw();
    document.fonts.addEventListener('loadingdone', handler);
    return () => document.fonts.removeEventListener('loadingdone', handler);
  }, []);

  const activate = () => { if (!isActive) setActiveScene(scene.id); };

  const handleSelect = (id: string) => (e: KEvt) => {
    activate();
    const ne = e.evt as MouseEvent;
    if (ne.shiftKey || ne.metaKey || ne.ctrlKey) toggleSelect(id);
    else select(id);
  };
  const handleDragStart = (id: string) => () => {
    activate();
    const inSel = selectedIds.includes(id);
    const ids = inSel ? selectedIds : [id];
    if (!inSel) select(id);
    const start: Record<string, { cx: number; cy: number }> = {};
    scene.layers.forEach((l) => { if (ids.includes(l.id)) start[l.id] = { cx: l.cx, cy: l.cy }; });
    dragRef.current = { ids, start };
  };
  const handleDragMove = (id: string) => (node: Konva.Node) => {
    const snap = dragRef.current;
    if (!snap || !snap.start[id]) {
      updateLayer(id, { cx: node.x() / W, cy: node.y() / H });
      return;
    }
    const dx = node.x() / W - snap.start[id].cx;
    const dy = node.y() / H - snap.start[id].cy;
    updateLayers(snap.ids.map((lid) => ({ id: lid, patch: { cx: snap.start[lid].cx + dx, cy: snap.start[lid].cy + dy } })));
  };
  const handleDragEnd = () => { dragRef.current = null; };
  const handleEdit = (id: string) => () => { activate(); select(id); setEditing(id); };
  const handleTransform = (id: string) => (patch: Partial<Layer>) => updateLayer(id, patch);

  const onStageMouseDown = (e: KEvt) => {
    if (e.target !== e.target.getStage()) return;
    activate();
    const pos = e.target.getStage()!.getPointerPosition();
    if (!pos) return;
    marqueeStart.current = pos;
    setMarquee({ x: pos.x, y: pos.y, x2: pos.x, y2: pos.y });
  };
  const onStageMouseMove = (e: KEvt) => {
    if (!marqueeStart.current) return;
    const pos = e.target.getStage()!.getPointerPosition();
    if (!pos) return;
    setMarquee({ x: marqueeStart.current.x, y: marqueeStart.current.y, x2: pos.x, y2: pos.y });
  };
  const finalizeMarquee = (stage: Konva.Stage | null) => {
    const m = marquee;
    const started = marqueeStart.current;
    marqueeStart.current = null;
    setMarquee(null);
    if (!m || !started || !stage) return;
    const rx = Math.min(m.x, m.x2);
    const ry = Math.min(m.y, m.y2);
    const rw = Math.abs(m.x2 - m.x);
    const rh = Math.abs(m.y2 - m.y);
    if (rw < 6 && rh < 6) {
      select(null);
      return;
    }
    const hit = scene.layers
      .filter((l) => {
        const node = stage.findOne('#' + l.id);
        if (!node) return false;
        const r = node.getClientRect({ relativeTo: stage });
        return !(r.x > rx + rw || r.x + r.width < rx || r.y > ry + rh || r.y + r.height < ry);
      })
      .map((l) => l.id);
    setSelection(hit);
  };

  const ui = fit > 0 ? 1 / fit : 1;
  const single = selectedIds.length === 1;
  const editingLayer = scene.layers.find((l) => l.id === editingId && l.type === 'text') as TextLayer | undefined;
  const mq = marquee
    ? { x: Math.min(marquee.x, marquee.x2), y: Math.min(marquee.y, marquee.y2), w: Math.abs(marquee.x2 - marquee.x), h: Math.abs(marquee.y2 - marquee.y) }
    : null;

  return (
    <SceneFrame scene={scene} isActive={isActive} total={total} fit={fit} W={W} H={H}>
        <div style={{ position: 'relative', width: W, height: H, transform: `scale(${fit})`, transformOrigin: 'top left' }}>
          <Stage
            ref={stageRef}
            width={W}
            height={H}
            onMouseDown={onStageMouseDown}
            onMouseMove={onStageMouseMove}
            onMouseUp={(e) => finalizeMarquee(e.target.getStage())}
            onMouseLeave={(e) => finalizeMarquee(e.target.getStage())}
            onTouchStart={onStageMouseDown}
            onTouchMove={onStageMouseMove}
            onTouchEnd={(e) => finalizeMarquee(e.target.getStage())}
          >
            <KLayer ref={layerRef}>
              <BackgroundNode bg={scene.background} w={W} h={H} />
              {scene.layers.map((l) =>
                l.type === 'device' ? (
                  <DeviceNode key={l.id} layer={l} frame={getFrame(l.frameId)} W={W} H={H} onSelect={handleSelect(l.id)} onDragStart={handleDragStart(l.id)} onDragMove={handleDragMove(l.id)} onDragEnd={handleDragEnd} onTransform={handleTransform(l.id)} />
                ) : (
                  <TextNode key={l.id} layer={l} W={W} H={H} editing={editingId === l.id} onSelect={handleSelect(l.id)} onEdit={handleEdit(l.id)} onDragStart={handleDragStart(l.id)} onDragMove={handleDragMove(l.id)} onDragEnd={handleDragEnd} onTransform={handleTransform(l.id)} />
                ),
              )}
              {mq && <Rect x={mq.x} y={mq.y} width={mq.w} height={mq.h} fill="rgba(99,102,241,0.12)" stroke="#6366f1" strokeWidth={1.5 * ui} dash={[6 * ui, 4 * ui]} listening={false} />}
              <Transformer
                ref={trRef}
                resizeEnabled={single}
                rotateEnabled={single}
                keepRatio
                rotationSnaps={[0, 90, 180, 270]}
                enabledAnchors={single ? ['top-left', 'top-right', 'bottom-left', 'bottom-right'] : []}
                anchorSize={12 * ui}
                anchorCornerRadius={3 * ui}
                anchorStrokeWidth={2 * ui}
                borderStrokeWidth={2 * ui}
                borderStroke="#6366f1"
                anchorStroke="#6366f1"
                anchorFill="#ffffff"
                rotateAnchorOffset={28 * ui}
                boundBoxFunc={(oldBox, newBox) => (newBox.width < 20 || newBox.height < 20 ? oldBox : newBox)}
              />
            </KLayer>
          </Stage>
          {isActive && editingLayer && <InlineTextEditor layer={editingLayer} W={W} H={H} onChange={(p) => updateLayer(editingLayer.id, p)} onDone={() => setEditing(null)} />}
        </div>
    </SceneFrame>
  );
}

export default function Canvas() {
  const scenes = useEditorStore((s) => s.project.scenes);
  const activeSceneId = useEditorStore((s) => s.activeSceneId);
  const presetId = useEditorStore((s) => s.presetId);
  const addScene = useEditorStore((s) => s.addScene);
  const preset = getPreset(presetId);

  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [availH, setAvailH] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvailH(el.clientHeight));
    ro.observe(el);
    setAvailH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const fit = availH > 0 ? Math.max(0.05, (availH - 36 - 48) / preset.h) : 0;

  useEffect(() => {
    const container = containerRef.current;
    const el = wrapperRefs.current[activeSceneId];
    if (!container || !el) return;
    const c = container.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    if (e.left >= c.left && e.right <= c.right) return;
    const delta = e.left - c.left - (container.clientWidth - e.width) / 2;
    container.scrollBy({ left: delta });
  }, [activeSceneId, fit]);

  return (
    <div ref={containerRef} className="w-full h-full overflow-x-auto overflow-y-hidden">
      <div className="h-full flex items-center gap-4 px-8 w-max">
        {fit > 0 &&
          scenes.map((sc) => (
            <div key={sc.id} ref={(el) => { wrapperRefs.current[sc.id] = el; }}>
              {sc.id === activeSceneId ? (
                <SceneStage scene={sc} preset={preset} fit={fit} isActive total={scenes.length} />
              ) : (
                <SceneThumb scene={sc} preset={preset} fit={fit} total={scenes.length} />
              )}
            </div>
          ))}
        {fit > 0 && (
          <div className="shrink-0 flex flex-col items-center gap-2">
            <span className="h-6" />
            <button onClick={addScene} className="rounded-[20px] border-2 border-dashed border-line hover:border-brand/60 text-muted hover:text-fg flex flex-col items-center justify-center gap-2 transition" style={{ width: preset.w * fit * 0.6, height: preset.h * fit }}>
              <Plus size={28} />
              <span className="text-sm font-medium">Add screen</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
