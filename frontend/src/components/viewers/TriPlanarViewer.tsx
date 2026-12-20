import React, { useEffect, useRef, useState } from 'react';
import { Download, Layers, Eye } from 'lucide-react';
import { triggerDownload } from '../../api/client';

const MASK_PALETTE: Record<number, [number, number, number]> = {
  1: [56, 189, 248],
  2: [45, 212, 191],
  3: [167, 139, 250],
  4: [250, 204, 21],
  5: [244, 63, 94],
};

interface Props {
  payload: Record<string, any>;
}

export const TriPlanarViewer: React.FC<Props> = ({ payload }) => {
  const vol = payload.volume_data;
  const [D, H, W] = (vol?.dimensions as [number, number, number]) || [16, 88, 88];

  const [zIdx, setZIdx] = useState<number>(Math.floor(D / 2));
  const [yIdx, setYIdx] = useState<number>(Math.floor(H / 2));
  const [xIdx, setXIdx] = useState<number>(Math.floor(W / 2));
  const [showMask, setShowMask] = useState<boolean>(true);
  const [huWindow, setHuWindow] = useState<string>(vol?.is_ct_hu ? '-350,1400' : '128,255');

  const axialRef = useRef<HTMLCanvasElement | null>(null);
  const coronalRef = useRef<HTMLCanvasElement | null>(null);
  const sagittalRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setZIdx(Math.floor(D / 2));
    setYIdx(Math.floor(H / 2));
    setXIdx(Math.floor(W / 2));
    setHuWindow(vol?.is_ct_hu ? '-350,1400' : '128,255');
  }, [vol, D, H, W]);

  useEffect(() => {
    if (!vol) return;
    const [wl, ww] = huWindow.split(',').map(Number);
    const low = wl - ww / 2.0;

    const paintPixel = (val: number, maskCls: number): [number, number, number] => {
      const gray = Math.max(0, Math.min(255, Math.round(((val - low) / ww) * 255)));
      if (showMask && maskCls > 0 && MASK_PALETTE[maskCls]) {
        const [mr, mg, mb] = MASK_PALETTE[maskCls];
        const alpha = maskCls === 5 ? 0.58 : 0.26;
        return [
          Math.round(gray * (1 - alpha) + mr * alpha),
          Math.round(gray * (1 - alpha) + mg * alpha),
          Math.round(gray * (1 - alpha) + mb * alpha),
        ];
      }
      return [gray, gray, gray];
    };

    if (axialRef.current) {
      const ctx = axialRef.current.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(W, H);
        let p = 0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const [r, g, b] = paintPixel(vol.volume_hu[zIdx][y][x], vol.volume_mask[zIdx][y][x]);
            img.data[p++] = r;
            img.data[p++] = g;
            img.data[p++] = b;
            img.data[p++] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    if (coronalRef.current) {
      const ctx = coronalRef.current.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(W, D * 4);
        let p = 0;
        for (let z = D - 1; z >= 0; z--) {
          for (let rep = 0; rep < 4; rep++) {
            for (let x = 0; x < W; x++) {
              const [r, g, b] = paintPixel(vol.volume_hu[z][yIdx][x], vol.volume_mask[z][yIdx][x]);
              img.data[p++] = r;
              img.data[p++] = g;
              img.data[p++] = b;
              img.data[p++] = 255;
            }
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    if (sagittalRef.current) {
      const ctx = sagittalRef.current.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(H, D * 4);
        let p = 0;
        for (let z = D - 1; z >= 0; z--) {
          for (let rep = 0; rep < 4; rep++) {
            for (let y = 0; y < H; y++) {
              const [r, g, b] = paintPixel(vol.volume_hu[z][y][xIdx], vol.volume_mask[z][y][xIdx]);
              img.data[p++] = r;
              img.data[p++] = g;
              img.data[p++] = b;
              img.data[p++] = 255;
            }
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    }
  }, [vol, zIdx, yIdx, xIdx, showMask, huWindow, D, H, W]);

  if (!vol) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-400" />
            Interactive 3D Tri-Planar Volume &amp; Voxel Segmentation Mask Inspector
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Scrub Axial, Coronal, and Sagittal planes, switch Hounsfield Unit (HU) windows, and inspect automated multi-class organ + tumor masks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {vol.is_ct_hu ? (
            <select
              id="hu-preset"
              value={huWindow}
              onChange={(e) => setHuWindow(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="-350,1400">Lung Window (WL -350 / WW 1400)</option>
              <option value="50,380">Soft Tissue / Abdomen (WL 50 / WW 380)</option>
              <option value="350,1600">Bone Window (WL 350 / WW 1600)</option>
            </select>
          ) : null}

          <label className="inline-flex items-center gap-2 bg-slate-800/70 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={showMask}
              onChange={(e) => setShowMask(e.target.checked)}
              className="accent-teal-400"
            />
            <Eye className="w-3.5 h-3.5 text-teal-400" />
            <span>Mask Overlay</span>
          </label>

          <button
            onClick={() => triggerDownload('biosynth_3d_volume_mask.json', JSON.stringify(vol), 'application/json')}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Export 3D Volume (.JSON)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center">
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Axial (Z = {zIdx}/{D - 1})
          </div>
          <canvas ref={axialRef} id="cv-axial" width={W} height={H} className="w-full max-w-[230px] mx-auto rounded-lg border border-slate-800 pixelated-canvas" />
          <input type="range" min={0} max={D - 1} value={zIdx} onChange={(e) => setZIdx(Number(e.target.value))} className="w-full mt-2 accent-teal-400" />
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center">
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Coronal (Y = {yIdx}/{H - 1})
          </div>
          <canvas ref={coronalRef} id="cv-coronal" width={W} height={D * 4} className="w-full max-w-[230px] mx-auto rounded-lg border border-slate-800 pixelated-canvas" />
          <input type="range" min={0} max={H - 1} value={yIdx} onChange={(e) => setYIdx(Number(e.target.value))} className="w-full mt-2 accent-teal-400" />
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center">
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Sagittal (X = {xIdx}/{W - 1})
          </div>
          <canvas ref={sagittalRef} id="cv-sagittal" width={H} height={D * 4} className="w-full max-w-[230px] mx-auto rounded-lg border border-slate-800 pixelated-canvas" />
          <input type="range" min={0} max={W - 1} value={xIdx} onChange={(e) => setXIdx(Number(e.target.value))} className="w-full mt-2 accent-teal-400" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-slate-300 pt-1">
        {Object.entries(vol.mask_legend as Record<string, string>)
          .filter(([k]) => k !== '0')
          .map(([k, label]) => {
            const rgb = MASK_PALETTE[Number(k)] || [200, 200, 200];
            return (
              <span key={k} className="inline-flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-2.5 py-1 rounded-md">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: `rgb(${rgb.join(',')})` }} />
                {label}
              </span>
            );
          })}
      </div>

      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Generated Cohort Slices</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(payload.samples || []).map((s: any) => (
            <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
              <img src={s.image_png} alt={s.id} className="w-full rounded-lg mb-2 pixelated-canvas" />
              <div className="text-xs font-semibold text-slate-200">{s.id}</div>
              <div className="text-[11px] text-slate-400">{s.modality}</div>
              <a
                href={s.image_png}
                download={`${s.id}.png`}
                className="mt-2 inline-flex items-center gap-1 text-[11px] text-teal-400 hover:text-teal-300 font-medium"
              >
                <Download className="w-3 h-3" /> Save PNG
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
