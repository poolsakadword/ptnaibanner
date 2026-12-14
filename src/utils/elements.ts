import { Canvas, Circle, FabricImage, Group, Rect, Textbox } from 'fabric';
import QRCode from 'qrcode';
import { makeShadow, setObjectData, uid } from './canvasLayout';

export function addStickerBadge(
  canvas: Canvas,
  text: string,
  bgColor: string,
  textColor: string,
  canvasW: number,
  canvasH: number,
): Group {
  const fontSize = Math.max(14, Math.round(Math.min(canvasW, canvasH) * 0.032));
  const padX = Math.round(fontSize * 0.9);
  const padY = Math.round(fontSize * 0.45);

  const label = new Textbox(text, {
    fontSize,
    fontFamily: 'Kanit',
    fontWeight: 700,
    fill: textColor,
    originX: 'center',
    originY: 'center',
    textAlign: 'center',
    width: Math.max(fontSize * text.length * 0.62, 100),
  });

  const rectW = Math.max((label.width || 120) + padX * 2, 120);
  const rectH = (label.height || fontSize * 1.2) + padY * 2;

  const bg = new Rect({
    width: rectW,
    height: rectH,
    rx: 10,
    ry: 10,
    fill: bgColor,
    originX: 'center',
    originY: 'center',
    shadow: makeShadow(0.32, 14, 5),
  });

  const group = new Group([bg, label], {
    left: canvasW * 0.12,
    top: canvasH * 0.16,
    originX: 'left',
    originY: 'top',
  });

  setObjectData(group, {
    id: uid('sticker'),
    role: 'badge',
    layerName: `สติกเกอร์: ${text}`,
  });

  canvas.add(group);
  canvas.setActiveObject(group);
  canvas.requestRenderAll();
  return group;
}

export function addPriceTagGroup(
  canvas: Canvas,
  oldPrice: string,
  newPrice: string,
  canvasW: number,
  canvasH: number,
): Group {
  const base = Math.max(16, Math.round(Math.min(canvasW, canvasH) * 0.042));

  const oldTxt = new Textbox(oldPrice, {
    fontSize: Math.round(base * 0.65),
    fontFamily: 'Prompt',
    fontWeight: 500,
    fill: '#cbd5e1',
    linethrough: true,
    originX: 'center',
    originY: 'center',
    top: -Math.round(base * 0.55),
    width: 180,
    textAlign: 'center',
  });

  const newTxt = new Textbox(newPrice, {
    fontSize: Math.round(base * 1.15),
    fontFamily: 'Kanit',
    fontWeight: 800,
    fill: '#facc15',
    originX: 'center',
    originY: 'center',
    top: Math.round(base * 0.35),
    width: 200,
    textAlign: 'center',
  });

  const cardW = Math.max(oldTxt.width || 160, newTxt.width || 180) + 36;
  const cardH = Math.round(base * 2.5);

  const card = new Rect({
    width: cardW,
    height: cardH,
    rx: 14,
    ry: 14,
    fill: 'rgba(15, 23, 42, 0.92)',
    stroke: '#facc15',
    strokeWidth: 2,
    originX: 'center',
    originY: 'center',
    shadow: makeShadow(0.4, 18, 6),
  });

  const group = new Group([card, oldTxt, newTxt], {
    left: canvasW * 0.42,
    top: canvasH * 0.58,
    originX: 'left',
    originY: 'top',
  });

  setObjectData(group, {
    id: uid('price'),
    role: 'custom',
    layerName: `ป้ายราคา: ${newPrice}`,
  });

  canvas.add(group);
  canvas.setActiveObject(group);
  canvas.requestRenderAll();
  return group;
}

export function addShapeElement(
  canvas: Canvas,
  shape: 'rect' | 'circle' | 'pill',
  color: string,
  canvasW: number,
  canvasH: number,
): void {
  const size = Math.max(80, Math.round(Math.min(canvasW, canvasH) * 0.25));

  if (shape === 'circle') {
    const c = new Circle({
      radius: size / 2,
      fill: color,
      left: canvasW * 0.5,
      top: canvasH * 0.5,
      originX: 'center',
      originY: 'center',
      opacity: 0.9,
    });
    setObjectData(c, {
      id: uid('shape'),
      role: 'custom',
      layerName: 'รูปทรงวงกลม',
    });
    canvas.add(c);
    canvas.setActiveObject(c);
  } else {
    const r = new Rect({
      width: shape === 'pill' ? size * 1.8 : size,
      height: shape === 'pill' ? size * 0.55 : size,
      rx: shape === 'pill' ? size * 0.275 : 14,
      ry: shape === 'pill' ? size * 0.275 : 14,
      fill: color,
      left: canvasW * 0.5,
      top: canvasH * 0.5,
      originX: 'center',
      originY: 'center',
      opacity: 0.9,
    });
    setObjectData(r, {
      id: uid('shape'),
      role: 'custom',
      layerName: shape === 'pill' ? 'แถบแคปซูล' : 'กรอบสี่เหลี่ยม',
    });
    canvas.add(r);
    canvas.setActiveObject(r);
  }

  canvas.requestRenderAll();
}

export async function addQrCodeToCanvas(
  canvas: Canvas,
  urlText: string,
  canvasW: number,
  canvasH: number,
): Promise<void> {
  const dataUrl = await QRCode.toDataURL(urlText.trim(), {
    width: 400,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  const img = await FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' });
  const targetSize = Math.max(80, Math.round(Math.min(canvasW, canvasH) * 0.22));
  const scale = targetSize / (img.width || 400);

  img.set({
    left: canvasW * 0.88,
    top: canvasH * 0.78,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
    shadow: makeShadow(0.35, 16, 4),
  });

  setObjectData(img, {
    id: uid('qr'),
    role: 'custom',
    layerName: 'QR Code',
  });

  canvas.add(img);
  canvas.setActiveObject(img);
  canvas.requestRenderAll();
}
