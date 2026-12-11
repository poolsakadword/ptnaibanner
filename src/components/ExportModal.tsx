import React, { useState } from 'react';
import { Canvas } from 'fabric';
import JSZip from 'jszip';
import { Download, FileArchive, X, Check } from 'lucide-react';
import { BANNER_PRESETS } from '../constants/presets';
import { ExportFormat } from '../types/banner';
import { renderPresetToBlob } from '../utils/canvasLayout';

interface ExportModalProps {
  canvas: Canvas | null;
  currentWidth: number;
  currentHeight: number;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  canvas,
  currentWidth,
  currentHeight,
  onClose,
}) => {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [multiplier, setMultiplier] = useState<1 | 2>(1);
  const [selectedPresetIds, setSelectedPresetIds] = useState<string[]>([
    'web-hero-wide',
    'sq-1080',
    'story-9-16',
    'gdn-mrec',
  ]);
  const [exporting, setExporting] = useState(false);

  if (!canvas) return null;

  const togglePreset = (id: string) => {
    setSelectedPresetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleExportSingle = () => {
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    const dataUrl = canvas.toDataURL({
      format,
      multiplier,
      quality: format === 'png' ? 1 : 0.92,
    });
    const link = document.createElement('a');
    link.download = `banner-${currentWidth}x${currentHeight}.${format === 'jpeg' ? 'jpg' : format}`;
    link.href = dataUrl;
    link.click();
  };

  const handleExportZip = async () => {
    if (selectedPresetIds.length === 0) return;
    setExporting(true);
    try {
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      const zip = new JSZip();
      const ext = format === 'jpeg' ? 'jpg' : format;

      for (const id of selectedPresetIds) {
        const preset = BANNER_PRESETS.find((p) => p.id === id);
        if (!preset) continue;
        const blob = await renderPresetToBlob(
          canvas,
          preset.width,
          preset.height,
          format,
          multiplier,
        );
        zip.file(
          `${preset.id}-${preset.width}x${preset.height}.${ext}`,
          blob,
        );
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.download = `thai-banners-bundle.zip`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-bold text-white text-base">ดาวน์โหลดแบนเนอร์ (Export)</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">ไฟล์ภาพ</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['png', 'jpeg', 'webp'] as ExportFormat[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`py-2 rounded-lg text-xs font-semibold uppercase border cursor-pointer ${
                      format === f
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f === 'jpeg' ? 'JPG' : f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">ความคมชัด</label>
              <div className="grid grid-cols-2 gap-1.5">
                {([1, 2] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMultiplier(m)}
                    className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      multiplier === m
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {m}x ({currentWidth * m}×{currentHeight * m})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleExportSingle}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลดขนาดปัจจุบัน ({currentWidth}×{currentHeight})</span>
          </button>

          <div className="border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-300">
                หรือ Batch Export หลายขนาดพร้อมกัน (ZIP)
              </span>
              <span className="text-xs text-slate-500">
                เลือก {selectedPresetIds.length} ขนาด
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1 mb-3">
              {BANNER_PRESETS.map((p) => {
                const checked = selectedPresetIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePreset(p.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                      checked
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                        checked ? 'bg-emerald-500 text-slate-950' : 'border border-slate-700'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div className="truncate">
                      <p className="font-medium truncate">{p.name}</p>
                      <p className="text-[10px] opacity-70">
                        {p.width}×{p.height}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleExportZip}
              disabled={exporting || selectedPresetIds.length === 0}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              <FileArchive className="w-4 h-4" />
              <span>
                {exporting
                  ? 'กำลังสร้างไฟล์ ZIP...'
                  : `ดาวน์โหลดทั้งหมด (${selectedPresetIds.length} ขนาด) เป็น ZIP`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
