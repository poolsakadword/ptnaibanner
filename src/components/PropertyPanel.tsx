import React, { useEffect, useState } from 'react';
import { Canvas, FabricObject, Group, Rect, Textbox } from 'fabric';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  Type,
  Tag,
  MousePointerClick,
} from 'lucide-react';
import { THAI_FONTS } from '../constants/presets';
import {
  addBadgeGroup,
  addCtaGroup,
  addTextLayer,
  getObjectData,
  makeShadow,
} from '../utils/canvasLayout';

interface PropertyPanelProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  canvasWidth: number;
  canvasHeight: number;
  onSyncLayers: () => void;
  onSaveHistory: () => void;
}

export const PropertyPanel: React.FC<PropertyPanelProps> = ({
  canvas,
  selectedObject,
  canvasWidth,
  canvasHeight,
  onSyncLayers,
  onSaveHistory,
}) => {
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  useEffect(() => {
    refresh();
  }, [selectedObject]);

  if (!canvas) return null;

  const handleAddText = () => {
    const tb = addTextLayer(canvas, 'ข้อความใหม่', {
      left: canvasWidth * 0.1,
      top: canvasHeight * 0.4,
      width: Math.min(480, canvasWidth * 0.7),
      fontSize: Math.max(20, Math.round(Math.min(canvasWidth, canvasHeight) * 0.06)),
      fontFamily: 'Prompt',
      fill: '#ffffff',
      shadow: true,
    });
    canvas.setActiveObject(tb);
    canvas.requestRenderAll();
    onSyncLayers();
    onSaveHistory();
  };

  const handleAddBadge = () => {
    const grp = addBadgeGroup(canvas, 'ลดสูงสุด 50%', {
      left: canvasWidth * 0.1,
      top: canvasHeight * 0.15,
      bgColor: '#f59e0b',
      textColor: '#0f172a',
      fontSize: Math.max(14, Math.round(Math.min(canvasWidth, canvasHeight) * 0.032)),
    });
    canvas.setActiveObject(grp);
    canvas.requestRenderAll();
    onSyncLayers();
    onSaveHistory();
  };

  const handleAddCta = () => {
    const grp = addCtaGroup(canvas, 'ช้อปเลยทันที', {
      left: canvasWidth * 0.1,
      top: canvasHeight * 0.72,
      bgColor: '#6366f1',
      textColor: '#ffffff',
      fontSize: Math.max(14, Math.round(Math.min(canvasWidth, canvasHeight) * 0.036)),
    });
    canvas.setActiveObject(grp);
    canvas.requestRenderAll();
    onSyncLayers();
    onSaveHistory();
  };

  if (!selectedObject) {
    const currentBg =
      typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : '#0f172a';

    return (
      <div className="p-4 space-y-5 text-sm">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            เพิ่มองค์ประกอบบนแบนเนอร์
          </h3>
          <div className="grid grid-cols-1 gap-2">
            <button
              onClick={handleAddText}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 transition cursor-pointer text-left"
            >
              <Type className="w-4 h-4 text-indigo-400" />
              <span>เพิ่มข้อความภาษาไทย</span>
              <Plus className="w-3.5 h-3.5 ml-auto text-slate-500" />
            </button>
            <button
              onClick={handleAddBadge}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 transition cursor-pointer text-left"
            >
              <Tag className="w-4 h-4 text-amber-400" />
              <span>เพิ่มป้ายโปรโมชั่น (Badge)</span>
              <Plus className="w-3.5 h-3.5 ml-auto text-slate-500" />
            </button>
            <button
              onClick={handleAddCta}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 transition cursor-pointer text-left"
            >
              <MousePointerClick className="w-4 h-4 text-emerald-400" />
              <span>เพิ่มปุ่ม CTA (เช่น ช้อปเลย)</span>
              <Plus className="w-3.5 h-3.5 ml-auto text-slate-500" />
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            สีพื้นหลัง Canvas
          </h3>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={currentBg}
              onChange={(e) => {
                canvas.backgroundColor = e.target.value;
                canvas.requestRenderAll();
                refresh();
                onSaveHistory();
              }}
              className="w-10 h-10 rounded-lg bg-transparent border border-slate-700 cursor-pointer"
            />
            <span className="font-mono text-xs text-slate-300 uppercase">
              {currentBg}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          คลิกที่ข้อความ รูปภาพ หรือปุ่มบนแบนเนอร์ เพื่อแก้ไขฟอนต์ สี และตำแหน่ง
        </p>
      </div>
    );
  }

  const data = getObjectData(selectedObject);
  const isText = selectedObject instanceof Textbox;
  const isGroup = selectedObject instanceof Group;

  const groupObjects = isGroup ? selectedObject.getObjects() : [];
  const groupRect = groupObjects.find((o) => o instanceof Rect) as Rect | undefined;
  const groupText = groupObjects.find((o) => o instanceof Textbox) as
    | Textbox
    | undefined;

  const updateProp = (fn: () => void) => {
    fn();
    selectedObject.setCoords();
    canvas.requestRenderAll();
    refresh();
    onSyncLayers();
    onSaveHistory();
  };

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <p className="text-xs text-indigo-400 font-medium">กำลังแก้ไข</p>
          <p className="font-semibold text-white truncate max-w-[170px]">
            {data.layerName}
          </p>
        </div>
        <button
          onClick={() => {
            canvas.remove(selectedObject);
            canvas.discardActiveObject();
            canvas.requestRenderAll();
            onSyncLayers();
            onSaveHistory();
          }}
          title="ลบเลเยอร์นี้"
          className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Textbox Controls */}
      {isText && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">ข้อความ</label>
            <textarea
              rows={2}
              value={selectedObject.text || ''}
              onChange={(e) =>
                updateProp(() => {
                  selectedObject.set('text', e.target.value);
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">ฟอนต์ภาษาไทย</label>
            <select
              value={selectedObject.fontFamily || 'Prompt'}
              onChange={(e) =>
                updateProp(() => {
                  selectedObject.set('fontFamily', e.target.value);
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {THAI_FONTS.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1">ขนาด (px)</label>
              <input
                type="number"
                min={10}
                max={240}
                value={Math.round(selectedObject.fontSize || 32)}
                onChange={(e) =>
                  updateProp(() => {
                    selectedObject.set('fontSize', Number(e.target.value) || 24);
                  })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">สีตัวอักษร</label>
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
                <input
                  type="color"
                  value={
                    typeof selectedObject.fill === 'string'
                      ? selectedObject.fill
                      : '#ffffff'
                  }
                  onChange={(e) =>
                    updateProp(() => {
                      selectedObject.set('fill', e.target.value);
                    })
                  }
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-300">
                  {typeof selectedObject.fill === 'string'
                    ? selectedObject.fill
                    : '#ffffff'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">การจัดวางข้อความ</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['left', 'center', 'right'] as const).map((align) => (
                <button
                  key={align}
                  onClick={() =>
                    updateProp(() => {
                      selectedObject.set('textAlign', align);
                    })
                  }
                  className={`py-1.5 rounded-lg border flex items-center justify-center cursor-pointer ${
                    selectedObject.textAlign === align
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {align === 'left' && <AlignLeft className="w-4 h-4" />}
                  {align === 'center' && <AlignCenter className="w-4 h-4" />}
                  {align === 'right' && <AlignRight className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(selectedObject.shadow)}
              onChange={(e) =>
                updateProp(() => {
                  selectedObject.set(
                    'shadow',
                    e.target.checked ? makeShadow(0.45, 14, 4) : undefined,
                  );
                })
              }
              className="rounded border-slate-600"
            />
            <span>เปิดเงาตัวอักษร (Drop Shadow)</span>
          </label>
        </div>
      )}

      {/* Group (Badge / CTA) Controls */}
      {isGroup && groupText && groupRect && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">ข้อความในป้าย/ปุ่ม</label>
            <input
              type="text"
              value={groupText.text || ''}
              onChange={(e) =>
                updateProp(() => {
                  groupText.set('text', e.target.value);
                  selectedObject.set('dirty', true);
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1">สีพื้นปุ่ม</label>
              <input
                type="color"
                value={
                  typeof groupRect.fill === 'string' ? groupRect.fill : '#6366f1'
                }
                onChange={(e) =>
                  updateProp(() => {
                    groupRect.set('fill', e.target.value);
                    selectedObject.set('dirty', true);
                  })
                }
                className="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">สีตัวอักษร</label>
              <input
                type="color"
                value={
                  typeof groupText.fill === 'string' ? groupText.fill : '#ffffff'
                }
                onChange={(e) =>
                  updateProp(() => {
                    groupText.set('fill', e.target.value);
                    selectedObject.set('dirty', true);
                  })
                }
                className="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Common Opacity & Layer Order */}
      <div className="pt-3 border-t border-slate-800 space-y-3">
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>ความทึบแสง (Opacity)</span>
            <span>{Math.round((selectedObject.opacity ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={selectedObject.opacity ?? 1}
            onChange={(e) =>
              updateProp(() => {
                selectedObject.set('opacity', Number(e.target.value));
              })
            }
            className="w-full accent-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() =>
              updateProp(() => {
                canvas.bringObjectForward(selectedObject);
              })
            }
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>เลื่อนขึ้น</span>
          </button>
          <button
            onClick={() =>
              updateProp(() => {
                canvas.sendObjectBackwards(selectedObject);
              })
            }
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>เลื่อนลง</span>
          </button>
        </div>
      </div>
    </div>
  );
};
