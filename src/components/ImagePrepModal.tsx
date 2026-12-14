import React, { useEffect, useRef, useState } from 'react';
import {
  Crop,
  Eraser,
  RotateCw,
  Undo2,
  X,
  Check,
  RotateCcw,
} from 'lucide-react';

interface ImagePrepModalProps {
  imageUrl: string;
  title?: string;
  onSave: (editedDataUrl: string) => void;
  onClose: () => void;
}

type ToolMode = 'eraser' | 'crop';
type AspectPreset = 'free' | '1:1' | '4:3' | '16:9';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ImagePrepModal: React.FC<ImagePrepModalProps> = ({
  imageUrl,
  title = 'ตัดขอบ / ยางลบเก็บงานรูปภาพ',
  onSave,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<ToolMode>('eraser');
  const [brushSize, setBrushSize] = useState<number>(28);
  const [aspect, setAspect] = useState<AspectPreset>('free');
  const [history, setHistory] = useState<ImageData[]>([]);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({
    w: 600,
    h: 600,
  });

  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const cropStartRef = useRef<{ x: number; y: number } | null>(null);

  const pushHistorySnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => [...prev.slice(-14), snap]);
  };

  const loadIntoCanvas = (src: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // จำกัดขนาดทำงานไม่ให้หนักเกินไป (max 1400px)
      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      canvas.width = w;
      canvas.height = h;
      setImgDims({ w, h });

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const snap = ctx.getImageData(0, 0, w, h);
      setHistory([snap]);
      setCropRect(null);
    };
    img.src = src;
  };

  useEffect(() => {
    loadIntoCanvas(imageUrl);
  }, [imageUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY)),
    };
  };

  const eraseSegment = (
    from: { x: number; y: number },
    to: { x: number; y: number },
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (mode === 'eraser') {
      isDrawingRef.current = true;
      lastPointRef.current = pt;
      eraseSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
    } else {
      cropStartRef.current = pt;
      setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (mode === 'eraser') {
      if (!isDrawingRef.current || !lastPointRef.current) return;
      eraseSegment(lastPointRef.current, pt);
      lastPointRef.current = pt;
    } else if (cropStartRef.current) {
      const start = cropStartRef.current;
      let dx = pt.x - start.x;
      let dy = pt.y - start.y;

      if (aspect !== 'free') {
        const targetRatio =
          aspect === '1:1' ? 1 : aspect === '4:3' ? 4 / 3 : 16 / 9;
        const absW = Math.abs(dx);
        const absH = absW / targetRatio;
        dy = dy >= 0 ? absH : -absH;
      }

      const x = dx >= 0 ? start.x : start.x + dx;
      const y = dy >= 0 ? start.y : start.y + dy;
      setCropRect({
        x: Math.max(0, x),
        y: Math.max(0, y),
        w: Math.min(imgDims.w - Math.max(0, x), Math.abs(dx)),
        h: Math.min(imgDims.h - Math.max(0, y), Math.abs(dy)),
      });
    }
  };

  const handlePointerUp = () => {
    if (mode === 'eraser' && isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      pushHistorySnapshot();
    }
    cropStartRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || history.length <= 1) return;
    const nextHistory = history.slice(0, -1);
    const prevSnap = nextHistory[nextHistory.length - 1];
    canvas.width = prevSnap.width;
    canvas.height = prevSnap.height;
    setImgDims({ w: prevSnap.width, h: prevSnap.height });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.putImageData(prevSnap, 0, 0);
    setHistory(nextHistory);
    setCropRect(null);
  };

  const handleRotate90 = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const temp = document.createElement('canvas');
    temp.width = canvas.height;
    temp.height = canvas.width;
    const tCtx = temp.getContext('2d');
    if (!tCtx) return;

    tCtx.translate(temp.width / 2, temp.height / 2);
    tCtx.rotate(Math.PI / 2);
    tCtx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);

    canvas.width = temp.width;
    canvas.height = temp.height;
    setImgDims({ w: temp.width, h: temp.height });

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, temp.width, temp.height);
    ctx.drawImage(temp, 0, 0);
    setCropRect(null);
    pushHistorySnapshot();
  };

  const handleApplyCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas || !cropRect || cropRect.w < 12 || cropRect.h < 12) return;
    const cw = Math.round(cropRect.w);
    const ch = Math.round(cropRect.h);
    const cx = Math.round(cropRect.x);
    const cy = Math.round(cropRect.y);

    const temp = document.createElement('canvas');
    temp.width = cw;
    temp.height = ch;
    const tCtx = temp.getContext('2d');
    if (!tCtx) return;
    tCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);

    canvas.width = cw;
    canvas.height = ch;
    setImgDims({ w: cw, h: ch });

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(temp, 0, 0);
    setCropRect(null);
    pushHistorySnapshot();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div>
            <h2 className="font-bold text-white text-sm">{title}</h2>
            <p className="text-[11px] text-slate-400">
              ขนาดปัจจุบัน: {imgDims.w} × {imgDims.h} px
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('eraser');
                setCropRect(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'eraser'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>ยางลบเก็บขอบ</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('crop')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'crop'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              <span>ตัดขอบ (Crop)</span>
            </button>
          </div>

          {mode === 'eraser' && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>หัวแปรง:</span>
              <input
                type="range"
                min={6}
                max={90}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-24 accent-indigo-500"
              />
              <span className="font-mono w-9">{brushSize}px</span>
            </div>
          )}

          {mode === 'crop' && (
            <div className="flex items-center gap-1.5">
              {(['free', '1:1', '4:3', '16:9'] as AspectPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAspect(p)}
                  className={`px-2 py-1 rounded-lg text-[11px] border cursor-pointer ${
                    aspect === p
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {p === 'free' ? 'อิสระ' : p}
                </button>
              ))}
              {cropRect && cropRect.w >= 12 && cropRect.h >= 12 && (
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  ยืนยันตัดขอบ
                </button>
              )}
            </div>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRotate90}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              title="หมุน 90 องศา"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>หมุน 90°</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length <= 1}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 cursor-pointer"
              title="ย้อนกลับ"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => loadIntoCanvas(imageUrl)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
              title="คืนค่าเดิม"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Canvas Workspace */}
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-slate-950">
          <div className="relative checkerboard-bg rounded-xl overflow-hidden shadow-xl ring-1 ring-white/10 inline-block">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`max-w-full max-h-[54vh] block touch-none ${
                mode === 'eraser' ? 'cursor-crosshair' : 'cursor-crosshair'
              }`}
            />
            {mode === 'crop' && cropRect && cropRect.w > 2 && cropRect.h > 2 && (
              <div
                className="pointer-events-none absolute border-2 border-indigo-400 bg-indigo-500/15"
                style={{
                  left: `${(cropRect.x / imgDims.w) * 100}%`,
                  top: `${(cropRect.y / imgDims.h) * 100}%`,
                  width: `${(cropRect.w / imgDims.w) * 100}%`,
                  height: `${(cropRect.h / imgDims.h) * 100}%`,
                }}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-between bg-slate-900">
          <p className="text-[11px] text-slate-400">
            {mode === 'eraser'
              ? 'ลากเมาส์เพื่อลบส่วนที่ต้องการให้โปร่งใส'
              : 'ลากกรอบบนภาพแล้วกด "ยืนยันตัดขอบ"'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>บันทึกและใช้รูปนี้</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
