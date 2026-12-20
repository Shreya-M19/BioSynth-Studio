import React, { useEffect, useRef, useState } from 'react';
import { Sliders, Shield, Copy, ArrowRight, UploadCloud } from 'lucide-react';
import { FineTuneJob, OpenWeightModel } from '../types';
import { apiGet, apiPost } from '../api/client';

interface Props {
  allModels: OpenWeightModel[];
  selectedModelId: string;
  onChangeModel: (id: string) => void;
  onPromoteCheckpoint: (baseModelId: string, checkpointId: string) => void;
  onJobsUpdated: () => void;
}

export const FineTuneTab: React.FC<Props> = ({
  allModels,
  selectedModelId,
  onChangeModel,
  onPromoteCheckpoint,
  onJobsUpdated,
}) => {
  const model = allModels.find((m) => m.id === selectedModelId) || allModels[0];

  const [datasetName, setDatasetName] = useState('rare_pancreas_cohort_n65');
  const [sampleCount, setSampleCount] = useState(65);
  const [recipe, setRecipe] = useState(model?.supported_ft_recipes[0] || 'lora_rank16');
  const [hasAnnot, setHasAnnot] = useState(false);
  const [autoAnnot, setAutoAnnot] = useState(true);
  const [dpEnabled, setDpEnabled] = useState(true);
  const [loraRank, setLoraRank] = useState(8);
  const [lr, setLr] = useState('0.0001');
  const [steps, setSteps] = useState(160);
  const [dpEpsilon, setDpEpsilon] = useState(6.0);

  const [activeJob, setActiveJob] = useState<FineTuneJob | null>(null);
  const [jobsList, setJobsList] = useState<FineTuneJob[]>([]);
  const [copied, setCopied] = useState(false);
  const [inspectedMsg, setInspectedMsg] = useState<string | null>(null);

  const [phiInput, setPhiInput] = useState(
    'Patient: Jane Doe | MRN: A948201 | DOB: 04/19/1972 | Phone: (617) 555-0194 — Chest CT shows 14mm RUL spiculated nodule.'
  );
  const [phiOutput, setPhiOutput] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    if (model?.supported_ft_recipes?.length) {
      setRecipe(model.supported_ft_recipes[0]);
    }
  }, [model]);

  const loadJobs = async () => {
    const res = await apiGet<{ jobs: FineTuneJob[] }>('/api/finetune');
    setJobsList(res.jobs || []);
  };

  useEffect(() => {
    loadJobs();
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const handleCohortFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    let n = files.length;
    let labeled = files.some((f) => /mask|label|annot|report/i.test(f.name));
    if (files.length === 1 && /\.(csv|jsonl|txt)$/i.test(files[0].name)) {
      const txt = await files[0].text();
      const lines = txt.trim().split(/\r?\n/);
      n = Math.max(5, lines.length - 1);
      labeled = /label|diagnosis|mask|target|arm/i.test(lines[0] || '');
    }
    const base = files[0].name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_-]+/g, '_');
    setDatasetName(`${base}_n${n}`);
    setSampleCount(n);
    setHasAnnot(labeled);
    setAutoAnnot(!labeled);
    setInspectedMsg(`Detected N=${n} (${labeled ? 'Labeled' : 'Unlabeled -> Stage-0 Auto-Label ON'})`);
  };

  const launchJob = async () => {
    if (!model) return;
    const job = await apiPost<FineTuneJob>('/api/finetune', {
      base_model_id: model.id,
      dataset_name: datasetName,
      sample_count: sampleCount,
      recipe,
      has_annotations: hasAnnot,
      auto_annotate: autoAnnot,
      dp_enabled: dpEnabled,
      dp_epsilon: dpEpsilon,
      lora_rank: loraRank,
      learning_rate: Number(lr),
      total_steps: steps,
    });
    setActiveJob(job);

    if (pollRef.current) window.clearInterval(pollRef.current);
    pollRef.current = window.setInterval(async () => {
      const updated = await apiGet<FineTuneJob>(`/api/finetune/${job.id}`);
      setActiveJob(updated);
      if (updated.status === 'completed') {
        if (pollRef.current) window.clearInterval(pollRef.current);
        pollRef.current = null;
        onJobsUpdated();
        loadJobs();
      }
    }, 380);
  };

  const handleScrubPhi = async () => {
    const res = await apiPost<{ redactions_applied: number; scrubbed_text: string }>('/api/scrub-phi', {
      text: phiInput,
    });
    setPhiOutput(`[${res.redactions_applied} PHI Tokens Scrubbed]\n${res.scrubbed_text}`);
  };

  const history = activeJob?.telemetry?.history || [];
  const lastMetric = history[history.length - 1];
  const pct = activeJob ? Math.round((activeJob.current_step / Math.max(1, activeJob.total_steps)) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[370px_1fr] gap-5 items-start">
      <aside className="bg-panel border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-teal-400" />
          Fine-Tune &amp; Stage-0 Auto-Annotate
        </h2>

        <label className="flex flex-col gap-1 text-slate-400">
          Base Open-Weight Model
          <select
            id="ft-model-select"
            value={selectedModelId}
            onChange={(e) => onChangeModel(e.target.value)}
            className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
          >
            {allModels.map((m) => (
              <option key={m.id} value={m.id}>
                [{m.modality.toUpperCase()}] {m.name}
              </option>
            ))}
          </select>
        </label>

        <div
          onClick={() => fileRef.current?.click()}
          className="border border-dashed border-slate-700 hover:border-teal-400 rounded-xl p-2.5 text-center cursor-pointer bg-obsidian/60 transition"
        >
          <input ref={fileRef} type="file" multiple onChange={handleCohortFiles} className="hidden" />
          <UploadCloud className="w-4 h-4 text-teal-400 mx-auto mb-1" />
          <div className="text-[11px] text-slate-300">
            {inspectedMsg || 'Optional: Inspect local cohort files (CSV / JSONL / Images) to auto-detect N'}
          </div>
        </div>

        <label className="flex flex-col gap-1 text-slate-400">
          Institutional Cohort / Dataset Name
          <input
            type="text"
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-slate-400">
            Sample Count (N)
            <input
              type="number"
              value={sampleCount}
              onChange={(e) => setSampleCount(Number(e.target.value))}
              className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-slate-400">
            Adaptation Recipe
            <select
              id="ft-recipe"
              value={recipe}
              onChange={(e) => setRecipe(e.target.value)}
              className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
            >
              {(model?.supported_ft_recipes || []).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={hasAnnot} onChange={(e) => setHasAnnot(e.target.checked)} className="accent-teal-400" />
            <span>Dataset Already Has Masks / Labels</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={autoAnnot} onChange={(e) => setAutoAnnot(e.target.checked)} className="accent-teal-400" />
            <span><strong>Stage-0 Auto-Annotate</strong> (TotalSegmentator / MedGemma / UNI2-h)</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={dpEnabled} onChange={(e) => setDpEnabled(e.target.checked)} className="accent-teal-400" />
            <span>Enable Differential Privacy (<code>DP-LoRA</code>)</span>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 text-slate-400">
            LoRA Rank
            <select value={loraRank} onChange={(e) => setLoraRank(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100">
              <option value={4}>4</option>
              <option value={8}>8</option>
              <option value={16}>16</option>
              <option value={32}>32</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-slate-400">
            LR
            <input type="text" value={lr} onChange={(e) => setLr(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100" />
          </label>
          <label className="flex flex-col gap-1 text-slate-400">
            Steps
            <input type="number" value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100" />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-slate-400">
          Target DP Epsilon (&epsilon;)
          <input type="number" step="0.5" value={dpEpsilon} onChange={(e) => setDpEpsilon(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
        </label>

        <button
          id="btn-launch-ft"
          onClick={launchJob}
          className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition"
        >
          Launch Adaptation Job &amp; Generate GPU Script
        </button>

        <hr className="border-slate-800 my-2" />

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-teal-400" />
            HIPAA Safe-Harbor PHI Scrubber
          </h3>
          <textarea
            rows={3}
            value={phiInput}
            onChange={(e) => setPhiInput(e.target.value)}
            className="w-full bg-obsidian border border-slate-700 rounded-lg p-2 text-[11px] text-slate-200"
          />
          <button
            id="btn-scrub-phi"
            onClick={handleScrubPhi}
            className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg py-1.5 text-xs font-semibold"
          >
            Scrub PHI Identifiers
          </button>
          {phiOutput ? (
            <pre id="phi-output" className="bg-[#050914] border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-emerald-300 whitespace-pre-wrap">
              {phiOutput}
            </pre>
          ) : null}
        </div>
      </aside>

      {/* Right Telemetry & Script Panel */}
      <div className="space-y-4">
        <div className="bg-panel border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                {activeJob ? `${activeJob.base_model_name} — ${activeJob.dataset_name}` : 'Fine-Tuning Telemetry & Standalone PyTorch / MONAI Script'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeJob ? activeJob.telemetry.stage : 'Launch an adaptation job on the left to stream live loss, BiomedCLIP/UNI2-h CMMD, NNDR privacy curves, and GPU training code.'}
              </p>
            </div>
            <span
              id="ft-status-badge"
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                activeJob?.status === 'completed'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {activeJob ? activeJob.status.toUpperCase() : 'IDLE'}
            </span>
          </div>

          {activeJob ? (
            <>
              <div className="h-2.5 bg-obsidian border border-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-teal-500 to-sky-400 transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="bg-obsidian border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Step Progress</div>
                  <div className="text-sm font-bold text-teal-400">{activeJob.current_step} / {activeJob.total_steps}</div>
                </div>
                <div className="bg-obsidian border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Train Loss</div>
                  <div className="text-sm font-bold text-slate-100">{lastMetric?.loss ?? '—'}</div>
                </div>
                <div className="bg-obsidian border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Val CMMD</div>
                  <div className="text-sm font-bold text-sky-400">{lastMetric?.val_cmmd ?? '—'}</div>
                </div>
                <div className="bg-obsidian border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">NNDR Privacy</div>
                  <div className="text-sm font-bold text-emerald-400">{lastMetric?.nndr_privacy ?? '—'}</div>
                </div>
                <div className="bg-obsidian border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Auto-Annotations</div>
                  <div className="text-sm font-bold text-violet-400">{activeJob.telemetry.pseudo_labels_created}</div>
                </div>
              </div>

              {/* SVG Convergence Chart */}
              {history.length > 0 ? (
                <svg viewBox="0 0 680 180" className="w-full h-44 bg-[#050914] border border-slate-800 rounded-xl">
                  <line x1={34} y1={146} x2={646} y2={146} stroke="#334155" />
                  <line x1={34} y1={28} x2={34} y2={146} stroke="#334155" />
                  <polyline
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth={2.5}
                    points={history
                      .map((h, i) => {
                        const x = 34 + (i / Math.max(1, history.length - 1)) * 612;
                        const y = 146 - Math.min(1, h.loss / 0.95) * 114;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={2.2}
                    strokeDasharray="5,3"
                    points={history
                      .map((h, i) => {
                        const x = 34 + (i / Math.max(1, history.length - 1)) * 612;
                        const y = 146 - Math.min(1, h.val_cmmd / 0.25) * 114;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  <text x={44} y={24} fill="#14b8a6" fontSize={11} fontWeight={600}>— Training Loss</text>
                  <text x={175} y={24} fill="#38bdf8" fontSize={11} fontWeight={600}>-- Validation CMMD (BiomedCLIP/UNI2-h)</text>
                </svg>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <h3 className="text-xs font-bold text-slate-200">Standalone Reproducible GPU Training Script</h3>
                <div className="flex gap-2">
                  {activeJob.status === 'completed' && activeJob.checkpoint_id ? (
                    <button
                      id="btn-use-ckpt"
                      onClick={() => onPromoteCheckpoint(activeJob.base_model_id, activeJob.checkpoint_id!)}
                      className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs"
                    >
                      Load Checkpoint in Generation Studio <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(activeJob.script_code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1200);
                    }}
                    className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs"
                  >
                    <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy Script'}
                  </button>
                </div>
              </div>

              <pre id="ft-script-code" className="bg-[#050914] border border-slate-800 rounded-xl p-3.5 text-xs font-mono text-slate-300 overflow-x-auto">
                {activeJob.script_code}
              </pre>
            </>
          ) : null}
        </div>

        {/* Jobs Table */}
        <div className="bg-panel border border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">Recent Adaptation Jobs &amp; Registered Checkpoints</h3>
          {jobsList.length === 0 ? (
            <p className="text-xs text-slate-400">No fine-tuning jobs launched yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="p-2.5">Job ID</th>
                    <th className="p-2.5">Dataset</th>
                    <th className="p-2.5">Base Model</th>
                    <th className="p-2.5">Recipe</th>
                    <th className="p-2.5">Auto-Label</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Checkpoint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {jobsList.map((j) => (
                    <tr key={j.id}>
                      <td className="p-2.5 font-mono text-slate-300">{j.id.slice(0, 14)}...</td>
                      <td className="p-2.5">{j.dataset_name} (N={j.sample_count})</td>
                      <td className="p-2.5">{j.base_model_name}</td>
                      <td className="p-2.5 font-mono text-teal-300">{j.recipe}</td>
                      <td className="p-2.5">{j.auto_annotate ? 'Yes' : 'No'}</td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                          {j.status}
                        </span>
                      </td>
                      <td className="p-2.5 font-mono text-slate-400">{j.checkpoint_id || 'running'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
