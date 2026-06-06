import Konva from 'konva';
import { DevicePreset, Scene, TextLayer } from '@/lib/model/types';
import { getFrame } from '@/lib/frames/catalog';
import { fitRect, gradientPoints, roundRectPath } from './geometry';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Render a scene to a detached canvas at the preset's pixel size (× pixelRatio).
// This mirrors the live editor (Canvas.tsx) using the same geometry helpers, so
// bulk export and thumbnails match what the user sees. Used off the React tree.
export async function renderSceneToCanvas(
  scene: Scene,
  preset: DevicePreset,
  pixelRatio = 1,
): Promise<HTMLCanvasElement> {
  // Make sure every font this scene uses is actually downloaded before we
  // rasterize. document.fonts.ready only awaits already-pending loads, and
  // drawing text to a canvas never triggers a webfont fetch on its own — so
  // without an explicit load() a freshly-picked or just-loaded family would
  // silently export in a fallback face.
  if (typeof document !== 'undefined' && document.fonts?.load) {
    const specs = new Set(
      scene.layers
        .filter((l): l is TextLayer => l.type === 'text')
        .map((l) => `${l.italic ? 'italic ' : ''}${l.bold ? 700 : 400} 16px "${l.fontFamily}"`),
    );
    await Promise.all(Array.from(specs, (spec) => document.fonts.load(spec).catch(() => [])));
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }

  const W = preset.w;
  const H = preset.h;
  const container = document.createElement('div');
  const stage = new Konva.Stage({ container, width: W, height: H });
  const layer = new Konva.Layer();
  stage.add(layer);

  // Background
  const bg = scene.background;
  if (bg.type === 'solid') {
    layer.add(new Konva.Rect({ x: 0, y: 0, width: W, height: H, fill: bg.color }));
  } else if (bg.type === 'gradient') {
    const { start, end } = gradientPoints(W, H, bg.angle);
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: W,
        height: H,
        fillLinearGradientStartPoint: start,
        fillLinearGradientEndPoint: end,
        fillLinearGradientColorStops: [0, bg.from, 1, bg.to],
      }),
    );
  } else {
    layer.add(new Konva.Rect({ x: 0, y: 0, width: W, height: H, fill: '#000000' }));
    const img = await loadImage(bg.src);
    if (img) {
      const r = fitRect(0, 0, W, H, img.width, img.height, bg.fit);
      layer.add(new Konva.Image({ image: img, x: r.x, y: r.y, width: r.w, height: r.h }));
    }
  }

  // Layers (draw order)
  for (const l of scene.layers) {
    if (l.type === 'device') {
      const frame = getFrame(l.frameId);
      const sc = frame.screen;
      const groupScale = (l.heightFrac * H) / frame.frameH;
      const group = new Konva.Group({
        x: l.cx * W,
        y: l.cy * H,
        offsetX: frame.frameW / 2,
        offsetY: frame.frameH / 2,
        scaleX: groupScale,
        scaleY: groupScale,
        rotation: l.rotation,
        skewX: l.tilt,
      });
      const clip = new Konva.Group({
        clipFunc: (ctx) => roundRectPath(ctx, sc.x, sc.y, sc.w, sc.h, sc.radius),
      });
      const shot = l.screenshotSrc ? await loadImage(l.screenshotSrc) : null;
      if (shot) {
        const r = fitRect(sc.x, sc.y, sc.w, sc.h, shot.width, shot.height, 'cover');
        clip.add(new Konva.Image({ image: shot, x: r.x, y: r.y, width: r.w, height: r.h }));
      } else {
        clip.add(new Konva.Rect({ x: sc.x, y: sc.y, width: sc.w, height: sc.h, fill: '#e5e7eb' }));
      }
      group.add(clip);
      const frameImg = await loadImage(frame.svgUrl);
      if (frameImg) {
        group.add(new Konva.Image({ image: frameImg, x: 0, y: 0, width: frame.frameW, height: frame.frameH }));
      }
      layer.add(group);
    } else {
      const fontSizePx = l.fontSizeFrac * H;
      const fontStyle = `${l.bold ? 'bold' : ''} ${l.italic ? 'italic' : ''}`.trim() || 'normal';
      // Auto-width text: the box hugs the text (no fixed width).
      const t = new Konva.Text({
        text: l.text,
        x: l.cx * W,
        y: l.cy * H,
        fontSize: fontSizePx,
        fontFamily: l.fontFamily,
        fontStyle,
        fill: l.fill,
        align: l.align,
        rotation: l.rotation,
      });
      // Hug the text, but wrap once it would exceed the screen width.
      const maxW = W * 0.92;
      if (t.width() > maxW) t.width(maxW);
      t.offsetX(t.width() / 2);
      t.offsetY(t.height() / 2);
      layer.add(t);
    }
  }

  layer.draw();
  const canvas = stage.toCanvas({ pixelRatio });
  stage.destroy();
  return canvas;
}
