// Core editor data model. Everything the editor renders and exports serializes
// to these shapes (and, later, to JSON for save/load).
//
// Geometry is stored NORMALIZED (as fractions of the canvas) so a design is
// resolution-independent and survives switching export presets. The canvas's
// pixel size comes from the selected DevicePreset at render/export time.

export type Background =
  | { type: 'solid'; color: string }
  | { type: 'gradient'; from: string; to: string; angle: number }
  | { type: 'image'; src: string; fit: 'cover' | 'contain' };

export interface BaseLayer {
  id: string;
  cx: number; // center x, fraction of canvas width (0..1)
  cy: number; // center y, fraction of canvas height (0..1)
  rotation: number; // degrees
}

export interface DeviceLayer extends BaseLayer {
  type: 'device';
  frameId: string;
  screenshotSrc: string | null;
  heightFrac: number; // device height as a fraction of canvas height
  tilt: number; // skewX factor for a 2D lean (~ -0.4..0.4)
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSizeFrac: number; // font size as a fraction of canvas height
  fill: string;
  align: 'left' | 'center' | 'right'; // line justification for multi-line text
  bold: boolean;
  italic: boolean;
}

export type Layer = DeviceLayer | TextLayer;

export interface Scene {
  id: string;
  name: string;
  background: Background;
  layers: Layer[]; // draw order: index 0 is bottom-most
}

// A project is the unit of save/load. Image sources (screenshots, background
// images) are stored as data URLs so a serialized project is self-contained
// and survives reloads / file import-export.
export interface Project {
  id: string;
  name: string;
  scenes: Scene[];
}

// Geometry of a frame's transparent screen cutout, in the frame's own
// coordinate space (its SVG viewBox). Screenshots are clipped into this rect.
export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
}

export interface FrameSpec {
  id: string;
  name: string;
  category: 'iphone' | 'ipad' | 'android';
  svgUrl: string;
  frameW: number;
  frameH: number;
  screen: ScreenRect;
}

// A store export target with its exact required pixel dimensions.
export interface DevicePreset {
  id: string;
  label: string;
  store: 'ios' | 'play';
  w: number;
  h: number;
}
