import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Project } from '@/lib/model/types';
import { getPreset } from '@/lib/presets/devicePresets';
import { renderSceneToCanvas } from '@/lib/render/renderScene';

const slug = (s: string) => s.trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '').toLowerCase() || 'untitled';

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

// Render every scene at a single chosen preset into one ZIP. Run again with a
// different size to export that size.
export async function exportZip(
  project: Project,
  presetId: string,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const preset = getPreset(presetId);
  const zip = new JSZip();
  const total = project.scenes.length;

  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const canvas = await renderSceneToCanvas(scene, preset, 1);
    zip.file(`${String(i + 1).padStart(2, '0')}-${slug(scene.name)}-${preset.w}x${preset.h}.png`, await canvasToBlob(canvas));
    onProgress?.(i + 1, total);
  }

  const out = await zip.generateAsync({ type: 'blob' });
  saveAs(out, `${slug(project.name)}-${preset.w}x${preset.h}.zip`);
}
