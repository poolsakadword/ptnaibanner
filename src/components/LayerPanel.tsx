import React from 'react';
import { Canvas, FabricObject } from 'fabric';
import { Eye, EyeOff, Lock, Unlock, Trash2, Layers } from 'lucide-react';
import { getObjectData } from '../utils/canvasLayout';

interface LayerPanelProps {
  canvas: Canvas | null;
  objects: FabricObject[];
  selectedId: string | null;
  onSyncLayers: () => void;
  onSaveHistory: () => void;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({
  canvas,
  objects,
  selectedId,
  onSyncLayers,
  onSaveHistory,
}) => {
  if (!canvas) return null;

  const reversed = [...objects].reverse();

  return (
    <div className="p-4 border-t border-slate-800">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
        <Layers className="w-3.5 h-3.5" />
        <span>เลเยอร์ ({objects.length})</span>
      </div>

      {reversed.length === 0 ? (
        <p className="text-xs text-slate-500">ยังไม่มีเลเยอร์บนแบนเนอร์</p>
      ) : (
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {reversed.map((obj) => {
            const data = getObjectData(obj);
            const isSelected = data.id === selectedId;
            const isLocked = Boolean(obj.lockMovementX);
            const isVisible = obj.visible !== false;

            return (
              <div
                key={data.id}
                onClick={() => {
                  if (isVisible) {
                    canvas.setActiveObject(obj);
                    canvas.requestRenderAll();
                  }
                }}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs border transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600/20 border-indigo-500/50 text-white'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <span className="truncate flex-1">{data.layerName}</span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    obj.set('visible', !isVisible);
                    canvas.requestRenderAll();
                    onSyncLayers();
                    onSaveHistory();
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                  title={isVisible ? 'ซ่อน' : 'แสดง'}
                >
                  {isVisible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextLock = !isLocked;
                    obj.set({
                      lockMovementX: nextLock,
                      lockMovementY: nextLock,
                      lockScalingX: nextLock,
                      lockScalingY: nextLock,
                      lockRotation: nextLock,
                      hasControls: !nextLock,
                    });
                    canvas.requestRenderAll();
                    onSyncLayers();
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                  title={isLocked ? 'ปลดล็อก' : 'ล็อก'}
                >
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    canvas.remove(obj);
                    canvas.discardActiveObject();
                    canvas.requestRenderAll();
                    onSyncLayers();
                    onSaveHistory();
                  }}
                  className="p-1 text-slate-400 hover:text-rose-400"
                  title="ลบ"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
