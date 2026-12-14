export interface SavedProject {
  id: string;
  name: string;
  width: number;
  height: number;
  updatedAt: string;
  canvasJson: string;
  thumbnail?: string;
}

export interface BrandKit {
  brandName: string;
  primaryBg: string;
  accentColor: string;
  textColor: string;
  fontFamily: string;
  logoDataUrl?: string;
}

const AUTOSAVE_KEY = 'ptn_studio_autosave_v1';
const PROJECTS_KEY = 'ptn_studio_projects_v1';
const BRANDKIT_KEY = 'ptn_studio_brandkit_v1';

export const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: 'แบรนด์ของคุณ',
  primaryBg: '#1e1b4b',
  accentColor: '#f59e0b',
  textColor: '#ffffff',
  fontFamily: 'Prompt',
};

export function saveAutosave(data: {
  width: number;
  height: number;
  canvasJson: string;
}): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
  } catch {
    // ข้ามหากพื้นที่ LocalStorage เต็ม
  }
}

export function loadAutosave(): {
  width: number;
  height: number;
  canvasJson: string;
} | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function listSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectItem(project: SavedProject): SavedProject[] {
  const list = listSavedProjects().filter((p) => p.id !== project.id);
  const next = [project, ...list].slice(0, 20);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  return next;
}

export function deleteProjectItem(id: string): SavedProject[] {
  const next = listSavedProjects().filter((p) => p.id !== id);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  return next;
}

export function loadBrandKit(): BrandKit {
  try {
    const raw = localStorage.getItem(BRANDKIT_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    return { ...DEFAULT_BRAND_KIT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  localStorage.setItem(BRANDKIT_KEY, JSON.stringify(kit));
}
