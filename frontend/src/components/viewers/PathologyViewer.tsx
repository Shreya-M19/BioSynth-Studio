import React, { useState } from 'react';
import { Download, ZoomIn, Microscope } from 'lucide-react';

interface Props {
  payload: Record<string, any>;
}

export const PathologyViewer: React.FC<Props> = ({ payload }) => {
  const [zoom, setZoom] = useState<number>(1);
  const isPathology = payload.modality === 'histopathology';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Microscope className="w-4 h-4 text-teal-400" />
            Synthesized 2D Medical Imaging Cohort ({String(payload.modality || '').toUpperCase()})
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isPathology
              ? 'Paired H&E cellular morphology + Virtual DAB Immunohistochemistry (PD-L1/HER2) tiles generated via UNI2-h SSL conditioning.'
              : 'Lossless 2D radiographs and clinical scans ready for scarce-class classifier & segmentation augmentation.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <ZoomIn className="w-4 h-4 text-slate-400" />
          <span className="text-slate-400">Magnification:</span>
          {[1, 1.5, 2].map((z) => (
            <button
              key={z}
              onClick={() => setZoom(z)}
              className={`px-2.5 py-1 rounded-md border text-xs font-medium ${
                zoom === z
                  ? 'bg-teal-500 text-slate-950 border-teal-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {z * 20}x
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {(payload.samples || []).map((s: any) => (
          <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
            <div>
              <div className="overflow-hidden rounded-lg border border-slate-800 mb-2 bg-black">
                <img
                  src={s.image_png}
                  alt={s.id}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  className="w-full transition-transform duration-200 pixelated-canvas"
                />
              </div>

              {s.paired_ihc_png ? (
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div>
                    <div className="text-[10px] text-slate-400 mb-0.5">H&amp;E Stain</div>
                    <img src={s.paired_he_png} alt="H&E" className="w-full rounded border border-slate-800" />
                  </div>
                  <div>
                    <div className="text-[10px] text-amber-300/90 mb-0.5">Virtual IHC (DAB)</div>
                    <img src={s.paired_ihc_png} alt="Virtual IHC" className="w-full rounded border border-slate-800" />
                  </div>
                </div>
              ) : null}

              <div className="text-xs font-semibold text-slate-100">{s.id}</div>
              <div className="text-[11px] text-slate-400">{s.modality}</div>
              {s.nuclei_count ? (
                <div className="text-[11px] text-teal-400 mt-0.5">Segmented Nuclei: {s.nuclei_count}</div>
              ) : null}
              {s.lesion_area_pct !== undefined ? (
                <div className="text-[11px] text-sky-400 mt-0.5">Target ROI Area: {s.lesion_area_pct}%</div>
              ) : null}
            </div>

            <a
              href={s.image_png}
              download={`${s.id}.png`}
              className="mt-2.5 inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg py-1.5 text-xs font-medium text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" /> Download PNG
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};
