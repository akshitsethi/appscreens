import { FrameSpec } from '@/lib/model/types';

// Device frames are SVG assets in /public/frames. Each carries its viewBox
// dimensions (frameW/frameH) and the screen cutout rect, so a screenshot can
// be clipped into the screen and the frame overlaid on top.
export const FRAMES: FrameSpec[] = [
  {
    id: 'iphone-67',
    name: 'iPhone 6.7″',
    category: 'iphone',
    svgUrl: '/frames/iphone-67.svg',
    frameW: 412,
    frameH: 856,
    screen: { x: 16, y: 18, w: 380, h: 820, radius: 46 },
  },
  {
    id: 'ipad-129',
    name: 'iPad 12.9″',
    category: 'ipad',
    svgUrl: '/frames/ipad-129.svg',
    frameW: 428,
    frameH: 556,
    screen: { x: 22, y: 22, w: 384, h: 512, radius: 14 },
  },
  {
    id: 'android-phone',
    name: 'Android phone',
    category: 'android',
    svgUrl: '/frames/android-phone.svg',
    frameW: 412,
    frameH: 868,
    screen: { x: 12, y: 12, w: 388, h: 844, radius: 26 },
  },
];

export function getFrame(id: string): FrameSpec {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}
