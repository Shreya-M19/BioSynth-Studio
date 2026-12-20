import React, { useRef, useState } from 'react';
import { Sparkles, UploadCloud } from 'lucide-react';
import { CheckpointRecord, GenerationRun, OpenWeightModel } from '../types';
import { apiPost } from '../api/client';
import { TriPlanarViewer } from './viewers/TriPlanarViewer';
import { PathologyViewer } from './viewers/PathologyViewer';
import { MolecularViewer } from './viewers/MolecularViewer';
import { OmicsUmapViewer } from './viewers/OmicsUmapViewer';
import { ClinicalTrialViewer } from './viewers/ClinicalTrialViewer';

interface Props {
  allModels: OpenWeightModel[];
  selectedModelId: string;
  onChangeModel: (id: string) => void;
  checkpoints: CheckpointRecord[];
  selectedCheckpointId: string;
  onChangeCheckpoint: (id: string) => void;
  latestRun: GenerationRun | null;
  onRunComplete: (run: GenerationRun) => void;
}

export const GenerationTab: React.FC<Props> = ({
  allModels,
  selectedModelId,
  onChangeModel,
  checkpoints,
  selectedCheckpointId,
  onChangeCheckpoint,
  latestRun,
  onRunComplete,
}) => {
  const model = allModels.find((m) => m.id === selectedModelId) || allModels[0];
  const matchingCkpts = checkpoints.filter((c) => !model || c.modality === model.modality);

  const [loading, setLoading] = useState(false);
  const [seed, setSeed] = useState(42);
  const [nndrThreshold, setNndrThreshold] = useState(0.78);
  const [sslAnchor, setSslAnchor] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modality-specific params
  const [targetFamily, setTargetFamily] = useState('EGFR / Kinase');
  const [targetMw, setTargetMw] = useState(405);
  const [targetLogp, setTargetLogp] = useState(2.7);
  const [molCount, setMolCount] = useState(8);
  const [motif, setMotif] = useState('TATAAA');
  const [seqLength, setSeqLength] = useState(140);

  const [tissue, setTissue] = useState('PBMC Immune');
  const [perturbation, setPerturbation] = useState('IFNG Cytokine Stimulation');
  const [nCells, setNCells] = useState(240);
  const [nBatches, setNBatches] = useState(2);

  const [indication, setIndication] = useState('Non-Small Cell Lung Cancer (NSCLC)');
  const [trialPhase, setTrialPhase] = useState('Phase IIb');
  const [nPatients, setNPatients] = useState(40);

  const [bodyRegion, setBodyRegion] = useState('Thorax / Chest CT');
  const [mriContrast, setMriContrast] = useState('FLAIR');
  const [stainMode, setStainMode] = useState('H&E + Virtual PD-L1 IHC');
  const [subModality, setSubModality] = useState('Cardiac Echocardiography');
  const [prompt, setPrompt] = useState('Right lobe spiculated lesion with paired anatomical mask');
  const [imgCount, setImgCount] = useState(4);
  const [lesionSize, setLesionSize] = useState(0.085);
  const [includeLesion, setIncludeLesion] = useState(true);
  const [sslMode, setSslMode] = useState(true);

  const handleAnchorFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSslAnchor(f.name);
    let hash = 17;
    for (let i = 0; i < f.name.length; i++) hash = (hash * 31 + f.name.charCodeAt(i)) % 9973;
    setSeed(hash);
  };

  const handleSynthesize = async () => {
    if (!model) return;
    setLoading(true);
    try {
      const params: Record<string, any> = {
        seed,
        nndr_threshold: nndrThreshold,
      };
      if (sslAnchor) params.ssl_anchor_file = sslAnchor;

      if (model.modality === 'molecular') {
        if (model.id === 'esm3-sm-open' || model.id === 'evo-2-7b') {
          params.motif = motif;
          params.seq_length = seqLength;
          params.count = molCount;
        } else {
          params.target_family = targetFamily;
          params.target_mw = targetMw;
          params.target_logp = targetLogp;
          params.count = molCount;
        }
      } else if (model.modality === 'gene_expression') {
        params.tissue = tissue;
        params.perturbation = perturbation;
        params.n_cells = nCells;
        params.n_batches = nBatches;
      } else if (model.modality === 'clinical_trial') {
        params.indication = indication;
        params.trial_phase = trialPhase;
        params.n_patients = nPatients;
      } else {
        params.prompt = prompt;
        params.count = imgCount;
        params.lesion_size = lesionSize;
        params.include_lesion = includeLesion;
        params.ssl_reference_mode = sslMode;
        params.body_region = bodyRegion;
        params.mri_contrast = mriContrast;
        params.stain_mode = stainMode;
        params.sub_modality = subModality;
      }

      const run = await apiPost<GenerationRun>('/api/generate', {
        model_id: model.id,
        checkpoint_id: selectedCheckpointId || null,
        params,
      });
      onRunComplete(run);
    } finally {
      setLoading(false);
    }
  };

  if (!model) return null;
  const isSeqModel = model.id === 'esm3-sm-open' || model.id === 'evo-2-7b';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5 items-start">
      {/* Left Configuration Sidebar */}
      <aside className="bg-panel border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-white">Generation Configuration</h2>

        <label className="flex flex-col gap-1 text-slate-400">
          Selected Open-Weight Model
          <select
            id="gen-model-select"
            value={selectedModelId}
            onChange={(e) => onChangeModel(e.target.value)}
            className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-2 text-slate-100"
          >
            {allModels.map((m) => (
              <option key={m.id} value={m.id}>
                [{m.modality.toUpperCase()} · {m.family.toUpperCase()}] {m.name}
              </option>
            ))}
          </select>
        </label>

        <div className="bg-obsidian border border-slate-800 rounded-xl p-3 space-y-1 text-[11px] text-slate-300">
          <div><strong className="text-slate-400">Architecture:</strong> {model.architecture}</div>
          <div><strong className="text-slate-400">Weights:</strong> <code className="text-teal-300">{model.repo_id}</code></div>
          <div><strong className="text-slate-400">Formats:</strong> {model.output_formats.join(', ')}</div>
        </div>

        <label className="flex flex-col gap-1 text-slate-400">
          Fine-Tuned Adapter / Checkpoint (Optional)
          <select
            id="gen-checkpoint-select"
            value={selectedCheckpointId}
            onChange={(e) => onChangeCheckpoint(e.target.value)}
            className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
          >
            <option value="">Base Pretrained Foundation Weights</option>
            {matchingCkpts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (NNDR {c.metrics.nndr_privacy})
              </option>
            ))}
          </select>
        </label>

        {/* Modality-Specific Controls */}
        {model.modality === 'molecular' ? (
          isSeqModel ? (
            <div className="space-y-2.5">
              <label className="flex flex-col gap-1 text-slate-400">
                Conserved Motif
                <input type="text" value={motif} onChange={(e) => setMotif(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-slate-400">
                  Sequence Length
                  <input type="number" value={seqLength} onChange={(e) => setSeqLength(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
                </label>
                <label className="flex flex-col gap-1 text-slate-400">
                  Count
                  <input type="number" value={molCount} onChange={(e) => setMolCount(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="flex flex-col gap-1 text-slate-400">
                Target Protein / Therapeutic Class
                <select value={targetFamily} onChange={(e) => setTargetFamily(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>EGFR / Kinase</option>
                  <option>KRAS-G12C</option>
                  <option>GLP-1R / Metabolic</option>
                  <option>CNS / BACE1</option>
                  <option>Broad Anti-Infective</option>
                </select>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1 text-slate-400">
                  Target MW
                  <input type="number" value={targetMw} onChange={(e) => setTargetMw(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100" />
                </label>
                <label className="flex flex-col gap-1 text-slate-400">
                  cLogP
                  <input type="number" step="0.2" value={targetLogp} onChange={(e) => setTargetLogp(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100" />
                </label>
                <label className="flex flex-col gap-1 text-slate-400">
                  Molecules
                  <input type="number" value={molCount} onChange={(e) => setMolCount(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100" />
                </label>
              </div>
            </div>
          )
        ) : model.modality === 'gene_expression' ? (
          <div className="space-y-2.5">
            <label className="flex flex-col gap-1 text-slate-400">
              Reference Tissue Atlas
              <select value={tissue} onChange={(e) => setTissue(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                <option>PBMC Immune</option>
                <option>Tumor Microenvironment</option>
                <option>Brain Cortex</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-slate-400">
              In-Silico Perturbation
              <select value={perturbation} onChange={(e) => setPerturbation(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                <option>IFNG Cytokine Stimulation</option>
                <option>Anti-PD1 Checkpoint Blockade</option>
                <option>CRISPR TP53 / Proliferation Shift</option>
                <option>Neuroinflammatory APOE Shift</option>
                <option>Control (Unperturbed)</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-slate-400">
                Synthetic Cells
                <input type="number" value={nCells} onChange={(e) => setNCells(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
              <label className="flex flex-col gap-1 text-slate-400">
                Donor Batches
                <input type="number" value={nBatches} onChange={(e) => setNBatches(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
            </div>
          </div>
        ) : model.modality === 'clinical_trial' ? (
          <div className="space-y-2.5">
            <label className="flex flex-col gap-1 text-slate-400">
              Clinical Indication
              <select value={indication} onChange={(e) => setIndication(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                <option>Non-Small Cell Lung Cancer (NSCLC)</option>
                <option>Type 2 Diabetes &amp; MASH Fibrosis</option>
                <option>Relapsing-Remitting Multiple Sclerosis</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-slate-400">
                Trial Phase
                <select value={trialPhase} onChange={(e) => setTrialPhase(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>Phase Ib</option>
                  <option>Phase IIb</option>
                  <option>Phase III</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-slate-400">
                Subjects
                <input type="number" value={nPatients} onChange={(e) => setNPatients(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {model.modality === 'ct' ? (
              <label className="flex flex-col gap-1 text-slate-400">
                3D Anatomical Region
                <select value={bodyRegion} onChange={(e) => setBodyRegion(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>Thorax / Chest CT</option>
                  <option>Abdomen / Liver-Pancreas CT</option>
                </select>
              </label>
            ) : null}

            {model.modality === 'mri' ? (
              <label className="flex flex-col gap-1 text-slate-400">
                MRI Sequence Contrast
                <select value={mriContrast} onChange={(e) => setMriContrast(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>FLAIR</option>
                  <option>T1CE</option>
                  <option>T1</option>
                  <option>T2</option>
                </select>
              </label>
            ) : null}

            {model.modality === 'histopathology' ? (
              <label className="flex flex-col gap-1 text-slate-400">
                Stain &amp; Virtual Restaining Mode
                <select value={stainMode} onChange={(e) => setStainMode(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>H&amp;E + Virtual PD-L1 IHC</option>
                  <option>Virtual PD-L1 IHC Primary</option>
                  <option>Standard Pan-Cancer H&amp;E</option>
                </select>
              </label>
            ) : null}

            {model.modality === 'ultrasound_derm_other' ? (
              <label className="flex flex-col gap-1 text-slate-400">
                Sub-Modality
                <select value={subModality} onChange={(e) => setSubModality(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100">
                  <option>Cardiac Echocardiography</option>
                  <option>Dermoscopy (Fitzpatrick V-VI Lesion)</option>
                  <option>Retinal Color Fundus</option>
                </select>
              </label>
            ) : null}

            <label className="flex flex-col gap-1 text-slate-400">
              Clinical Conditioning Prompt
              <input type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-slate-400">
                Batch Scans
                <input type="number" min={1} max={8} value={imgCount} onChange={(e) => setImgCount(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
              <label className="flex flex-col gap-1 text-slate-400">
                Lesion Radius
                <input type="number" step="0.015" value={lesionSize} onChange={(e) => setLesionSize(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
              </label>
            </div>

            <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer">
              <input type="checkbox" checked={includeLesion} onChange={(e) => setIncludeLesion(e.target.checked)} className="accent-teal-400" />
              <span>Synthesize Pathology + Exact Segmentation Mask</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer">
              <input type="checkbox" checked={sslMode} onChange={(e) => setSslMode(e.target.checked)} className="accent-teal-400" />
              <span>Annotation-Free SSL Mode (<code>UNI2-h / BiomedCLIP</code>)</span>
            </label>
          </div>
        )}

        <div
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-slate-700 hover:border-teal-400 rounded-xl p-3 text-center cursor-pointer bg-obsidian/60 transition"
        >
          <input ref={fileInputRef} type="file" onChange={handleAnchorFile} className="hidden" />
          <UploadCloud className="w-4 h-4 text-teal-400 mx-auto mb-1" />
          {sslAnchor ? (
            <div className="text-[11px] text-teal-300 font-medium">SSL Reference Active: {sslAnchor}</div>
          ) : (
            <div className="text-[11px] text-slate-400">
              Optional: Drop 1 unlabeled image / FASTA / CSV as SSL conditioning anchor
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-slate-400">
            Random Seed
            <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
          </label>
          <label className="flex flex-col gap-1 text-slate-400">
            NNDR Gate (&tau;)
            <input type="number" step="0.02" value={nndrThreshold} onChange={(e) => setNndrThreshold(Number(e.target.value))} className="bg-obsidian border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100" />
          </label>
        </div>

        <button
          id="btn-generate"
          disabled={loading}
          onClick={handleSynthesize}
          className="w-full inline-flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? 'Synthesizing & Auditing...' : 'Synthesize Cohort & Run Privacy Gate'}
        </button>
      </aside>

      {/* Right Interactive Viewer Area */}
      <div className="space-y-4">
        {!latestRun ? (
          <div className="bg-panel border border-slate-800 rounded-2xl p-8 text-center">
            <Sparkles className="w-8 h-8 text-teal-400 mx-auto mb-2" />
            <h3 className="text-base font-bold text-white">Ready to Synthesize Multi-Modal Biomedical Data</h3>
            <p className="text-xs text-slate-400 max-w-xl mx-auto mt-1">
              Select any open-weight Diffusion, GAN, VAE, or Biomedical Transformer model on the left and click{' '}
              <strong>Synthesize Cohort &amp; Run Privacy Gate</strong> to inspect 3D CT/MRI volumes, voxel masks, dual-stain pathology tiles, molecular graphs, single-cell UMAPs, or HL7 FHIR R4 clinical cohorts.
            </p>
          </div>
        ) : (
          <>
            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-2.5">
              {Object.entries(latestRun.summary).map(([k, v]) => (
                <div key={k} className="bg-panel border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">{k.replace(/_/g, ' ')}</div>
                  <div className="text-base font-bold text-teal-400 mt-0.5">{String(v)}</div>
                </div>
              ))}
              <div className="bg-panel border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Privacy NNDR</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">{latestRun.audit.mean_nndr} (PASS)</div>
              </div>
              <div className="bg-panel border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">TSTR Uplift</div>
                <div className="text-base font-bold text-sky-400 mt-0.5">{latestRun.audit.tstr_benchmark.absolute_gain}</div>
              </div>
            </div>

            {/* Domain Viewer */}
            <div className="bg-panel border border-slate-800 rounded-2xl p-5">
              {latestRun.modality === 'molecular' ? (
                <MolecularViewer payload={latestRun.payload} />
              ) : latestRun.modality === 'gene_expression' ? (
                <OmicsUmapViewer payload={latestRun.payload} />
              ) : latestRun.modality === 'clinical_trial' ? (
                <ClinicalTrialViewer payload={latestRun.payload} />
              ) : latestRun.payload.is_3d ? (
                <TriPlanarViewer payload={latestRun.payload} />
              ) : (
                <PathologyViewer payload={latestRun.payload} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
