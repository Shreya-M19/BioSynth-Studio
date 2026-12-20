import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Compass, Filter, Sparkles, Sliders, AlertTriangle } from 'lucide-react';
import { OpenWeightModel, RegimeRecommendation } from '../types';
import { apiPost } from '../api/client';

interface Props {
  allModels: OpenWeightModel[];
  onPickForGenerate: (modelId: string) => void;
  onPickForFineTune: (modelId: string) => void;
}

const FAMILY_BADGE: Record<string, string> = {
  diffusion: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  gan: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  vae: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  llm_transformer: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  hybrid: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export const ModelHubTab: React.FC<Props> = ({
  allModels,
  onPickForGenerate,
  onPickForFineTune,
}) => {
  // Advisor state
  const [advModality, setAdvModality] = useState('ct');
  const [advSamples, setAdvSamples] = useState(65);
  const [advVram, setAdvVram] = useState(24);
  const [advAnnot, setAdvAnnot] = useState(false);
  const [advText, setAdvText] = useState(false);
  const [advComm, setAdvComm] = useState(false);
  const [recommendation, setRecommendation] = useState<RegimeRecommendation | null>(null);

  // Filter bar state
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [modality, setModality] = useState('all');
  const [family, setFamily] = useState('all');
  const [maxVram, setMaxVram] = useState('');
  const [scarceOnly, setScarceOnly] = useState(false);
  const [unlabeledOnly, setUnlabeledOnly] = useState(false);
  const [commercialOnly, setCommercialOnly] = useState(false);

  const runAdvisor = async () => {
    const rec = await apiPost<RegimeRecommendation>('/api/recommend', {
      modality: advModality,
      sample_count: advSamples,
      vram_gb: advVram,
      has_annotations: advAnnot,
      has_clinical_text: advText,
      commercial_only: advComm,
    });
    setRecommendation(rec);
  };

  useEffect(() => {
    runAdvisor();
  }, []);

  const filteredModels = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return allModels.filter((m) => {
      if (modality !== 'all' && m.modality !== modality) return false;
      if (family !== 'all' && m.family !== family) return false;
      if (maxVram && m.vram_gb > Number(maxVram)) return false;
      if (scarceOnly && !m.scarce_data_ready) return false;
      if (unlabeledOnly && !m.annotation_free_ready) return false;
      if (commercialOnly && !m.commercial_ok) return false;
      if (q) {
        return (
          m.name.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.architecture.toLowerCase().includes(q) ||
          m.modality.toLowerCase().includes(q) ||
          m.conditioning.some((c) => c.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [allModels, deferredQuery, modality, family, maxVram, scarceOnly, unlabeledOnly, commercialOnly]);

  return (
    <div className="space-y-4">
      {/* Scarce-Data & Annotation-Absent Regime Advisor */}
      <div className="bg-panel border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-teal-400" />
              Image-Scarce &amp; Annotation-Absent Regime Advisor
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure your local cohort size (N), label availability, and GPU budget to rank open-weight models and Stage-0 auto-labeling pipelines.
            </p>
          </div>
          <button
            id="btn-run-advisor"
            onClick={runAdvisor}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-3.5 py-2 rounded-lg text-xs transition"
          >
            Recommend Pipeline
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-xs">
          <label className="flex flex-col gap-1 text-slate-400">
            Target Modality
            <select
              id="adv-modality"
              value={advModality}
              onChange={(e) => setAdvModality(e.target.value)}
              className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
            >
              <option value="ct">3D / 2D CT Scans</option>
              <option value="xray">2D X-Ray / Radiography</option>
              <option value="histopathology">Histopathology (WSI / IHC)</option>
              <option value="mri">3D Multi-Contrast MRI</option>
              <option value="ultrasound_derm_other">Ultrasound / Derm / Retina</option>
              <option value="molecular">Molecular &amp; Sequences</option>
              <option value="gene_expression">Gene Expression (scRNA-seq)</option>
              <option value="clinical_trial">Clinical Trials &amp; FHIR EHR</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-slate-400">
            Real Samples (N)
            <input
              type="number"
              id="adv-samples"
              value={advSamples}
              min={0}
              onChange={(e) => setAdvSamples(Number(e.target.value))}
              className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
            />
          </label>

          <label className="flex flex-col gap-1 text-slate-400">
            GPU VRAM Budget
            <select
              id="adv-vram"
              value={advVram}
              onChange={(e) => setAdvVram(Number(e.target.value))}
              className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
            >
              <option value={8}>8 GB (Laptop / Edge)</option>
              <option value={16}>16 GB (RTX 4080 / T4)</option>
              <option value={24}>24 GB (RTX 4090 / L4)</option>
              <option value={48}>48 GB (L40S / A6000)</option>
              <option value={80}>80 GB (A100 / H100)</option>
            </select>
          </label>

          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={advAnnot} onChange={(e) => setAdvAnnot(e.target.checked)} className="accent-teal-400" />
            <span>Has Masks / Labels</span>
          </label>

          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={advText} onChange={(e) => setAdvText(e.target.checked)} className="accent-teal-400" />
            <span>Has Clinical Text</span>
          </label>

          <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={advComm} onChange={(e) => setAdvComm(e.target.checked)} className="accent-teal-400" />
            <span>Commercial Only</span>
          </label>
        </div>

        {recommendation ? (
          <div id="advisor-output" className="mt-4 bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-semibold text-teal-200">
              Recommended Strategy ({recommendation.regime.toUpperCase()}): {recommendation.strategy_title}
            </div>
            <p className="text-slate-300">{recommendation.rationale}</p>

            {recommendation.auto_annotation_steps.length > 0 ? (
              <div className="pt-1">
                <div className="font-semibold text-slate-200 mb-1">Stage-0 Missing-Annotation Bootstrapper:</div>
                <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                  {recommendation.auto_annotation_steps.map((s, idx) => (
                    <li key={idx}>
                      <strong className="text-teal-300">{s.tool}:</strong> {s.purpose}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {recommendation.privacy_warnings.map((w, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-amber-300 pt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{w}</span>
              </div>
            ))}

            <div className="pt-2">
              <div className="text-slate-300 font-semibold mb-1.5">Top Ranked Open-Weight Models (Click to Load):</div>
              <div className="flex flex-wrap gap-2">
                {recommendation.recommended_models.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onPickForGenerate(m.id)}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-teal-400 rounded-lg px-2.5 py-1 text-slate-100 font-medium transition"
                  >
                    {m.name} ({m.family.toUpperCase()} · {m.vram_gb}GB)
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Filter Bar */}
      <div className="bg-panel border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-400 font-semibold">
          <Filter className="w-4 h-4 text-teal-400" />
          <span>Filter ({filteredModels.length})</span>
        </div>

        <input
          id="flt-query"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search MAISI, PixCell, StyleGAN2-ADA, scDiffusion, TxGemma, FHIR..."
          className="flex-1 min-w-[220px] bg-obsidian border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100"
        />

        <select
          id="flt-modality"
          value={modality}
          onChange={(e) => setModality(e.target.value)}
          className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
        >
          <option value="all">All Modalities</option>
          <option value="molecular">Molecular &amp; Sequences</option>
          <option value="gene_expression">Gene Expression (scRNA-seq)</option>
          <option value="clinical_trial">Clinical Trial &amp; EHR</option>
          <option value="ct">CT Scans (2D/3D)</option>
          <option value="xray">X-Rays / Radiography</option>
          <option value="histopathology">Histopathology</option>
          <option value="mri">MRI (Multi-Contrast)</option>
          <option value="ultrasound_derm_other">Ultrasound / Derm / Retina</option>
        </select>

        <select
          id="flt-family"
          value={family}
          onChange={(e) => setFamily(e.target.value)}
          className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
        >
          <option value="all">All Architectures</option>
          <option value="diffusion">Diffusion / Rectified Flow</option>
          <option value="gan">GAN (Adversarial)</option>
          <option value="vae">VAE / VQ-VAE</option>
          <option value="llm_transformer">LLM / Bio-Transformer</option>
          <option value="hybrid">Hybrid Simulator + LLM</option>
        </select>

        <select
          id="flt-vram"
          value={maxVram}
          onChange={(e) => setMaxVram(e.target.value)}
          className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
        >
          <option value="">Any VRAM</option>
          <option value="8">&le; 8 GB VRAM</option>
          <option value="16">&le; 16 GB VRAM</option>
          <option value="24">&le; 24 GB VRAM</option>
          <option value="48">&le; 48 GB VRAM</option>
        </select>

        <label className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 cursor-pointer">
          <input id="flt-scarce" type="checkbox" checked={scarceOnly} onChange={(e) => setScarceOnly(e.target.checked)} className="accent-teal-400" />
          <span>Scarce-Data Ready</span>
        </label>

        <label className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 cursor-pointer">
          <input id="flt-unlabeled" type="checkbox" checked={unlabeledOnly} onChange={(e) => setUnlabeledOnly(e.target.checked)} className="accent-teal-400" />
          <span>Annotation-Free / SSL</span>
        </label>

        <label className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 cursor-pointer">
          <input id="flt-commercial" type="checkbox" checked={commercialOnly} onChange={(e) => setCommercialOnly(e.target.checked)} className="accent-teal-400" />
          <span>Commercial OK</span>
        </label>
      </div>

      {/* Model Grid */}
      <div id="models-grid" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredModels.map((m) => (
          <article
            key={m.id}
            className="bg-panel border border-slate-800 hover:border-teal-500/50 rounded-2xl p-4 flex flex-col justify-between transition"
          >
            <div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${FAMILY_BADGE[m.family] || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                  {m.family.toUpperCase()}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {m.modality.replace(/_/g, ' ').toUpperCase()}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-sky-300 border border-sky-500/20">
                  {m.vram_gb} GB VRAM
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                    m.commercial_ok
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {m.commercial_ok ? m.license : 'Research Only'}
                </span>
              </div>

              <h3 className="text-sm font-bold text-white">{m.name}</h3>
              <div className="font-mono text-[11px] text-slate-400 mt-0.5 mb-2 break-all">
                {m.source}: {m.repo_id}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{m.summary}</p>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {m.scarce_data_ready ? (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/25">
                    Scarce-Data Ready
                  </span>
                ) : null}
                {m.annotation_free_ready ? (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
                    Annotation-Free / SSL
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex gap-2 mt-4 pt-3 border-t border-slate-800/80">
              <button
                onClick={() => onPickForGenerate(m.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold py-1.5 px-3 rounded-lg text-xs transition"
              >
                <Sparkles className="w-3.5 h-3.5" /> Generate Data
              </button>
              <button
                onClick={() => onPickForFineTune(m.id)}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium py-1.5 px-3 rounded-lg text-xs transition"
              >
                <Sliders className="w-3.5 h-3.5" /> Fine-Tune
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
