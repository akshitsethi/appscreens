import { saveAs } from 'file-saver';
import { Project } from '@/lib/model/types';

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

export function loadFromLocalStorage(): Project | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Project;
    return p && Array.isArray(p.scenes) && p.scenes.length ? p : null;
  } catch {
    return null;
  }
}

export function exportProjectFile(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  saveAs(blob, `${slug(project.name)}.appscreens.json`);
}

export async function importProjectFile(file: File): Promise<Project> {
  const project = JSON.parse(await file.text()) as Project;
  if (!project || !Array.isArray(project.scenes) || !project.scenes.length) {
    throw new Error('Invalid project file');
  }
  return project;
}

// Convert a File to a data URL so images persist inside the serialized project.
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
