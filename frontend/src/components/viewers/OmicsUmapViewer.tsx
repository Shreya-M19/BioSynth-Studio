import React, { useEffect, useRef } from 'react';
import { Download, Activity } from 'lucide-react';
import { triggerDownload } from '../../api/client';

const CLUSTER_COLORS = ['#2dd4bf', '#38bdf8', '#a78bfa', '#f59e0b', '#f43f5e', '#4ade80'];

export const OmicsUmapViewer: React.FC<{ payload: Record<string, any> }> = ({ payload }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cells: any[] = payload.cells || [];
  const markers: string[] = payload.markers || [];
  const types = Array.from(new Set(cells.map((c) => c.cell_type)));
  const colorMap = Object.fromEntries(types.map((t, i) => [t, CLUSTER_COLORS[i % CLUSTER_COLORS.length]]));

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, cv.width, cv.height);

    for (const c of cells) {
      const px = ((c.umap_x + 6.0) / 12.0) * (cv.width - 30) + 15;
      const py = ((6.0 - c.umap_y) / 12.0) * (cv.height - 30) + 15;
      ctx.fillStyle = colorMap[c.cell_type] || '#38bdf8';
      ctx.beginPath();
      if (c.condition !== 'Control') {
        ctx.moveTo(px, py - 4);
        ctx.lineTo(px - 3.5, py + 3);
        ctx.lineTo(px + 3.5, py + 3);
        ctx.closePath();
      } else {
        ctx.arc(px, py, 3.1, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }, [cells, colorMap]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-400" />
            Single-Cell Transcriptomic Manifold ({payload.tissue} — {payload.perturbation})
          </h3>
          <p className="text-xs text-slate-400">
            2D UMAP projection (circles = Control, triangles = Perturbed) &amp; canonical log1p marker expression matrix.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => triggerDownload('biosynth_scrnaseq_counts.csv', payload.csv_export, 'text/csv')}
            className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Count Matrix (.CSV)
          </button>
          <button
            onClick={() => triggerDownload('biosynth_anndata_meta.json', JSON.stringify(payload.anndata_preview, null, 2), 'application/json')}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> AnnData (.JSON)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 items-start">
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <canvas ref={canvasRef} width={320} height={270} className="w-full rounded-lg border border-slate-800" />
          <div className="flex flex-wrap gap-2 justify-center mt-2.5 text-[11px]">
            {types.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: colorMap[t] }} />
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-900 text-slate-400">
              <tr>
                <th className="p-2.5">Cell Population</th>
                {markers.map((g) => (
                  <th key={g} className="p-2 font-mono text-[11px]">{g}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {(payload.heatmap || []).map((row: any) => (
                <tr key={row.cell_type}>
                  <td className="p-2.5 font-semibold whitespace-nowrap">
                    {row.cell_type} <span className="text-slate-400 font-normal">({row.count})</span>
                  </td>
                  {(row.mean_expression || []).map((v: number, idx: number) => {
                    const alpha = Math.min(0.9, v / 5.4);
                    return (
                      <td
                        key={idx}
                        style={{
                          backgroundColor: `rgba(20, 184, 166, ${alpha.toFixed(2)})`,
                          color: v > 2.6 ? '#042f2e' : '#e2e8f0',
                        }}
                        className="p-2 font-semibold text-center"
                      >
                        {v.toFixed(1)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
