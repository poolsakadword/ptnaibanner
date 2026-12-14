import React, { useRef, useState } from 'react';
import { Canvas } from 'fabric';
import {
  Sparkles,
  ImagePlus,
  Scissors,
  Maximize2,
  Wand2,
  Loader2,
  Upload,
  CheckCircle2,
  Crop,
  Camera,
  LayoutTemplate,
  QrCode,
  Tag,
  Shapes,
} from 'lucide-react';
import { ECOM_STICKERS, PTN_LOGO_PRESETS, THAI_TEMPLATES } from '../constants/templates';
import {
  addPriceTagGroup,
  addQrCodeToCanvas,
  addShapeElement,
  addStickerBadge,
} from '../utils/elements';
import { ImagePrepModal } from './ImagePrepModal';
import { BANNER_PRESETS, pickClosestAspectRatio } from '../constants/presets';
import { BannerPreset, CopyVariant } from '../types/banner';
import { generateBackgroundImage, generateBannerCopies } from '../utils/api';
import {
  removeBackgroundWithAi,
  removeSolidBackground,
} from '../utils/bgRemover';
import {
  addImageToCanvas,
  applyVariantToCanvas,
  setCanvasBackgroundImage,
} from '../utils/canvasLayout';

interface AiStudioPanelProps {
  canvas: Canvas | null;
  canvasWidth: number;
  canvasHeight: number;
  onResizeCanvas: (width: number, height: number, smart: boolean) => void;
  onSyncLayers: () => void;
  onSaveHistory: () => void;
  onError: (msg: string) => void;
}

type TabKey = 'ai' | 'assets' | 'templates' | 'sizes';

export const AiStudioPanel: React.FC<AiStudioPanelProps> = ({
  canvas,
  canvasWidth,
  canvasHeight,
  onResizeCanvas,
  onSyncLayers,
  onSaveHistory,
  onError,
}) => {
  const [tab, setTab] = useState<TabKey>('ai');

  // AI Form state
  const [productName, setProductName] = useState('เซรั่มวิตามินซีเข้มข้น');
  const [promotion, setPromotion] = useState('ลดสูงสุด 50% ส่งฟรีทั่วไทย');
  const [targetAudience, setTargetAudience] = useState('คนทำงาน วัย 22-40 ปี');
  const [brandTone, setBrandTone] = useState('ทันสมัย น่าเชื่อถือ');
  const [variants, setVariants] = useState<CopyVariant[]>([]);
  const [loadingCopy, setLoadingCopy] = useState(false);
  const [loadingBgIdx, setLoadingBgIdx] = useState<number | null>(null);
  const [customBgPrompt, setCustomBgPrompt] = useState('');
  const [loadingCustomBg, setLoadingCustomBg] = useState(false);
  const [imageProvider, setImageProvider] = useState<'cloudflare' | 'gemini'>(
    'cloudflare',
  );

  // Asset / BG Removal state
  const [rawProductUrl, setRawProductUrl] = useState<string>('');
  const [cleanProductUrl, setCleanProductUrl] = useState<string>('');
  const [tolerance, setTolerance] = useState<number>(36);
  const [removingBg, setRemovingBg] = useState(false);
  const [bgProgress, setBgProgress] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const [rawLogoUrl, setRawLogoUrl] = useState<string>('');
  const [prepTarget, setPrepTarget] = useState<'product' | 'logo' | null>(null);
  const [scenePreset, setScenePreset] = useState<string>(
    'Luxury white marble podium, soft studio rim lighting, warm champagne bokeh background',
  );
  const [generatingScene, setGeneratingScene] = useState(false);
  const productInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Custom size state
  const [customW, setCustomW] = useState(canvasWidth);
  const [customH, setCustomH] = useState(canvasHeight);
  const [smartResize, setSmartResize] = useState(true);

  // Templates & Decor elements state
  const [oldPriceInput, setOldPriceInput] = useState('จาก 990.-');
  const [newPriceInput, setNewPriceInput] = useState('เหลือ 490.-');
  const [qrUrlInput, setQrUrlInput] = useState('https://ptnstudio.pages.dev');
  const [shapeColor, setShapeColor] = useState('#6366f1');

  const handleGenerateCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;
    setLoadingCopy(true);
    onError('');
    try {
      const res = await generateBannerCopies({
        productName: productName.trim(),
        promotion: promotion.trim(),
        targetAudience: targetAudience.trim(),
        brandTone: brandTone.trim(),
        bannerSizeLabel: `${canvasWidth}x${canvasHeight}`,
      });
      setVariants(res.variants || []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'ไม่สามารถสร้างข้อความได้');
    } finally {
      setLoadingCopy(false);
    }
  };

  const handleApplyVariant = async (
    variant: CopyVariant,
    idx: number,
    withAiBg: boolean,
  ) => {
    if (!canvas) return;
    setLoadingBgIdx(idx);
    onError('');
    try {
      let bgUrl: string | undefined;
      if (withAiBg && variant.bgPrompt) {
        const aspectRatio = pickClosestAspectRatio(canvasWidth, canvasHeight);
        const imgRes = await generateBackgroundImage({
          prompt: variant.bgPrompt,
          aspectRatio,
          provider: imageProvider,
        });
        bgUrl = imgRes.dataUrl;
      }
      await applyVariantToCanvas(
        canvas,
        variant,
        canvasWidth,
        canvasHeight,
        bgUrl,
      );
      onSyncLayers();
      onSaveHistory();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'ไม่สามารถใช้เทมเพลตนี้ได้');
    } finally {
      setLoadingBgIdx(null);
    }
  };

  const handleGenerateCustomBg = async () => {
    if (!canvas || !customBgPrompt.trim()) return;
    setLoadingCustomBg(true);
    onError('');
    try {
      const aspectRatio = pickClosestAspectRatio(canvasWidth, canvasHeight);
      const imgRes = await generateBackgroundImage({
        prompt: customBgPrompt.trim(),
        aspectRatio,
        provider: imageProvider,
      });
      await setCanvasBackgroundImage(
        canvas,
        imgRes.dataUrl,
        canvasWidth,
        canvasHeight,
      );
      onSyncLayers();
      onSaveHistory();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'สร้างภาพพื้นหลังไม่สำเร็จ');
    } finally {
      setLoadingCustomBg(false);
    }
  };

  const handleFileRead = (file: File, cb: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleProductUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleFileRead(file, (url) => {
      setRawProductUrl(url);
      setCleanProductUrl('');
    });
    e.target.value = '';
  };

  const handleRemoveBgAi = async () => {
    if (!rawProductUrl) return;
    setRemovingBg(true);
    setBgProgress({ percent: 0, label: 'กำลังเตรียมโมเดล AI...' });
    onError('');
    try {
      const result = await removeBackgroundWithAi(
        rawProductUrl,
        (percent, label) => setBgProgress({ percent, label }),
      );
      setCleanProductUrl(result);
    } catch (err) {
      onError(
        err instanceof Error
          ? `AI ลบพื้นหลังไม่สำเร็จ: ${err.message}`
          : 'AI ลบพื้นหลังไม่สำเร็จ',
      );
    } finally {
      setRemovingBg(false);
      setBgProgress(null);
    }
  };

  const handleRemoveBgFast = async () => {
    if (!rawProductUrl) return;
    setRemovingBg(true);
    try {
      const result = await removeSolidBackground(rawProductUrl, tolerance);
      setCleanProductUrl(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'ลบพื้นหลังไม่สำเร็จ');
    } finally {
      setRemovingBg(false);
    }
  };

  const handleAddProductToCanvas = async () => {
    if (!canvas) return;
    const src = cleanProductUrl || rawProductUrl;
    if (!src) return;
    await addImageToCanvas(
      canvas,
      src,
      'product',
      'รูปสินค้า',
      canvasWidth,
      canvasHeight,
    );
    onSyncLayers();
    onSaveHistory();
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleFileRead(file, (url) => {
      setRawLogoUrl(url);
    });
    e.target.value = '';
  };

  const handleAddLogoToCanvas = async () => {
    if (!canvas || !rawLogoUrl) return;
    await addImageToCanvas(
      canvas,
      rawLogoUrl,
      'logo',
      'โลโก้แบรนด์',
      canvasWidth,
      canvasHeight,
    );
    onSyncLayers();
    onSaveHistory();
  };

  const handleGenerateProductScene = async () => {
    if (!canvas) return;
    const productSrc = cleanProductUrl || rawProductUrl;
    if (!productSrc) return;
    setGeneratingScene(true);
    onError('');
    try {
      const aspectRatio = pickClosestAspectRatio(canvasWidth, canvasHeight);
      const imgRes = await generateBackgroundImage({
        prompt: `${scenePreset}, commercial product display stage on the right side, generous empty space on the left for text`,
        aspectRatio,
        provider: imageProvider,
      });
      await setCanvasBackgroundImage(
        canvas,
        imgRes.dataUrl,
        canvasWidth,
        canvasHeight,
      );
      await addImageToCanvas(
        canvas,
        productSrc,
        'product',
        'รูปสินค้า',
        canvasWidth,
        canvasHeight,
      );
      onSyncLayers();
      onSaveHistory();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'สร้างฉากสินค้าไม่สำเร็จ');
    } finally {
      setGeneratingScene(false);
    }
  };

  const selectPreset = (preset: BannerPreset) => {
    setCustomW(preset.width);
    setCustomH(preset.height);
    onResizeCanvas(preset.width, preset.height, smartResize);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/60">
        <button
          onClick={() => setTab('ai')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold border-b-2 transition cursor-pointer ${
            tab === 'ai'
              ? 'border-indigo-500 text-indigo-300 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI</span>
        </button>
        <button
          onClick={() => setTab('assets')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold border-b-2 transition cursor-pointer ${
            tab === 'assets'
              ? 'border-indigo-500 text-indigo-300 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>สินค้า</span>
        </button>
        <button
          onClick={() => setTab('templates')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold border-b-2 transition cursor-pointer ${
            tab === 'templates'
              ? 'border-indigo-500 text-indigo-300 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          <span>เทมเพลต</span>
        </button>
        <button
          onClick={() => setTab('sizes')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold border-b-2 transition cursor-pointer ${
            tab === 'sizes'
              ? 'border-indigo-500 text-indigo-300 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>ขนาด</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'ai' && (
          <>
            <form onSubmit={handleGenerateCopy} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  สินค้า / บริการ *
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="เช่น กาแฟสกัดเย็นออร์แกนิก"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  โปรโมชั่น / จุดเด่น
                </label>
                <input
                  type="text"
                  value={promotion}
                  onChange={(e) => setPromotion(e.target.value)}
                  placeholder="เช่น ซื้อ 1 แถม 1 เฉพาะวันนี้"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    กลุ่มเป้าหมาย
                  </label>
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    โทนแบรนด์
                  </label>
                  <input
                    type="text"
                    value={brandTone}
                    onChange={(e) => setBrandTone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingCopy || !productName.trim()}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer shadow-lg shadow-indigo-500/20"
              >
                {loadingCopy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gemini กำลังคิด 3 สไตล์...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>ให้ Gemini คิดข้อความ & ธีม 3 สไตล์</span>
                  </>
                )}
              </button>
            </form>

            {/* Image Engine Selector */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-400">
                ตัวสร้างภาพพื้นหลัง AI
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setImageProvider('cloudflare')}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    imageProvider === 'cloudflare'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Cloudflare AI (ฟรี)
                </button>
                <button
                  type="button"
                  onClick={() => setImageProvider('gemini')}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    imageProvider === 'gemini'
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Gemini (Billing)
                </button>
              </div>
            </div>

            {/* Copy Variants */}
            {variants.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <p className="text-xs font-semibold text-slate-300">
                  เลือกสไตล์ที่ชอบ:
                </p>
                {variants.map((v, idx) => (
                  <div
                    key={`${v.style}-${idx}`}
                    className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">
                        {v.styleLabel || v.style}
                      </span>
                      <div className="flex items-center gap-1">
                        {[v.palette.bg, v.palette.accent, v.palette.ctaBg].map(
                          (c, i) => (
                            <span
                              key={i}
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: c }}
                            />
                          ),
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-bold text-white leading-snug">
                      {v.headline}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {v.subheadline}
                    </p>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={loadingBgIdx !== null}
                        onClick={() => handleApplyVariant(v, idx, true)}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                      >
                        {loadingBgIdx === idx ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>จัดวาง + สร้างภาพพื้นหลัง AI</span>
                      </button>
                      <button
                        type="button"
                        disabled={loadingBgIdx !== null}
                        onClick={() => handleApplyVariant(v, idx, false)}
                        className="px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 py-1.5 rounded-lg text-[11px] cursor-pointer"
                      >
                        เฉพาะข้อความ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Custom AI Background Prompt */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                สร้างเฉพาะภาพพื้นหลัง (Custom Prompt)
              </label>
              <textarea
                rows={2}
                value={customBgPrompt}
                onChange={(e) => setCustomBgPrompt(e.target.value)}
                placeholder="เช่น Minimalist marble podium with soft warm sunlight and botanical shadows"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={loadingCustomBg || !customBgPrompt.trim()}
                onClick={handleGenerateCustomBg}
                className="w-full flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 py-2 rounded-xl text-xs font-medium cursor-pointer"
              >
                {loadingCustomBg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>สร้างภาพพื้นหลังด้วย Gemini</span>
              </button>
            </div>
          </>
        )}

        {tab === 'assets' && (
          <div className="space-y-5">
            {/* Product Upload + BG Remover */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                1. รูปสินค้า (พร้อมลบพื้นหลังอัตโนมัติ)
              </h3>
              <input
                ref={productInputRef}
                type="file"
                accept="image/*"
                onChange={handleProductUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => productInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-indigo-500 bg-slate-950/60 rounded-xl py-4 text-xs text-slate-300 transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-indigo-400" />
                <span>อัปโหลดรูปสินค้า (PNG / JPG / WebP)</span>
              </button>

              {rawProductUrl && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-3">
                  <div className="checkerboard-bg rounded-lg h-36 flex items-center justify-center overflow-hidden p-2">
                    <img
                      src={cleanProductUrl || rawProductUrl}
                      alt="Product preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  {bgProgress && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-amber-300">
                        <span>{bgProgress.label}</span>
                        <span>{bgProgress.percent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-200"
                          style={{ width: `${bgProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleRemoveBgAi}
                      disabled={removingBg}
                      className="flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold py-2 rounded-lg text-xs cursor-pointer"
                    >
                      {removingBg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{removingBg ? 'กำลังตัด...' : 'AI ลบพื้นหลังเนียน'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrepTarget('product')}
                      className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg text-xs cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5 text-sky-400" />
                      <span>ตัดขอบ/ยางลบ</span>
                    </button>
                  </div>

                  <details className="text-[11px] text-slate-400 bg-slate-900/60 rounded-lg px-2.5 py-1.5 border border-slate-800/80">
                    <summary className="cursor-pointer select-none hover:text-slate-200">
                      ตัวเลือกเสริม: ลบสีพื้นแบบเร็ว (ภาพพื้นขาว/สีเดียว)
                    </summary>
                    <div className="pt-2 space-y-2">
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                          <span>ความแรง (Tolerance)</span>
                          <span>{tolerance}</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={90}
                          value={tolerance}
                          onChange={(e) => setTolerance(Number(e.target.value))}
                          className="w-full accent-indigo-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveBgFast}
                        disabled={removingBg}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 py-1.5 rounded-lg text-xs cursor-pointer"
                      >
                        <Scissors className="w-3.5 h-3.5 text-amber-400" />
                        <span>ลบสีพื้นแบบเร็ว</span>
                      </button>
                    </div>
                  </details>

                  <button
                    type="button"
                    onClick={handleAddProductToCanvas}
                    className="w-full flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>วางรูปสินค้าลงแบนเนอร์</span>
                  </button>

                  {/* AI Product Scene Presets */}
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5" />
                        <span>AI จัดฉากวางสินค้า</span>
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {imageProvider === 'cloudflare' ? 'Cloudflare ฟรี' : 'Gemini'}
                      </span>
                    </div>
                    <select
                      value={scenePreset}
                      onChange={(e) => setScenePreset(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                    >
                      <option value="Luxury white marble podium, soft studio rim lighting, warm champagne bokeh background">
                        แท่นหินอ่อนหรู (Luxury Marble)
                      </option>
                      <option value="Warm wooden cafe table, soft morning sunlight shadows, cozy minimal aesthetic">
                        โต๊ะไม้คาเฟ่แสงเช้า (Warm Cafe)
                      </option>
                      <option value="Clean pastel minimalist studio pedestal, soft diffused daylight, modern e-commerce">
                        สตูดิโอมินิมอลคลีน (Clean Studio)
                      </option>
                      <option value="Futuristic dark podium with vibrant cyan and magenta neon rim lighting">
                        แสงนีออนเกมมิ่ง (Cyber Neon)
                      </option>
                      <option value="Natural stone plinth surrounded by tropical leaves and dappled sunlight">
                        ธรรมชาติใบไม้แสงแดด (Botanical)
                      </option>
                    </select>
                    <button
                      type="button"
                      disabled={generatingScene}
                      onClick={handleGenerateProductScene}
                      className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      {generatingScene ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {generatingScene
                          ? 'กำลังสร้างฉากวางสินค้า...'
                          : 'AI สร้างฉาก + วางสินค้าอัตโนมัติ'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Brand Logo Upload & Presets */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-slate-300">
                2. โลโก้แบรนด์ (Brand Logo)
              </h3>

              <div className="grid grid-cols-2 gap-2">
                {PTN_LOGO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setRawLogoUrl(preset.url)}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition cursor-pointer ${
                      rawLogoUrl === preset.url
                        ? 'bg-indigo-600/20 border-indigo-500'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="checkerboard-bg w-full h-14 rounded-lg flex items-center justify-center p-1.5">
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <span className="text-[10px] text-slate-300 truncate w-full text-center">
                      {preset.name}
                    </span>
                  </button>
                ))}
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 rounded-xl py-2 text-xs text-slate-200 transition cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-emerald-400" />
                <span>หรืออัปโหลดโลโก้อื่น</span>
              </button>

              {rawLogoUrl && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                  <div className="checkerboard-bg rounded-lg h-24 flex items-center justify-center overflow-hidden p-2">
                    <img
                      src={rawLogoUrl}
                      alt="Logo preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPrepTarget('logo')}
                      className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white py-1.5 rounded-lg text-xs cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5 text-sky-400" />
                      <span>ตัดขอบ/ยางลบ</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddLogoToCanvas}
                      className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>วางลงแบนเนอร์</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="space-y-5">
            {/* 6 Thai Templates */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5 text-indigo-400" />
                <span>เทมเพลตโปรโมชั่นไทย (คลิกใช้ทันที)</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                {THAI_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={async () => {
                      if (!canvas) return;
                      await applyVariantToCanvas(
                        canvas,
                        tpl,
                        canvasWidth,
                        canvasHeight,
                      );
                      onSyncLayers();
                      onSaveHistory();
                    }}
                    className="text-left rounded-xl p-2.5 border border-slate-800 hover:border-indigo-500 transition cursor-pointer"
                    style={{ backgroundColor: tpl.palette.bg }}
                  >
                    <span
                      className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-full mb-1"
                      style={{
                        backgroundColor: tpl.palette.accent,
                        color: tpl.palette.ctaText === '#0f172a' ? '#0f172a' : '#111827',
                      }}
                    >
                      {tpl.tag}
                    </span>
                    <p
                      className="text-[11px] font-bold leading-tight truncate"
                      style={{ color: tpl.palette.text }}
                    >
                      {tpl.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* E-Commerce Stickers */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                <span>สติกเกอร์ E-Commerce ไทย</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ECOM_STICKERS.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => {
                      if (!canvas) return;
                      addStickerBadge(
                        canvas,
                        stk.text,
                        stk.bgColor,
                        stk.textColor,
                        canvasWidth,
                        canvasHeight,
                      );
                      onSyncLayers();
                      onSaveHistory();
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold shadow cursor-pointer hover:opacity-90"
                    style={{
                      backgroundColor: stk.bgColor,
                      color: stk.textColor,
                    }}
                  >
                    + {stk.text}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Tag */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                ป้ายราคา (ขีดฆ่าราคาเดิม)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={oldPriceInput}
                  onChange={(e) => setOldPriceInput(e.target.value)}
                  placeholder="จาก 990.-"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={newPriceInput}
                  onChange={(e) => setNewPriceInput(e.target.value)}
                  placeholder="เหลือ 490.-"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!canvas) return;
                  addPriceTagGroup(
                    canvas,
                    oldPriceInput.trim() || 'จาก 990.-',
                    newPriceInput.trim() || 'เหลือ 490.-',
                    canvasWidth,
                    canvasHeight,
                  );
                  onSyncLayers();
                  onSaveHistory();
                }}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-1.5 rounded-lg text-xs cursor-pointer"
              >
                + วางป้ายราคาโปรโมชั่น
              </button>
            </div>

            {/* QR Code */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                <span>QR Code ลิงก์ร้าน / LINE OA</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={qrUrlInput}
                  onChange={(e) => setQrUrlInput(e.target.value)}
                  placeholder="https://line.me/..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!canvas || !qrUrlInput.trim()) return;
                    await addQrCodeToCanvas(
                      canvas,
                      qrUrlInput,
                      canvasWidth,
                      canvasHeight,
                    );
                    onSyncLayers();
                    onSaveHistory();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  + วาง QR
                </button>
              </div>
            </div>

            {/* Geometric Shapes */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Shapes className="w-3.5 h-3.5 text-sky-400" />
                  <span>รูปทรงตกแต่ง</span>
                </span>
                <input
                  type="color"
                  value={shapeColor}
                  onChange={(e) => setShapeColor(e.target.value)}
                  className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'rect', label: 'สี่เหลี่ยม' },
                    { id: 'circle', label: 'วงกลม' },
                    { id: 'pill', label: 'แถบแคปซูล' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (!canvas) return;
                      addShapeElement(
                        canvas,
                        s.id,
                        shapeColor,
                        canvasWidth,
                        canvasHeight,
                      );
                      onSyncLayers();
                      onSaveHistory();
                    }}
                    className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'sizes' && (
          <div className="space-y-4">
            <label className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">
                  Smart Resize (จัดวางใหม่อัตโนมัติ)
                </p>
                <p className="text-[11px] text-slate-400">
                  ปรับตำแหน่งข้อความและสินค้าให้พอดีเมื่อเปลี่ยนขนาด
                </p>
              </div>
              <input
                type="checkbox"
                checked={smartResize}
                onChange={(e) => setSmartResize(e.target.checked)}
                className="accent-indigo-500 w-4 h-4"
              />
            </label>

            {/* Custom Size */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <p className="text-xs font-semibold text-slate-300">
                กำหนดขนาดเอง (Custom px)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={100}
                  max={4000}
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value) || 800)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  placeholder="กว้าง"
                />
                <input
                  type="number"
                  min={50}
                  max={4000}
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value) || 600)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  placeholder="สูง"
                />
              </div>
              <button
                type="button"
                onClick={() => onResizeCanvas(customW, customH, smartResize)}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                ปรับขนาดเป็น {customW}×{customH}
              </button>
            </div>

            {/* Presets */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400">
                ขนาดมาตรฐานยอดนิยม
              </p>
              {BANNER_PRESETS.map((preset) => {
                const active =
                  canvasWidth === preset.width && canvasHeight === preset.height;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{preset.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {preset.description}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-300 shrink-0 ml-2">
                      {preset.width}×{preset.height}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {prepTarget && (
        <ImagePrepModal
          imageUrl={
            prepTarget === 'product'
              ? cleanProductUrl || rawProductUrl
              : rawLogoUrl
          }
          originalImageUrl={
            prepTarget === 'product' ? rawProductUrl : rawLogoUrl
          }
          title={
            prepTarget === 'product'
              ? 'ตัดขอบ / ยางลบ / แปรงเก็บไว้ (รูปสินค้า)'
              : 'ตัดขอบ / ยางลบ / แปรงเก็บไว้ (โลโก้)'
          }
          onSave={(editedUrl) => {
            if (prepTarget === 'product') {
              setCleanProductUrl(editedUrl);
            } else {
              setRawLogoUrl(editedUrl);
            }
            setPrepTarget(null);
          }}
          onClose={() => setPrepTarget(null)}
        />
      )}
    </div>
  );
};
