import { saveAs } from 'file-saver';
import { DevicePreset, Scene } from '@/lib/model/types';
import { renderSceneToCanvas } from '@/lib/render/renderScene';

const slug = (s: string) => s.trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '').toLowerCase() || 'screenshot';

// Single-screen export via the shared offscreen renderer (pixel-exact, and
// identical to what bulk export produces).
export async function exportScenePng(scene: Scene, preset: DevicePreset, name = scene.name): Promise<void> {
  const canvas = await renderSceneToCanvas(scene, preset, 1);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) throw new Error('Failed to encode PNG');
  saveAs(blob, `${slug(name)}-${preset.w}x${preset.h}.png`);
}
