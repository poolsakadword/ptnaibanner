import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, FabricObject } from 'fabric';
import {
  Download,
  Redo2,
  Sparkles,
  Undo2,
  AlertTriangle,
  LogOut,
  ZoomIn,
  ZoomOut,
  FolderOpen,
} from 'lucide-react';
import { AiStudioPanel } from './components/AiStudioPanel';
import { AuthGate } from './components/AuthGate';
import { ExportModal } from './components/ExportModal';
import { LayerPanel } from './components/LayerPanel';
import { ProjectsModal } from './components/ProjectsModal';
import { PropertyPanel } from './components/PropertyPanel';
import { checkAuthStatus, clearPasscode } from './utils/api';
import {
  applyVariantToCanvas,
  getObjectData,
  smartResizeObjects,
} from './utils/canvasLayout';
import { loadAutosave, saveAutosave } from './utils/storage';

export function App() {
  // Auth state
  const [authChecked, setAuthChecked] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(true);

  // Canvas state
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const fabricRef = useRef<Canvas | null>(null);

  const [canvasWidth, setCanvasWidth] = useState(1200);
  const [canvasHeight, setCanvasHeight] = useState(628);
  const [displayScale, setDisplayScale] = useState(0.6);
  const [manualZoom, setManualZoom] = useState<number | null>(null);

  const [objects, setObjects] = useState<FabricObject[]>([]);
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(
    null,
  );
  const [showExport, setShowExport] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Undo / Redo history
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const isRestoringRef = useRef(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const verifyAuth = useCallback(async () => {
    try {
      const status = await checkAuthStatus();
      setAuthRequired(status.required);
      setGeminiConfigured(status.geminiConfigured);
      setAuthenticated(true);
    } catch {
      setAuthRequired(true);
      setAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    verifyAuth();
  }, [verifyAuth]);

  const syncLayers = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    setObjects([...c.getObjects()]);
    setSelectedObject(c.getActiveObject() || null);
  }, []);

  const saveHistory = useCallback(() => {
    const c = fabricRef.current;
    if (!c || isRestoringRef.current) return;
    const json = JSON.stringify(c.toObject(['data']));
    const next = historyRef.current.slice(0, historyIndexRef.current + 1);
    if (next[next.length - 1] === json) return;
    next.push(json);
    if (next.length > 30) next.shift();
    historyRef.current = next;
    historyIndexRef.current = next.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
    saveAutosave({
      width: c.getWidth(),
      height: c.getHeight(),
      canvasJson: json,
    });
  }, []);

  const restoreHistory = useCallback(
    async (index: number) => {
      const c = fabricRef.current;
      const json = historyRef.current[index];
      if (!c || !json) return;
      isRestoringRef.current = true;
      await c.loadFromJSON(JSON.parse(json));
      c.requestRenderAll();
      historyIndexRef.current = index;
      setCanUndo(index > 0);
      setCanRedo(index < historyRef.current.length - 1);
      isRestoringRef.current = false;
      syncLayers();
    },
    [syncLayers],
  );

  // Fit canvas to stage container
  const updateFitScale = useCallback(() => {
    if (manualZoom !== null) {
      setDisplayScale(manualZoom);
      return;
    }
    const container = stageContainerRef.current;
    if (!container) return;
    const pad = 64;
    const availW = Math.max(200, container.clientWidth - pad);
    const availH = Math.max(200, container.clientHeight - pad);
    const scale = Math.min(availW / canvasWidth, availH / canvasHeight, 1);
    setDisplayScale(Math.max(0.15, scale));
  }, [canvasWidth, canvasHeight, manualZoom]);

  useEffect(() => {
    updateFitScale();
    window.addEventListener('resize', updateFitScale);
    return () => window.removeEventListener('resize', updateFitScale);
  }, [updateFitScale]);

  // Initialize Fabric.js Canvas
  useEffect(() => {
    if (!authenticated || !canvasElRef.current) return;

    const canvas = new Canvas(canvasElRef.current, {
      width: 1200,
      height: 628,
      backgroundColor: '#0f172a',
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    // Snap-to-center guides
    canvas.on('object:moving', (e) => {
      const obj = e.target;
      if (!obj) return;
      const cw = canvas.getWidth();
      const ch = canvas.getHeight();
      const center = obj.getCenterPoint();
      const snapThreshold = 10;
      if (Math.abs(center.x - cw / 2) < snapThreshold) {
        obj.setPositionByOrigin(
          { x: cw / 2, y: center.y } as unknown as FabricObject['left'] & never,
          'center',
          'center',
        );
      }
      const updatedCenter = obj.getCenterPoint();
      if (Math.abs(updatedCenter.y - ch / 2) < snapThreshold) {
        obj.setPositionByOrigin(
          { x: updatedCenter.x, y: ch / 2 } as unknown as FabricObject['left'] &
            never,
          'center',
          'center',
        );
      }
    });

    canvas.on('selection:created', syncLayers);
    canvas.on('selection:updated', syncLayers);
    canvas.on('selection:cleared', syncLayers);
    canvas.on('object:modified', () => {
      syncLayers();
      saveHistory();
    });

    // Restore autosaved project or load starter template
    const saved = loadAutosave();
    if (saved?.canvasJson && saved.width && saved.height) {
      canvas.setDimensions({ width: saved.width, height: saved.height });
      setCanvasWidth(saved.width);
      setCanvasHeight(saved.height);
      canvas.loadFromJSON(JSON.parse(saved.canvasJson)).then(() => {
        canvas.requestRenderAll();
        syncLayers();
        saveHistory();
      });
    } else {
      applyVariantToCanvas(
        canvas,
        {
          style: 'flash_sale',
          styleLabel: 'โปรแรง',
          headline: 'ลดแรงกลางเดือน สูงสุด 50%',
          subheadline: 'ช้อปครบ 599.- ส่งฟรีทั่วไทย เฉพาะวันนี้เท่านั้น',
          badgeText: 'FLASH SALE',
          ctaText: 'ช้อปเลยตอนนี้',
          palette: {
            bg: '#1e1b4b',
            accent: '#f59e0b',
            text: '#ffffff',
            ctaBg: '#4f46e5',
            ctaText: '#ffffff',
          },
          bgPrompt: '',
        },
        1200,
        628,
      ).then(() => {
        syncLayers();
        saveHistory();
      });
    }

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [authenticated, syncLayers, saveHistory]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const c = fabricRef.current;
      if (!c) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (historyIndexRef.current < historyRef.current.length - 1) {
            restoreHistory(historyIndexRef.current + 1);
          }
        } else if (historyIndexRef.current > 0) {
          restoreHistory(historyIndexRef.current - 1);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const active = c.getActiveObject();
        if (active && !(active as unknown as { isEditing?: boolean }).isEditing) {
          e.preventDefault();
          c.remove(active);
          c.discardActiveObject();
          c.requestRenderAll();
          syncLayers();
          saveHistory();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [restoreHistory, saveHistory, syncLayers]);

  const handleResizeCanvas = (
    newW: number,
    newH: number,
    smart: boolean,
  ) => {
    const c = fabricRef.current;
    if (!c) return;
    c.setDimensions({ width: newW, height: newH });
    if (smart) {
      smartResizeObjects(c, newW, newH);
    }
    c.requestRenderAll();
    setCanvasWidth(newW);
    setCanvasHeight(newH);
    setManualZoom(null);
    syncLayers();
    saveHistory();
  };

  const handleLoadProject = async (
    width: number,
    height: number,
    canvasJson: string,
  ) => {
    const c = fabricRef.current;
    if (!c) return;
    isRestoringRef.current = true;
    c.setDimensions({ width, height });
    setCanvasWidth(width);
    setCanvasHeight(height);
    setManualZoom(null);
    await c.loadFromJSON(JSON.parse(canvasJson));
    c.requestRenderAll();
    isRestoringRef.current = false;
    syncLayers();
    saveHistory();
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        กำลังโหลดสตูดิโอ...
      </div>
    );
  }

  if (authRequired && !authenticated) {
    return <AuthGate onAuthenticated={verifyAuth} />;
  }

  const selectedId = selectedObject ? getObjectData(selectedObject).id : null;

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/90 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">
              PTN Studio
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!geminiConfigured && (
            <div className="hidden md:flex items-center gap-1.5 text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 px-3 py-1 rounded-full">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>ยังไม่ได้ตั้งค่า GEMINI_API_KEY</span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-300">
            <span>
              {canvasWidth} × {canvasHeight} px
            </span>
          </div>

          <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
            <button
              onClick={() => canUndo && restoreHistory(historyIndexRef.current - 1)}
              disabled={!canUndo}
              title="ย้อนกลับ (Ctrl+Z)"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => canRedo && restoreHistory(historyIndexRef.current + 1)}
              disabled={!canRedo}
              title="ทำซ้ำ (Ctrl+Shift+Z)"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setShowProjects(true)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">โปรเจกต์ & แบรนด์</span>
          </button>

          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-lg shadow-indigo-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          {authRequired && (
            <button
              onClick={() => {
                clearPasscode();
                setAuthenticated(false);
              }}
              title="ออกจากระบบ"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Error Toast */}
      {errorMsg && (
        <div className="bg-rose-500/15 border-b border-rose-500/30 text-rose-300 px-4 py-2 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            onClick={() => setErrorMsg('')}
            className="text-rose-200 underline ml-4 cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Main 3-Column Studio Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left: AI & Assets */}
        <aside className="w-80 border-r border-slate-800 bg-slate-900/50 shrink-0 flex flex-col min-h-0">
          <AiStudioPanel
            canvas={fabricRef.current}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            onResizeCanvas={handleResizeCanvas}
            onSyncLayers={syncLayers}
            onSaveHistory={saveHistory}
            onError={setErrorMsg}
          />
        </aside>

        {/* Center: Canvas Stage */}
        <main
          ref={stageContainerRef}
          className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-auto p-8"
        >
          <div
            style={{
              width: canvasWidth * displayScale,
              height: canvasHeight * displayScale,
            }}
            className="relative shadow-2xl shadow-black/70 ring-1 ring-white/10 shrink-0"
          >
            <div
              style={{
                width: canvasWidth,
                height: canvasHeight,
                transform: `scale(${displayScale})`,
                transformOrigin: 'top left',
              }}
            >
              <canvas ref={canvasElRef} />
            </div>
          </div>

          {/* Bottom-right Zoom Bar */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-full px-3 py-1.5 flex items-center gap-2 text-xs text-slate-300 shadow-xl">
            <button
              onClick={() =>
                setManualZoom(Math.max(0.15, Number((displayScale - 0.1).toFixed(2))))
              }
              className="p-1 hover:text-white cursor-pointer"
              title="ซูมออก"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setManualZoom(null)}
              className="font-mono min-w-[48px] text-center hover:text-indigo-400 cursor-pointer"
              title="คลิกเพื่อปรับพอดีจอ"
            >
              {Math.round(displayScale * 100)}%
            </button>
            <button
              onClick={() =>
                setManualZoom(Math.min(1.5, Number((displayScale + 0.1).toFixed(2))))
              }
              className="p-1 hover:text-white cursor-pointer"
              title="ซูมเข้า"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </main>

        {/* Right: Properties & Layers */}
        <aside className="w-72 border-l border-slate-800 bg-slate-900/50 shrink-0 flex flex-col min-h-0 overflow-y-auto">
          <div className="flex-1">
            <PropertyPanel
              canvas={fabricRef.current}
              selectedObject={selectedObject}
              canvasWidth={canvasWidth}
              canvasHeight={canvasHeight}
              onSyncLayers={syncLayers}
              onSaveHistory={saveHistory}
            />
          </div>
          <LayerPanel
            canvas={fabricRef.current}
            objects={objects}
            selectedId={selectedId}
            onSyncLayers={syncLayers}
            onSaveHistory={saveHistory}
          />
        </aside>
      </div>

      {showExport && (
        <ExportModal
          canvas={fabricRef.current}
          currentWidth={canvasWidth}
          currentHeight={canvasHeight}
          onClose={() => setShowExport(false)}
        />
      )}

      {showProjects && (
        <ProjectsModal
          canvas={fabricRef.current}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          onLoadProject={handleLoadProject}
          onSyncLayers={syncLayers}
          onSaveHistory={saveHistory}
          onClose={() => setShowProjects(false)}
        />
      )}
    </div>
  );
}

export default App;
