import {
  Canvas,
  FabricImage,
  FabricObject,
  Group,
  Rect,
  Shadow,
  StaticCanvas,
  Textbox,
} from 'fabric';
import { CopyVariant, ExportFormat } from '../types/banner';

export type ObjectRole =
  | 'bg'
  | 'overlay'
  | 'product'
  | 'logo'
  | 'badge'
  | 'headline'
  | 'subheadline'
  | 'cta'
  | 'custom';

export interface StudioObjectData {
  id: string;
  role: ObjectRole;
  layerName: string;
}

export function uid(prefix = 'obj'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getObjectData(obj: FabricObject): StudioObjectData {
  const data = (obj as unknown as { data?: StudioObjectData }).data;
  if (data) return data;
  return { id: uid(), role: 'custom', layerName: obj.type || 'Layer' };
}

export function setObjectData(obj: FabricObject, data: StudioObjectData): void {
  (obj as unknown as { data: StudioObjectData }).data = data;
}

export function makeShadow(opacity = 0.35, blur = 18, offsetY = 6): Shadow {
  return new Shadow({
    color: `rgba(0,0,0,${opacity})`,
    blur,
    offsetX: 0,
    offsetY,
  });
}

/**
 * สร้างหรืออัปเดตภาพพื้นหลังบน Canvas ให้คลุมเต็มพื้นที่แบบ Cover
 */
export async function setCanvasBackgroundImage(
  canvas: Canvas | StaticCanvas,
  imageUrl: string,
  width: number,
  height: number,
): Promise<void> {
  const existingBg = canvas
    .getObjects()
    .find((o) => getObjectData(o).role === 'bg');
  if (existingBg) {
    canvas.remove(existingBg);
  }

  const img = await FabricImage.fromURL(imageUrl, { crossOrigin: 'anonymous' });
  const imgW = img.width || 1;
  const imgH = img.height || 1;
  const scale = Math.max(width / imgW, height / imgH);

  img.set({
    left: width / 2,
    top: height / 2,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
    selectable: true,
    evented: true,
  });

  setObjectData(img, {
    id: uid('bg'),
    role: 'bg',
    layerName: 'ภาพพื้นหลัง (AI/รูปภาพ)',
  });

  canvas.add(img);
  canvas.sendObjectToBack(img);
  canvas.requestRenderAll();
}

export async function addImageToCanvas(
  canvas: Canvas,
  imageUrl: string,
  role: 'product' | 'logo' | 'custom',
  layerName: string,
  width: number,
  height: number,
): Promise<FabricImage> {
  const img = await FabricImage.fromURL(imageUrl, { crossOrigin: 'anonymous' });
  const imgW = img.width || 400;
  const imgH = img.height || 400;

  const maxTargetW = role === 'logo' ? width * 0.16 : width * 0.42;
  const maxTargetH = role === 'logo' ? height * 0.16 : height * 0.72;
  const scale = Math.min(maxTargetW / imgW, maxTargetH / imgH, 1.5);

  const isPortrait = height > width * 1.15;
  const left =
    role === 'logo'
      ? width * 0.1
      : isPortrait
        ? width * 0.5
        : width * 0.72;
  const top =
    role === 'logo'
      ? height * 0.1
      : isPortrait
        ? height * 0.68
        : height * 0.52;

  img.set({
    left,
    top,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
    shadow: role === 'product' ? makeShadow(0.42, 28, 12) : undefined,
  });

  setObjectData(img, {
    id: uid(role),
    role,
    layerName,
  });

  canvas.add(img);
  canvas.setActiveObject(img);
  canvas.requestRenderAll();
  return img;
}

export function addTextLayer(
  canvas: Canvas,
  text: string,
  options: {
    role?: ObjectRole;
    layerName?: string;
    left: number;
    top: number;
    width: number;
    fontSize: number;
    fontFamily?: string;
    fontWeight?: string | number;
    fill?: string;
    textAlign?: 'left' | 'center' | 'right';
    shadow?: boolean;
  },
): Textbox {
  const tb = new Textbox(text, {
    left: options.left,
    top: options.top,
    width: options.width,
    fontSize: options.fontSize,
    fontFamily: options.fontFamily || 'Prompt',
    fontWeight: options.fontWeight ?? 700,
    fill: options.fill || '#ffffff',
    textAlign: options.textAlign || 'left',
    lineHeight: 1.18,
    splitByGrapheme: false,
    shadow: options.shadow ? makeShadow(0.45, 14, 4) : undefined,
  });

  setObjectData(tb, {
    id: uid(options.role || 'txt'),
    role: options.role || 'custom',
    layerName: options.layerName || 'ข้อความ',
  });

  canvas.add(tb);
  return tb;
}

export function addBadgeGroup(
  canvas: Canvas,
  text: string,
  options: {
    left: number;
    top: number;
    bgColor: string;
    textColor: string;
    fontSize: number;
    fontFamily?: string;
  },
): Group {
  const paddingX = Math.round(options.fontSize * 0.9);
  const paddingY = Math.round(options.fontSize * 0.45);

  const label = new Textbox(text, {
    fontSize: options.fontSize,
    fontFamily: options.fontFamily || 'Kanit',
    fontWeight: 700,
    fill: options.textColor,
    originX: 'center',
    originY: 'center',
    textAlign: 'center',
    width: Math.max(options.fontSize * text.length * 0.65, 90),
  });

  const rectW = Math.max((label.width || 120) + paddingX * 2, 120);
  const rectH = (label.height || options.fontSize * 1.2) + paddingY * 2;

  const pill = new Rect({
    width: rectW,
    height: rectH,
    rx: rectH / 2,
    ry: rectH / 2,
    fill: options.bgColor,
    originX: 'center',
    originY: 'center',
    shadow: makeShadow(0.28, 12, 4),
  });

  const group = new Group([pill, label], {
    left: options.left,
    top: options.top,
    originX: 'left',
    originY: 'top',
  });

  setObjectData(group, {
    id: uid('badge'),
    role: 'badge',
    layerName: `ป้ายโปร: ${text.slice(0, 14)}`,
  });

  canvas.add(group);
  return group;
}

export function addCtaGroup(
  canvas: Canvas,
  text: string,
  options: {
    left: number;
    top: number;
    bgColor: string;
    textColor: string;
    fontSize: number;
    fontFamily?: string;
  },
): Group {
  const paddingX = Math.round(options.fontSize * 1.3);
  const paddingY = Math.round(options.fontSize * 0.65);

  const label = new Textbox(text, {
    fontSize: options.fontSize,
    fontFamily: options.fontFamily || 'Prompt',
    fontWeight: 700,
    fill: options.textColor,
    originX: 'center',
    originY: 'center',
    textAlign: 'center',
    width: Math.max(options.fontSize * text.length * 0.7, 130),
  });

  const rectW = Math.max((label.width || 140) + paddingX * 2, 160);
  const rectH = (label.height || options.fontSize * 1.2) + paddingY * 2;

  const btn = new Rect({
    width: rectW,
    height: rectH,
    rx: 12,
    ry: 12,
    fill: options.bgColor,
    originX: 'center',
    originY: 'center',
    shadow: makeShadow(0.35, 16, 6),
  });

  const group = new Group([btn, label], {
    left: options.left,
    top: options.top,
    originX: 'left',
    originY: 'top',
  });

  setObjectData(group, {
    id: uid('cta'),
    role: 'cta',
    layerName: `ปุ่ม CTA: ${text.slice(0, 14)}`,
  });

  canvas.add(group);
  return group;
}

/**
 * นำ CopyVariant จาก Gemini มาจัดวางลง Canvas (รักษาสินค้าและโลโก้เดิมไว้ถ้ามี)
 */
export async function applyVariantToCanvas(
  canvas: Canvas,
  variant: CopyVariant,
  width: number,
  height: number,
  bgDataUrl?: string,
): Promise<void> {
  // เก็บรูปสินค้าและโลโก้ที่มีอยู่
  const keepObjects = canvas
    .getObjects()
    .filter((o) => {
      const r = getObjectData(o).role;
      return r === 'product' || r === 'logo';
    });

  canvas.clear();
  canvas.backgroundColor = variant.palette.bg || '#0f172a';

  if (bgDataUrl) {
    await setCanvasBackgroundImage(canvas, bgDataUrl, width, height);
    // เพิ่ม Scrim อ่อนๆ เพื่อให้อ่านตัวอักษรภาษาไทยชัด
    const scrim = new Rect({
      left: 0,
      top: 0,
      width,
      height,
      fill: 'rgba(15, 23, 42, 0.36)',
      selectable: true,
      evented: true,
    });
    setObjectData(scrim, {
      id: uid('overlay'),
      role: 'overlay',
      layerName: 'แผ่นกรองแสงพื้นหลัง',
    });
    canvas.add(scrim);
  }

  const fontFamily =
    variant.style === 'luxury'
      ? 'Chonburi'
      : variant.style === 'flash_sale'
        ? 'Kanit'
        : 'Prompt';

  const baseScale = Math.min(width, height);
  const headlineSize = Math.max(22, Math.round(baseScale * 0.085));
  const subSize = Math.max(14, Math.round(baseScale * 0.042));
  const badgeSize = Math.max(12, Math.round(baseScale * 0.032));
  const ctaSize = Math.max(14, Math.round(baseScale * 0.038));

  const isPortrait = height > width * 1.15;
  const textLeft = isPortrait ? width * 0.08 : width * 0.07;
  const textWidth = isPortrait ? width * 0.84 : width * 0.5;
  const textAlign = isPortrait ? 'center' : 'left';

  if (variant.badgeText) {
    addBadgeGroup(canvas, variant.badgeText, {
      left: isPortrait ? width * 0.5 - 80 : textLeft,
      top: isPortrait ? height * 0.08 : height * 0.14,
      bgColor: variant.palette.accent || '#f59e0b',
      textColor: '#0f172a',
      fontSize: badgeSize,
      fontFamily: 'Kanit',
    });
  }

  addTextLayer(canvas, variant.headline, {
    role: 'headline',
    layerName: 'พาดหัวหลัก (Headline)',
    left: textLeft,
    top: isPortrait ? height * 0.16 : height * 0.27,
    width: textWidth,
    fontSize: headlineSize,
    fontFamily,
    fontWeight: 700,
    fill: variant.palette.text || '#ffffff',
    textAlign,
    shadow: true,
  });

  if (variant.subheadline) {
    addTextLayer(canvas, variant.subheadline, {
      role: 'subheadline',
      layerName: 'ข้อความรอง (Subheadline)',
      left: textLeft,
      top: isPortrait ? height * 0.3 : height * 0.5,
      width: textWidth,
      fontSize: subSize,
      fontFamily: 'Prompt',
      fontWeight: 500,
      fill: variant.palette.text || '#e2e8f0',
      textAlign,
      shadow: true,
    });
  }

  if (variant.ctaText) {
    addCtaGroup(canvas, variant.ctaText, {
      left: isPortrait ? width * 0.5 - 90 : textLeft,
      top: isPortrait ? height * 0.42 : height * 0.7,
      bgColor: variant.palette.ctaBg || variant.palette.accent || '#6366f1',
      textColor: variant.palette.ctaText || '#ffffff',
      fontSize: ctaSize,
      fontFamily: 'Prompt',
    });
  }

  for (const obj of keepObjects) {
    canvas.add(obj);
  }

  smartResizeObjects(canvas, width, height);
  canvas.requestRenderAll();
}

/**
 * ปรับตำแหน่งและสัดส่วนของทุก Layer ให้เหมาะกับขนาด Canvas ใหม่ (Smart Resize)
 */
export function smartResizeObjects(
  canvas: Canvas | StaticCanvas,
  newW: number,
  newH: number,
): void {
  const ratio = newW / newH;
  const isLeaderboard = ratio >= 4.0; // เช่น 728x90
  const isPortrait = ratio < 0.85; // เช่น 1080x1920, 160x600
  const minDim = Math.min(newW, newH);

  for (const obj of canvas.getObjects()) {
    const { role } = getObjectData(obj);

    if (role === 'bg' && obj instanceof FabricImage) {
      const imgW = obj.width || 1;
      const imgH = obj.height || 1;
      const scale = Math.max(newW / imgW, newH / imgH);
      obj.set({
        left: newW / 2,
        top: newH / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
      });
      continue;
    }

    if (role === 'overlay' && obj instanceof Rect) {
      obj.set({ left: 0, top: 0, width: newW, height: newH, scaleX: 1, scaleY: 1 });
      continue;
    }

    if (role === 'product' && obj instanceof FabricImage) {
      const imgW = obj.width || 400;
      const imgH = obj.height || 400;
      const maxW = isLeaderboard ? newW * 0.14 : isPortrait ? newW * 0.62 : newW * 0.38;
      const maxH = isLeaderboard ? newH * 0.85 : isPortrait ? newH * 0.36 : newH * 0.78;
      const scale = Math.min(maxW / imgW, maxH / imgH);
      obj.set({
        left: isLeaderboard ? newW * 0.88 : isPortrait ? newW * 0.5 : newW * 0.74,
        top: isLeaderboard ? newH * 0.5 : isPortrait ? newH * 0.72 : newH * 0.52,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
      });
      continue;
    }

    if (role === 'logo' && obj instanceof FabricImage) {
      const imgW = obj.width || 200;
      const imgH = obj.height || 200;
      const maxW = newW * 0.14;
      const maxH = newH * 0.16;
      const scale = Math.min(maxW / imgW, maxH / imgH);
      obj.set({
        left: newW * 0.08,
        top: newH * 0.1,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
      });
      continue;
    }

    if (role === 'headline' && obj instanceof Textbox) {
      const fontSize = isLeaderboard
        ? Math.max(16, Math.round(newH * 0.34))
        : Math.max(20, Math.round(minDim * 0.082));
      obj.set({
        fontSize,
        width: isLeaderboard ? newW * 0.38 : isPortrait ? newW * 0.84 : newW * 0.48,
        left: isLeaderboard ? newW * 0.16 : isPortrait ? newW * 0.08 : newW * 0.06,
        top: isLeaderboard ? newH * 0.22 : isPortrait ? newH * 0.16 : newH * 0.25,
        textAlign: isPortrait ? 'center' : 'left',
        scaleX: 1,
        scaleY: 1,
      });
      continue;
    }

    if (role === 'subheadline' && obj instanceof Textbox) {
      const fontSize = isLeaderboard
        ? Math.max(11, Math.round(newH * 0.18))
        : Math.max(13, Math.round(minDim * 0.04));
      obj.set({
        fontSize,
        width: isLeaderboard ? newW * 0.36 : isPortrait ? newW * 0.84 : newW * 0.46,
        left: isLeaderboard ? newW * 0.16 : isPortrait ? newW * 0.08 : newW * 0.06,
        top: isLeaderboard ? newH * 0.6 : isPortrait ? newH * 0.3 : newH * 0.5,
        textAlign: isPortrait ? 'center' : 'left',
        scaleX: 1,
        scaleY: 1,
      });
      continue;
    }

    if (role === 'badge') {
      const targetScale = isLeaderboard ? 0.55 : Math.max(0.55, Math.min(1.2, minDim / 900));
      obj.set({
        left: isLeaderboard ? newW * 0.02 : isPortrait ? newW * 0.5 - (obj.width || 120) * targetScale * 0.5 : newW * 0.06,
        top: isLeaderboard ? newH * 0.24 : isPortrait ? newH * 0.07 : newH * 0.11,
        scaleX: targetScale,
        scaleY: targetScale,
      });
      continue;
    }

    if (role === 'cta') {
      const targetScale = isLeaderboard ? 0.65 : Math.max(0.65, Math.min(1.25, minDim / 850));
      obj.set({
        left: isLeaderboard ? newW * 0.58 : isPortrait ? newW * 0.5 - (obj.width || 160) * targetScale * 0.5 : newW * 0.06,
        top: isLeaderboard ? newH * 0.24 : isPortrait ? newH * 0.42 : newH * 0.72,
        scaleX: targetScale,
        scaleY: targetScale,
      });
    }
  }
}

/**
 * เรนเดอร์โปรเจกต์ปัจจุบันลงขนาดอื่นแบบ Offscreen เพื่อทำ Batch Export ZIP
 */
export async function renderPresetToBlob(
  sourceCanvas: Canvas,
  targetW: number,
  targetH: number,
  format: ExportFormat,
  multiplier = 1,
): Promise<Blob> {
  const json = sourceCanvas.toObject(['data']);
  const offscreenEl = document.createElement('canvas');
  offscreenEl.width = targetW;
  offscreenEl.height = targetH;

  const staticCanvas = new StaticCanvas(offscreenEl, {
    width: targetW,
    height: targetH,
  });

  await staticCanvas.loadFromJSON(json);
  smartResizeObjects(staticCanvas, targetW, targetH);
  staticCanvas.renderAll();

  const dataUrl = staticCanvas.toDataURL({
    format,
    multiplier,
    quality: format === 'png' ? 1 : 0.92,
  });

  staticCanvas.dispose();

  const res = await fetch(dataUrl);
  return res.blob();
}
