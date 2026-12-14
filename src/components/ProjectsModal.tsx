import React, { useRef, useState } from 'react';
import { Canvas, Textbox } from 'fabric';
import {
  FolderOpen,
  Palette,
  Save,
  Trash2,
  Upload,
  Download,
  X,
  Check,
  ImagePlus,
} from 'lucide-react';
import { THAI_FONTS } from '../constants/presets';
import { PTN_LOGO_PRESETS } from '../constants/templates';
import { addImageToCanvas, getObjectData } from '../utils/canvasLayout';
import {
  BrandKit,
  SavedProject,
  deleteProjectItem,
  listSavedProjects,
  loadBrandKit,
  saveBrandKit,
  saveProjectItem,
} from '../utils/storage';

interface ProjectsModalProps {
  canvas: Canvas | null;
  canvasWidth: number;
  canvasHeight: number;
  onLoadProject: (width: number, height: number, canvasJson: string) => Promise<void>;
  onSyncLayers: () => void;
  onSaveHistory: () => void;
  onClose: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  canvas,
  canvasWidth,
  canvasHeight,
  onLoadProject,
  onSyncLayers,
  onSaveHistory,
  onClose,
}) => {
  const [tab, setTab] = useState<'projects' | 'brandkit'>('projects');
  const [projects, setProjects] = useState<SavedProject[]>(() =>
    listSavedProjects(),
  );
  const [projectName, setProjectName] = useState('แบนเนอร์โปรโมชั่นใหม่');
  const [brandKit, setBrandKit] = useState<BrandKit>(() => loadBrandKit());
  const [savedNotice, setSavedNotice] = useState('');

  const importInputRef = useRef<HTMLInputElement>(null);
  const brandLogoRef = useRef<HTMLInputElement>(null);

  if (!canvas) return null;

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    const json = JSON.stringify(canvas.toObject(['data']));
    const thumb = canvas.toDataURL({
      format: 'jpeg',
      quality: 0.6,
      multiplier: Math.min(0.25, 240 / canvasWidth),
    });

    const item: SavedProject = {
      id: `prj_${Date.now()}`,
      name: projectName.trim(),
      width: canvasWidth,
      height: canvasHeight,
      updatedAt: new Date().toLocaleString('th-TH'),
      canvasJson: json,
      thumbnail: thumb,
    };

    const next = saveProjectItem(item);
    setProjects(next);
    setSavedNotice('บันทึกโปรเจกต์เรียบร้อยแล้ว');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleExportJson = () => {
    const payload = {
      app: 'PTN Studio',
      version: 1,
      name: projectName.trim() || 'ptn-banner',
      width: canvasWidth,
      height: canvasHeight,
      canvas: canvas.toObject(['data']),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(projectName.trim() || 'ptn-banner').replace(/\s+/g, '-')}.ptn.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.canvas && parsed?.width && parsed?.height) {
          await onLoadProject(
            parsed.width,
            parsed.height,
            JSON.stringify(parsed.canvas),
          );
          onClose();
        }
      } catch {
        setSavedNotice('ไฟล์โปรเจกต์ไม่ถูกต้อง');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleBrandLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const next = { ...brandKit, logoDataUrl: reader.result };
        setBrandKit(next);
        saveBrandKit(next);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveBrandKit = () => {
    saveBrandKit(brandKit);
    setSavedNotice('บันทึก Brand Kit เรียบร้อยแล้ว');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleApplyBrandKit = async () => {
    saveBrandKit(brandKit);
    canvas.backgroundColor = brandKit.primaryBg;

    for (const obj of canvas.getObjects()) {
      const { role } = getObjectData(obj);
      if (obj instanceof Textbox) {
        if (role === 'headline') {
          obj.set({
            fontFamily: brandKit.fontFamily,
            fill: brandKit.textColor,
          });
        } else if (role === 'subheadline') {
          obj.set({ fill: brandKit.textColor });
        }
      }
    }

    if (brandKit.logoDataUrl) {
      const hasLogo = canvas
        .getObjects()
        .some((o) => getObjectData(o).role === 'logo');
      if (!hasLogo) {
        await addImageToCanvas(
          canvas,
          brandKit.logoDataUrl,
          'logo',
          'โลโก้แบรนด์',
          canvasWidth,
          canvasHeight,
        );
      }
    }

    canvas.requestRenderAll();
    onSyncLayers();
    onSaveHistory();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'projects'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>โปรเจกต์ที่บันทึกไว้ ({projects.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('brandkit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'brandkit'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Brand Kit (ชุดสีและโลโก้)</span>
            </button>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedNotice && (
          <div className="bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 px-6 py-2 text-xs flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'projects' ? (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveCurrent}
                className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
              >
                <label className="block text-xs font-semibold text-slate-300">
                  บันทึกแบนเนอร์ปัจจุบันลงเครื่อง
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="ตั้งชื่อโปรเจกต์..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>บันทึก</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>ส่งออกไฟล์ (.ptn.json)</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    <span>นำเข้าไฟล์โปรเจกต์</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-400">
                  รายการที่บันทึกไว้ (Auto-save ทำงานอัตโนมัติ)
                </p>
                {projects.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-800 rounded-xl">
                    ยังไม่มีโปรเจกต์ที่บันทึกไว้
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex gap-3 items-center"
                      >
                        {p.thumbnail && (
                          <img
                            src={p.thumbnail}
                            alt={p.name}
                            className="w-20 h-14 object-cover rounded-lg border border-slate-800 shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {p.width}×{p.height} px
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {p.updatedAt}
                          </p>
                          <div className="flex gap-1.5 mt-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await onLoadProject(p.width, p.height, p.canvasJson);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-[11px] text-white font-medium cursor-pointer"
                            >
                              เปิดงานนี้
                            </button>
                            <button
                              type="button"
                              onClick={() => setProjects(deleteProjectItem(p.id))}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              title="ลบ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  ชื่อแบรนด์
                </label>
                <input
                  type="text"
                  value={brandKit.brandName}
                  onChange={(e) =>
                    setBrandKit({ ...brandKit, brandName: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    สีพื้นหลังหลัก
                  </label>
                  <input
                    type="color"
                    value={brandKit.primaryBg}
                    onChange={(e) =>
                      setBrandKit({ ...brandKit, primaryBg: e.target.value })
                    }
                    className="w-full h-10 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    สีเน้น (Accent)
                  </label>
                  <input
                    type="color"
                    value={brandKit.accentColor}
                    onChange={(e) =>
                      setBrandKit({ ...brandKit, accentColor: e.target.value })
                    }
                    className="w-full h-10 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    สีตัวอักษร
                  </label>
                  <input
                    type="color"
                    value={brandKit.textColor}
                    onChange={(e) =>
                      setBrandKit({ ...brandKit, textColor: e.target.value })
                    }
                    className="w-full h-10 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  ฟอนต์ประจำแบรนด์
                </label>
                <select
                  value={brandKit.fontFamily}
                  onChange={(e) =>
                    setBrandKit({ ...brandKit, fontFamily: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {THAI_FONTS.map((f) => (
                    <option key={f.family} value={f.family}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  โลโก้ประจำแบรนด์ (บันทึกไว้ใช้ซ้ำได้)
                </label>
                <input
                  ref={brandLogoRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBrandLogoUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  {brandKit.logoDataUrl && (
                    <div className="checkerboard-bg w-16 h-16 rounded-xl p-1.5 flex items-center justify-center border border-slate-700">
                      <img
                        src={brandKit.logoDataUrl}
                        alt="Brand logo"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => brandLogoRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-emerald-400" />
                    <span>
                      {brandKit.logoDataUrl ? 'เปลี่ยนโลโก้' : 'อัปโหลดโลโก้'}
                    </span>
                  </button>
                  {PTN_LOGO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const next = { ...brandKit, logoDataUrl: preset.url };
                        setBrandKit(next);
                        saveBrandKit(next);
                      }}
                      className="checkerboard-bg w-12 h-12 rounded-xl p-1 border border-slate-700 hover:border-indigo-500 flex items-center justify-center cursor-pointer"
                      title={preset.name}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleSaveBrandKit}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
                >
                  บันทึก Brand Kit
                </button>
                <button
                  type="button"
                  onClick={handleApplyBrandKit}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                >
                  ใช้กับแบนเนอร์นี้ทันที
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
