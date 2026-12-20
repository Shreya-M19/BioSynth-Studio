import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { GenerationRun } from '../types';
import { apiGet } from '../api/client';

export const PrivacyAuditTab: React.FC<{ latestRun: GenerationRun | null }> = ({ latestRun }) => {
  const [runs, setRuns] = useState<any[]>([]);

  useEffect(() => {
    apiGet<{ runs: any[] }>('/api/runs').then((r) => setRuns(r.runs || []));
  }, [latestRun]);

  const audit = latestRun?.audit;

  return (
    <div className="space-y-4">
      <div className="bg-panel border border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Patient Memorization (NNDR) &amp; Downstream TSTR Utility Gate
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Audits synthetic cohorts in domain-specific latent space (<code>CT-CLIP</code>, <code>BiomedCLIP</code>, <code>UNI2-h</code>, <code>scVI</code>, <code>Morgan ECFP4</code>) via Nearest-Neighbor Distance Ratio (<code>NNDR = d1 / d2</code>) to prevent patient record regurgitation.
          </p>
        </div>

        {!audit ? (
          <p className="text-xs text-slate-400">
            Synthesize a cohort in <strong>2. Generation Studio</strong> to inspect its sample-level NNDR memorization audit and TSTR utility report here.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="bg-obsidian border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400">Privacy Gate Status</div>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">
                  {audit.gate_passed ? 'PASSED (SAFE)' : 'QUARANTINED'}
                </div>
              </div>
              <div className="bg-obsidian border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400">Mean Latent NNDR (&tau;={audit.nndr_threshold})</div>
                <div className="text-lg font-bold text-teal-400 mt-0.5">{audit.mean_nndr}</div>
              </div>
              <div className="bg-obsidian border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400">TSTR Downstream Gain</div>
                <div className="text-lg font-bold text-sky-400 mt-0.5">{audit.tstr_benchmark.absolute_gain}</div>
              </div>
              <div className="bg-obsidian border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400">Encoder Space</div>
                <div className="text-xs font-bold text-slate-200 mt-1.5 font-mono">{audit.encoder_space}</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="p-2.5">Synthetic Sample</th>
                    <th className="p-2.5">d(s, Nearest Real)</th>
                    <th className="p-2.5">d(s, 2nd Nearest)</th>
                    <th className="p-2.5">NNDR Ratio</th>
                    <th className="p-2.5">Disposition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {audit.sample_checks.map((s) => (
                    <tr key={s.sample_index}>
                      <td className="p-2.5 font-medium">Sample #{s.sample_index}</td>
                      <td className="p-2.5 font-mono">{s.d_nearest_real}</td>
                      <td className="p-2.5 font-mono">{s.d_second_nearest}</td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-28 h-2 bg-obsidian rounded-full overflow-hidden">
                            <div
                              className={`h-full ${s.status === 'PASS' ? 'bg-emerald-400' : 'bg-rose-500'}`}
                              style={{ width: `${Math.round(s.nndr * 100)}%` }}
                            />
                          </div>
                          <span className="font-bold">{s.nndr}</span>
                        </div>
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="bg-panel border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">Generation Run History</h3>
        {runs.length === 0 ? (
          <p className="text-xs text-slate-400">No synthetic cohorts generated yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="p-2.5">Run ID</th>
                  <th className="p-2.5">Model</th>
                  <th className="p-2.5">Modality</th>
                  <th className="p-2.5">Checkpoint</th>
                  <th className="p-2.5">Mean NNDR</th>
                  <th className="p-2.5">TSTR Uplift</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="p-2.5 font-mono text-teal-300">{r.id}</td>
                    <td className="p-2.5">{r.model_name}</td>
                    <td className="p-2.5 uppercase">{r.modality}</td>
                    <td className="p-2.5 font-mono text-slate-400">{r.checkpoint_id || 'foundation'}</td>
                    <td className="p-2.5 font-semibold text-emerald-400">{r.audit?.mean_nndr}</td>
                    <td className="p-2.5 font-bold text-sky-400">{r.audit?.tstr_benchmark?.absolute_gain}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
