import { saveAs } from 'file-saver';
import { Background, Layer, Project, Scene } from '@/lib/model/types';
import { uid } from '@/lib/util/id';

const LS_KEY = 'app-screens:project';
const slug = (s: string) => s.trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '').toLowerCase() || 'project';

// Best-effort autosave. Projects with many embedded data-URL images can exceed
// the localStorage quota; on failure we return false and rely on JSON export.
export function saveToLocalStorage(project: Project): boolean {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(project));
    return true;
  } catch {
    return false;
  }
}

const DEFAULT_BACKGROUND: Background = { type: 'gradient', from: '#6366f1', to: '#a855f7', angle: 135 };

function isBackground(bg: unknown): bg is Background {
  if (!bg || typeof bg !== 'object') return false;
  const t = (bg as { type?: unknown }).type;
  return t === 'solid' || t === 'gradient' || t === 'image';
}

function normalizeScene(raw: unknown): Scene | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Scene>;
  if (!Array.isArray(s.layers)) return null;
  // Drop anything that isn't a recognizable layer so a corrupt or hand-edited
  // file can't crash the renderer (which switches on layer.type).
  const layers = s.layers.filter(
    (l): l is Layer =>
      !!l &&
      typeof l === 'object' &&
      typeof (l as Layer).id === 'string' &&
      ((l as Layer).type === 'device' || (l as Layer).type === 'text'),
  );
  return {
    id: typeof s.id === 'string' ? s.id : uid(),
    name: typeof s.name === 'string' ? s.name : 'Screen',
    background: isBackground(s.background) ? s.background : DEFAULT_BACKGROUND,
    layers,
  };
}

// Validate and migrate a parsed value to the current Project schema. Returns
// null if it isn't a recognizable project. Files without a version are treated
// as the original (v1) shape; newer-than-known versions are loaded best-effort.
// Malformed scenes/layers are dropped rather than trusted.
export function normalizeProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Project>;
  if (!Array.isArray(p.scenes)) return null;
  const scenes = p.scenes.map(normalizeScene).filter((s): s is Scene => s !== null);
  if (scenes.length === 0) return null;
  return {
    schemaVersion: typeof p.schemaVersion === 'number' ? p.schemaVersion : 1,
    id: typeof p.id === 'string' ? p.id : uid(),
    name: typeof p.name === 'string' ? p.name : 'My screenshots',
    scenes,
  };
}

export function loadFromLocalStorage(): Project | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return normalizeProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function exportProjectFile(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  saveAs(blob, `${slug(project.name)}.appscreens.json`);
}

export async function importProjectFile(file: File): Promise<Project> {
  const project = normalizeProject(JSON.parse(await file.text()));
  if (!project) throw new Error('Invalid project file');
  return project;
}

// Largest dimension we keep for uploaded images, set to the largest device-preset
// edge so normally-sized screenshots are never degraded (export still gets a
// full-resolution source). Only oversized uploads (e.g. raw camera photos) shrink,
// which keeps serialized projects within the localStorage quota.
const MAX_IMAGE_EDGE = 2796;

// Convert a File to a data URL so images persist inside the serialized project.
// Images larger than maxEdge on their long edge are downscaled; PNGs keep their
// format (preserving transparency), other formats re-encode as high-quality JPEG.
// Non-images, SVGs, and undecodable files pass through untouched.
export function fileToDataUrl(file: File, maxEdge = MAX_IMAGE_EDGE): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const raw = reader.result as string;
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        if (scale >= 1) {
          resolve(raw); // already within budget — keep the original bytes/format
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const isPng = file.type === 'image/png';
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.92));
      };
      img.onerror = () => resolve(raw); // not decodable as an image — fall back to raw
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}
