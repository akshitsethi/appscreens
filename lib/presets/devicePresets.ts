import { DevicePreset } from '@/lib/model/types';

// Exact pixel dimensions required by the App Store / Google Play.
// Extend this list to add more export targets.
export const DEVICE_PRESETS: DevicePreset[] = [
  { id: 'ios-6.7', label: 'iPhone 6.7″ (1290×2796)', store: 'ios', w: 1290, h: 2796 },
  { id: 'ios-6.5', label: 'iPhone 6.5″ (1242×2688)', store: 'ios', w: 1242, h: 2688 },
  { id: 'ios-5.5', label: 'iPhone 5.5″ (1242×2208)', store: 'ios', w: 1242, h: 2208 },
  { id: 'ipad-12.9', label: 'iPad 12.9″ (2048×2732)', store: 'ios', w: 2048, h: 2732 },
  { id: 'play-phone', label: 'Play phone (1080×1920)', store: 'play', w: 1080, h: 1920 },
  { id: 'play-tablet', label: 'Play tablet (1600×2560)', store: 'play', w: 1600, h: 2560 },
];

export function getPreset(id: string): DevicePreset {
  return DEVICE_PRESETS.find((p) => p.id === id) ?? DEVICE_PRESETS[0];
}
