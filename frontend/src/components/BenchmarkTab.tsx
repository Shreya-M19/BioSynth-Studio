import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { BenchmarkReport } from '../types';
import { apiPost } from '../api/client';

export const BenchmarkTab: React.FC = () => {
  const [report, setReport] = useState<BenchmarkReport | null>(null);
  const [running, setRunning] = useState(false);

  const runEval = async () => {
    setRunning(true);
    try {
      const res = await apiPost<BenchmarkReport>('/api/evaluate', {});
      setReport(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runEval();
  }, []);

  return (
    <div className="bg-panel border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-400" />
            End-to-End Multi-Modal Feature &amp; Functionality Evaluation
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 max-w-4xl">
            Executes live verification across all 9 core suites: Open-Weight Model Catalog (Diffusion, GAN, VAE, Transformer), Small Molecules (2D/3D SDF), Genomic Motifs, Single-Cell scRNA-seq, Clinical Trials + HL7 FHIR R4, 3D Volumetric CT + Masks, SSL Pathology + Virtual IHC, 3D Brain MRI + Chest X-Ray, and Scarce-Data Auto-Labeling + PHI Scrubbing.
          </p>
        </div>

        <button
          id="btn-run-eval"
          disabled={running}
          onClick={runEval}
          className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition"
        >
          <Play className="w-3.5 h-3.5" />
          {running ? 'Running 9-Suite Evaluation...' : 'Run Full 9-Suite Benchmark'}
        </button>
      </div>

      {report ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-obsidian border border-slate-800 rounded-xl p-3.5">
              <div className="text-[10px] uppercase text-slate-400">Overall Verdict</div>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">{report.overall_status}</div>
            </div>
            <div className="bg-obsidian border border-slate-800 rounded-xl p-3.5">
              <div className="text-[10px] uppercase text-slate-400">Suites Passed</div>
              <div className="text-xl font-bold text-teal-400 mt-0.5">
                {report.passed_suites} / {report.total_suites} ({report.pass_rate_pct}%)
              </div>
            </div>
            <div className="bg-obsidian border border-slate-800 rounded-xl p-3.5">
              <div className="text-[10px] uppercase text-slate-400">End-to-End Execution</div>
              <div className="text-xl font-bold text-sky-400 mt-0.5">{report.total_latency_ms} ms</div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="p-3">Evaluation Suite</th>
                  <th className="p-3">Domain</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Latency</th>
                  <th className="p-3">Verified Quantitative Outputs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {report.suites.map((s) => (
                  <tr key={s.suite} className="hover:bg-slate-900/40">
                    <td className="p-3 font-semibold text-slate-100">{s.suite}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 text-[11px] font-medium">
                        {s.category}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          s.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {s.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-300">{s.latency_ms} ms</td>
                    <td className="p-3 font-mono text-[11px] text-slate-300">
                      {Object.entries(s.metrics)
                        .map(([k, v]) => `${k}=${v}`)
                        .join(' | ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
};
