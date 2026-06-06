import { Background, Layer } from '@/lib/model/types';

export interface Template {
  id: string;
  name: string;
  build: () => { background: Background; layers: Layer[] };
}

const uid = () => crypto.randomUUID();

function device(patch: Partial<{ cx: number; cy: number; heightFrac: number; tilt: number; rotation: number; frameId: string }> = {}): Layer {
  return {
    id: uid(),
    type: 'device',
    cx: patch.cx ?? 0.5,
    cy: patch.cy ?? 0.62,
    rotation: patch.rotation ?? 0,
    frameId: patch.frameId ?? 'iphone-67',
    screenshotSrc: null,
    heightFrac: patch.heightFrac ?? 0.7,
    tilt: patch.tilt ?? 0,
  };
}

function text(t: string, patch: Partial<{ cx: number; cy: number; fontSizeFrac: number; fill: string; bold: boolean; italic: boolean; fontFamily: string; rotation: number }> = {}): Layer {
  return {
    id: uid(),
    type: 'text',
    text: t,
    cx: patch.cx ?? 0.5,
    cy: patch.cy ?? 0.1,
    rotation: patch.rotation ?? 0,
    fontFamily: patch.fontFamily ?? 'Poppins',
    fontSizeFrac: patch.fontSizeFrac ?? 0.04,
    fill: patch.fill ?? '#ffffff',
    align: 'center',
    bold: patch.bold ?? true,
    italic: patch.italic ?? false,
  };
}

export const TEMPLATES: Template[] = [
  {
    id: 'spotlight',
    name: 'Spotlight',
    build: () => ({
      background: { type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 },
      layers: [device({ cy: 0.64, heightFrac: 0.74 }), text('Your big idea', { cy: 0.1, fontSizeFrac: 0.044 })],
    }),
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    build: () => ({
      background: { type: 'solid', color: '#f1f5f9' },
      layers: [device({ cy: 0.64, heightFrac: 0.72 }), text('Made for you', { cy: 0.1, fontSizeFrac: 0.04, fill: '#0f172a' })],
    }),
  },
  {
    id: 'sunset',
    name: 'Sunset',
    build: () => ({
      background: { type: 'gradient', from: '#fb7185', to: '#f59e0b', angle: 110 },
      layers: [device({ cy: 0.66, heightFrac: 0.7, tilt: 0.12 }), text('Stand out', { cy: 0.11, fontSizeFrac: 0.046 })],
    }),
  },
  {
    id: 'feature-pair',
    name: 'Feature Pair',
    build: () => ({
      background: { type: 'gradient', from: '#0ea5e9', to: '#6366f1', angle: 160 },
      layers: [
        device({ cy: 0.68, heightFrac: 0.64 }),
        text('Track it all', { cy: 0.09, fontSizeFrac: 0.046 }),
        text('Simple. Fast. Yours.', { cy: 0.155, fontSizeFrac: 0.022, bold: false }),
      ],
    }),
  },
  {
    id: 'bold-type',
    name: 'Bold Type',
    build: () => ({
      background: { type: 'solid', color: '#0f172a' },
      layers: [device({ cy: 0.68, heightFrac: 0.62 }), text('Less is more', { cy: 0.12, fontSizeFrac: 0.048, fontFamily: 'Montserrat' })],
    }),
  },
];
