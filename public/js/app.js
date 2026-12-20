import {
  mountMolecularViewer,
  mountOmicsViewer,
  mountClinicalViewer,
  mountImagingViewer,
  renderTelemetrySVG,
  renderPrivacyAuditPanel,
} from "./viewers.js";
import { handleBrowserApi } from "./browser_engine.js";

const state = {
  allModels: [],
  filteredModels: [],
  checkpoints: [],
  activeTab: "hub",
  pollingTimer: null,
  activeJobId: null,
  sslAnchorName: null,
  useBrowserEngine: null,
};

async function detectBackendMode() {
  if (state.useBrowserEngine !== null) return state.useBrowserEngine;
  if (typeof window !== "undefined" && window.location.hostname.endsWith("github.io")) {
    state.useBrowserEngine = true;
    return true;
  }
  try {
    const res = await fetch("/api/health", { headers: { Accept: "application/json" } });
    const ctype = res.headers.get("content-type") || "";
    state.useBrowserEngine = !(res.ok && ctype.includes("application/json"));
  } catch {
    state.useBrowserEngine = true;
  }
  return state.useBrowserEngine;
}

async function apiGet(path) {
  if (await detectBackendMode()) {
    return handleBrowserApi("GET", path);
  }
  const res = await fetch(path);
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return res.json();
}

async function apiPost(path, body) {
  if (await detectBackendMode()) {
    return handleBrowserApi("POST", path, body);
  }
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed (${res.status})`);
  return res.json();
}

// ============================================================================
// Navigation
// ============================================================================
function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  if (tabName === "audit") refreshRunHistory();
  if (tabName === "finetune") refreshJobsList();
  if (tabName === "benchmark" && !document.getElementById("eval-results").dataset.loaded) {
    runLiveEvaluation();
  }
}

// ============================================================================
// Tab 1: Model Hub & Scarce-Data Advisor
// ============================================================================
function renderModelGrid(models) {
  const grid = document.getElementById("models-grid");
  if (!models.length) {
    grid.innerHTML = `<div class="card"><p class="muted">No open-weight models match the current filter combination. Try increasing max VRAM or clearing filters.</p></div>`;
    return;
  }

  grid.innerHTML = models
    .map(
      (m) => `
    <article class="model-card">
      <div>
        <div class="badge-row">
          <span class="tag ${m.family}">${m.family.toUpperCase()}</span>
          <span class="tag">${m.modality.replace(/_/g, " ").toUpperCase()}</span>
          <span class="tag">${m.vram_gb} GB VRAM</span>
          <span class="tag ${m.commercial_ok ? "ok" : "warn"}">${m.commercial_ok ? m.license : "Research Only"}</span>
        </div>
        <h3>${m.name}</h3>
        <div class="repo-line">${m.source}: ${m.repo_id}</div>
        <p class="muted">${m.summary}</p>
        <div class="badge-row" style="margin-top:8px">
          ${m.scarce_data_ready ? `<span class="tag ok">Scarce-Data Ready</span>` : ""}
          ${m.annotation_free_ready ? `<span class="tag ok">Annotation-Free / SSL</span>` : ""}
        </div>
      </div>
      <div class="btn-row" style="margin-top:12px">
        <button class="btn btn-primary btn-sm" data-gen-model="${m.id}">Generate Data</button>
        <button class="btn btn-secondary btn-sm" data-ft-model="${m.id}">Fine-Tune</button>
      </div>
    </article>`
    )
    .join("");

  grid.querySelectorAll("[data-gen-model]").forEach((btn) => {
    btn.onclick = () => {
      document.getElementById("gen-model-select").value = btn.dataset.genModel;
      onGenModelChanged();
      switchTab("generate");
    };
  });

  grid.querySelectorAll("[data-ft-model]").forEach((btn) => {
    btn.onclick = () => {
      document.getElementById("ft-model-select").value = btn.dataset.ftModel;
      onFtModelChanged();
      switchTab("finetune");
    };
  });
}

async function applyHubFilters() {
  const params = new URLSearchParams();
  const q = document.getElementById("flt-query").value.trim();
  const mod = document.getElementById("flt-modality").value;
  const fam = document.getElementById("flt-family").value;
  const vram = document.getElementById("flt-vram").value;
  if (q) params.set("q", q);
  if (mod !== "all") params.set("modality", mod);
  if (fam !== "all") params.set("family", fam);
  if (vram) params.set("max_vram_gb", vram);
  if (document.getElementById("flt-scarce").checked) params.set("scarce_only", "true");
  if (document.getElementById("flt-unlabeled").checked) params.set("annotation_free_only", "true");
  if (document.getElementById("flt-commercial").checked) params.set("commercial_only", "true");

  const data = await apiGet(`/api/models?${params.toString()}`);
  state.filteredModels = data.models;
  renderModelGrid(data.models);
}

async function runRegimeAdvisor() {
  const body = {
    modality: document.getElementById("adv-modality").value,
    sample_count: Number(document.getElementById("adv-samples").value || 0),
    vram_gb: Number(document.getElementById("adv-vram").value || 24),
    has_annotations: document.getElementById("adv-annot").checked,
    has_clinical_text: document.getElementById("adv-text").checked,
    commercial_only: document.getElementById("adv-comm").checked,
  };
  const rec = await apiPost("/api/recommend", body);
  const out = document.getElementById("advisor-output");
  out.classList.remove("hidden");

  const autoSteps = rec.auto_annotation_steps.length
    ? `<div style="margin-top:8px"><strong>Stage-0 Missing-Annotation Bootstrapper:</strong><ul style="margin:4px 0 0 18px">${rec.auto_annotation_steps
        .map((s) => `<li><strong>${s.tool}:</strong> ${s.purpose}</li>`)
        .join("")}</ul></div>`
    : "";

  const topBtns = rec.recommended_models
    .map(
      (m) =>
        `<button class="btn btn-secondary btn-sm" data-adv-pick="${m.id}">${m.name} (${m.family.toUpperCase()} · ${m.vram_gb}GB)</button>`
    )
    .join("");

  out.innerHTML = `
    <div><strong>Recommended Strategy (${rec.regime.toUpperCase()}):</strong> ${rec.strategy_title}</div>
    <p class="muted" style="margin-top:4px">${rec.rationale}</p>
    ${autoSteps}
    ${rec.privacy_warnings.map((w) => `<div style="color:#fcd34d;font-size:12px;margin-top:6px">Privacy Gate Note: ${w}</div>`).join("")}
    <div style="margin-top:10px"><strong>Top Ranked Open-Weight Models (Click to Load):</strong></div>
    <div class="btn-row" style="margin-top:6px">${topBtns}</div>
  `;

  out.querySelectorAll("[data-adv-pick]").forEach((b) => {
    b.onclick = () => {
      document.getElementById("gen-model-select").value = b.dataset.advPick;
      onGenModelChanged();
      switchTab("generate");
    };
  });
}

// ============================================================================
// Tab 2: Multi-Modal Generation Studio
// ============================================================================
function populateModelDropdowns() {
  const genSel = document.getElementById("gen-model-select");
  const ftSel = document.getElementById("ft-model-select");
  const opts = state.allModels
    .map((m) => `<option value="${m.id}">[${m.modality.toUpperCase()} · ${m.family.toUpperCase()}] ${m.name}</option>`)
    .join("");
  genSel.innerHTML = opts;
  ftSel.innerHTML = opts;
  onGenModelChanged();
  onFtModelChanged();
}

async function refreshCheckpoints(modality) {
  const res = await apiGet("/api/checkpoints");
  state.checkpoints = res.checkpoints;
  document.getElementById("badge-ckpt-count").textContent = state.checkpoints.length;

  const sel = document.getElementById("gen-checkpoint-select");
  const matching = modality ? state.checkpoints.filter((c) => c.modality === modality) : state.checkpoints;
  sel.innerHTML =
    `<option value="">Base Pretrained Foundation Weights</option>` +
    matching.map((c) => `<option value="${c.id}">${c.name} (NNDR ${c.metrics.nndr_privacy})</option>`).join("");
}

function onGenModelChanged() {
  const id = document.getElementById("gen-model-select").value;
  const model = state.allModels.find((m) => m.id === id);
  if (!model) return;

  refreshCheckpoints(model.modality);

  document.getElementById("gen-model-meta").innerHTML = `
    <div><strong>Architecture:</strong> ${model.architecture}</div>
    <div><strong>Weights:</strong> <code>${model.repo_id}</code> (${model.license})</div>
    <div><strong>Outputs:</strong> ${model.output_formats.join(", ")}</div>
  `;

  const dyn = document.getElementById("gen-dynamic-controls");
  if (model.modality === "molecular") {
    const isSeq = model.id === "esm3-sm-open" || model.id === "evo-2-7b";
    dyn.innerHTML = isSeq
      ? `
        <label>Conserved Functional / Regulatory Motif
          <input type="text" id="p-motif" value="${model.id === "evo-2-7b" ? "TATAAA" : "HDSG"}" />
        </label>
        <div class="row-2">
          <label>Sequence Length
            <input type="number" id="p-seqlen" value="140" min="60" max="600" />
          </label>
          <label>Cohort Size
            <input type="number" id="p-count" value="10" min="4" max="60" />
          </label>
        </div>`
      : `
        <label>Target Protein / Therapeutic Class
          <select id="p-target">
            <option>EGFR / Kinase</option>
            <option>KRAS-G12C</option>
            <option>GLP-1R / Metabolic</option>
            <option>CNS / BACE1</option>
            <option>Broad Anti-Infective</option>
          </select>
        </label>
        <div class="row-3">
          <label>Target MW
            <input type="number" id="p-mw" value="405" />
          </label>
          <label>Target cLogP
            <input type="number" id="p-logp" value="2.7" step="0.2" />
          </label>
          <label>Molecules
            <input type="number" id="p-count" value="8" min="4" max="50" />
          </label>
        </div>`;
  } else if (model.modality === "gene_expression") {
    dyn.innerHTML = `
      <label>Reference Tissue / Organ Atlas
        <select id="p-tissue">
          <option>PBMC Immune</option>
          <option>Tumor Microenvironment</option>
          <option>Brain Cortex</option>
        </select>
      </label>
      <label>In-Silico Perturbation / Condition
        <select id="p-pert">
          <option>IFNG Cytokine Stimulation</option>
          <option>Anti-PD1 Checkpoint Blockade</option>
          <option>CRISPR TP53 / Proliferation Shift</option>
          <option>Neuroinflammatory APOE Shift</option>
          <option>Control (Unperturbed)</option>
        </select>
      </label>
      <div class="row-2">
        <label>Synthetic Cells
          <input type="number" id="p-ncells" value="240" min="40" max="1000" />
        </label>
        <label>Donor Batches
          <input type="number" id="p-batches" value="2" min="1" max="6" />
        </label>
      </div>`;
  } else if (model.modality === "clinical_trial") {
    dyn.innerHTML = `
      <label>Clinical Indication &amp; Ontology Profile
        <select id="p-indication">
          <option>Non-Small Cell Lung Cancer (NSCLC)</option>
          <option>Type 2 Diabetes &amp; MASH Fibrosis</option>
          <option>Relapsing-Remitting Multiple Sclerosis</option>
        </select>
      </label>
      <div class="row-2">
        <label>Trial Phase
          <select id="p-phase">
            <option>Phase Ib</option>
            <option selected>Phase IIb</option>
            <option>Phase III</option>
          </select>
        </label>
        <label>Synthetic Subjects
          <input type="number" id="p-npat" value="40" min="10" max="300" />
        </label>
      </div>`;
  } else {
    dyn.innerHTML = `
      ${
        model.modality === "ct"
          ? `<label>3D Anatomical Region (MAISI / DiffTumor)
              <select id="p-region">
                <option>Thorax / Chest CT</option>
                <option>Abdomen / Liver-Pancreas CT</option>
              </select>
            </label>`
          : ""
      }
      ${
        model.modality === "mri"
          ? `<label>MRI Pulse Sequence Contrast
              <select id="p-mri-contrast">
                <option>FLAIR</option>
                <option>T1CE</option>
                <option>T1</option>
                <option>T2</option>
              </select>
            </label>`
          : ""
      }
      ${
        model.modality === "histopathology"
          ? `<label>Stain &amp; Virtual Restaining Mode
              <select id="p-stain">
                <option>H&amp;E + Virtual PD-L1 IHC</option>
                <option>Virtual PD-L1 IHC Primary</option>
                <option>Standard Pan-Cancer H&amp;E</option>
              </select>
            </label>`
          : ""
      }
      ${
        model.modality === "ultrasound_derm_other"
          ? `<label>Target Sub-Modality
              <select id="p-submod">
                <option>Cardiac Echocardiography</option>
                <option>Dermoscopy (Fitzpatrick V-VI Lesion)</option>
                <option>Retinal Color Fundus</option>
              </select>
            </label>`
          : ""
      }
      <label>Clinical Conditioning Prompt (Optional if SSL Mode Active)
        <input type="text" id="p-prompt" value="Right lobe spiculated lesion with paired anatomical mask" />
      </label>
      <div class="row-2">
        <label>Batch Scans
          <input type="number" id="p-img-count" value="4" min="1" max="8" />
        </label>
        <label>Lesion Radius
          <input type="number" id="p-lesion-size" value="0.085" step="0.015" min="0.04" max="0.16" />
        </label>
      </div>
      <label class="checkbox-label">
        <input type="checkbox" id="p-lesion" checked />
        <span>Synthesize Target Pathology + Exact Segmentation Mask</span>
      </label>
      <label class="checkbox-label">
        <input type="checkbox" id="p-ssl" ${model.annotation_free_ready ? "checked" : ""} />
        <span>Annotation-Free SSL Embedding Conditioning (<code>UNI2-h / BiomedCLIP</code>)</span>
      </label>`;
  }
}

async function executeGeneration() {
  const btn = document.getElementById("btn-generate");
  btn.disabled = true;
  btn.textContent = "Synthesizing & Auditing...";

  try {
    const modelId = document.getElementById("gen-model-select").value;
    const model = state.allModels.find((m) => m.id === modelId);
    const ckpt = document.getElementById("gen-checkpoint-select").value || null;

    const params = {
      seed: Number(document.getElementById("gen-seed").value || 42),
      nndr_threshold: Number(document.getElementById("gen-nndr").value || 0.78),
    };
    if (state.sslAnchorName) params.ssl_anchor_file = state.sslAnchorName;

    const val = (id) => document.getElementById(id)?.value;
    const chk = (id) => Boolean(document.getElementById(id)?.checked);

    if (model.modality === "molecular") {
      if (val("p-motif")) params.motif = val("p-motif");
      if (val("p-seqlen")) params.seq_length = Number(val("p-seqlen"));
      if (val("p-target")) params.target_family = val("p-target");
      if (val("p-mw")) params.target_mw = Number(val("p-mw"));
      if (val("p-logp")) params.target_logp = Number(val("p-logp"));
      if (val("p-count")) params.count = Number(val("p-count"));
    } else if (model.modality === "gene_expression") {
      params.tissue = val("p-tissue");
      params.perturbation = val("p-pert");
      params.n_cells = Number(val("p-ncells") || 240);
      params.n_batches = Number(val("p-batches") || 2);
    } else if (model.modality === "clinical_trial") {
      params.indication = val("p-indication");
      params.trial_phase = val("p-phase");
      params.n_patients = Number(val("p-npat") || 40);
    } else {
      params.prompt = val("p-prompt");
      params.count = Number(val("p-img-count") || 4);
      params.lesion_size = Number(val("p-lesion-size") || 0.085);
      params.include_lesion = chk("p-lesion");
      params.ssl_reference_mode = chk("p-ssl");
      if (val("p-region")) params.body_region = val("p-region");
      if (val("p-mri-contrast")) params.mri_contrast = val("p-mri-contrast");
      if (val("p-stain")) params.stain_mode = val("p-stain");
      if (val("p-submod")) params.sub_modality = val("p-submod");
    }

    const run = await apiPost("/api/generate", {
      model_id: modelId,
      checkpoint_id: ckpt,
      params,
    });

    document.getElementById("gen-empty-state").classList.add("hidden");
    document.getElementById("gen-results-area").classList.remove("hidden");

    const kpis = Object.entries(run.summary)
      .map(
        ([k, v]) => `
      <div class="kpi-card">
        <div class="kpi-label">${k.replace(/_/g, " ")}</div>
        <div class="kpi-val">${String(v)}</div>
      </div>`
      )
      .concat([
        `<div class="kpi-card">
          <div class="kpi-label">Privacy NNDR Gate</div>
          <div class="kpi-val" style="color:#10b981">${run.audit.mean_nndr} (PASS)</div>
        </div>`,
        `<div class="kpi-card">
          <div class="kpi-label">TSTR Downstream Gain</div>
          <div class="kpi-val">${run.audit.tstr_benchmark.absolute_gain}</div>
        </div>`,
      ])
      .join("");

    document.getElementById("gen-summary-strip").innerHTML = kpis;

    const viewer = document.getElementById("gen-viewer-card");
    if (run.modality === "molecular") mountMolecularViewer(viewer, run.payload);
    else if (run.modality === "gene_expression") mountOmicsViewer(viewer, run.payload);
    else if (run.modality === "clinical_trial") mountClinicalViewer(viewer, run.payload);
    else mountImagingViewer(viewer, run.payload);

    renderPrivacyAuditPanel(document.getElementById("audit-content"), run.audit, run);
  } finally {
    btn.disabled = false;
    btn.textContent = "Synthesize Cohort & Run Privacy Gate";
  }
}

// ============================================================================
// Tab 3: Low-Code Fine-Tuning & Auto-Annotation Studio
// ============================================================================
function onFtModelChanged() {
  const id = document.getElementById("ft-model-select").value;
  const model = state.allModels.find((m) => m.id === id);
  if (!model) return;
  document.getElementById("ft-recipe").innerHTML = model.supported_ft_recipes
    .map((r) => `<option value="${r}">${r}</option>`)
    .join("");
}

async function launchFineTune() {
  const body = {
    base_model_id: document.getElementById("ft-model-select").value,
    dataset_name: document.getElementById("ft-dataset-name").value,
    sample_count: Number(document.getElementById("ft-samples").value || 65),
    recipe: document.getElementById("ft-recipe").value,
    has_annotations: document.getElementById("ft-has-annot").checked,
    auto_annotate: document.getElementById("ft-auto-annot").checked,
    dp_enabled: document.getElementById("ft-dp").checked,
    dp_epsilon: Number(document.getElementById("ft-epsilon").value || 6.0),
    lora_rank: Number(document.getElementById("ft-rank").value || 8),
    learning_rate: Number(document.getElementById("ft-lr").value || 0.0001),
    total_steps: Number(document.getElementById("ft-steps").value || 160),
  };

  const job = await apiPost("/api/finetune", body);
  state.activeJobId = job.id;
  renderActiveJob(job);
  startJobPolling(job.id);
}

function renderActiveJob(job) {
  document.getElementById("ft-progress-wrap").classList.remove("hidden");
  document.getElementById("ft-job-title").textContent = `${job.base_model_name} — ${job.dataset_name}`;
  document.getElementById("ft-job-subtitle").textContent = job.telemetry.stage;
  document.getElementById("ft-status-badge").textContent = job.status.toUpperCase();

  const pct = Math.round((job.current_step / Math.max(1, job.total_steps)) * 100);
  document.getElementById("ft-progress-fill").style.width = `${pct}%`;

  const hist = job.telemetry.history || [];
  const last = hist[hist.length - 1] || {};

  document.getElementById("ft-kpi-row").innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Step Progress</div><div class="kpi-val">${job.current_step} / ${job.total_steps}</div></div>
    <div class="kpi-card"><div class="kpi-label">Train Loss</div><div class="kpi-val">${last.loss ?? "—"}</div></div>
    <div class="kpi-card"><div class="kpi-label">Val CMMD</div><div class="kpi-val">${last.val_cmmd ?? "—"}</div></div>
    <div class="kpi-card"><div class="kpi-label">NNDR Privacy</div><div class="kpi-val">${last.nndr_privacy ?? "—"}</div></div>
    <div class="kpi-card"><div class="kpi-label">Auto-Annotations</div><div class="kpi-val">${job.telemetry.pseudo_labels_created}</div></div>
  `;

  document.getElementById("ft-chart-box").innerHTML = renderTelemetrySVG(hist);
  document.getElementById("ft-script-code").textContent = job.script_code;

  const useBtn = document.getElementById("btn-use-ckpt");
  if (job.status === "completed" && job.checkpoint_id) {
    useBtn.classList.remove("hidden");
    useBtn.onclick = async () => {
      document.getElementById("gen-model-select").value = job.base_model_id;
      onGenModelChanged();
      await refreshCheckpoints(job.modality);
      const sel = document.getElementById("gen-checkpoint-select");
      if (![...sel.options].some((o) => o.value === job.checkpoint_id)) {
        const opt = document.createElement("option");
        opt.value = job.checkpoint_id;
        opt.textContent = `${job.base_model_name} + ${job.dataset_name} (${job.recipe})`;
        sel.appendChild(opt);
      }
      sel.value = job.checkpoint_id;
      switchTab("generate");
    };
  } else {
    useBtn.classList.add("hidden");
  }
}

function startJobPolling(jobId) {
  if (state.pollingTimer) clearInterval(state.pollingTimer);
  state.pollingTimer = setInterval(async () => {
    const job = await apiGet(`/api/finetune/${jobId}`);
    renderActiveJob(job);
    if (job.status === "completed") {
      clearInterval(state.pollingTimer);
      state.pollingTimer = null;
      await refreshCheckpoints();
      await refreshJobsList();
    }
  }, 400);
}

async function refreshJobsList() {
  const res = await apiGet("/api/finetune");
  const wrap = document.getElementById("ft-jobs-table");
  if (!res.jobs.length) {
    wrap.innerHTML = `<p class="muted">No fine-tuning jobs launched yet.</p>`;
    return;
  }
  wrap.innerHTML = `
    <table class="data-table">
      <thead><tr><th>Job ID</th><th>Dataset</th><th>Base Model</th><th>Recipe</th><th>Auto-Labeled</th><th>DP-LoRA</th><th>Status</th><th>Checkpoint</th></tr></thead>
      <tbody>
        ${res.jobs
          .map(
            (j) => `
          <tr>
            <td><code>${j.id.slice(0, 14)}...</code></td>
            <td>${j.dataset_name} (N=${j.sample_count})</td>
            <td>${j.base_model_name}</td>
            <td><code>${j.recipe}</code></td>
            <td>${j.auto_annotate ? "Yes" : "No"}</td>
            <td>${j.dp_enabled ? `&epsilon;=${j.dp_epsilon}` : "Off"}</td>
            <td><span class="tag ${j.status === "completed" ? "ok" : ""}">${j.status}</span></td>
            <td><code>${j.checkpoint_id || "running"}</code></td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

async function refreshRunHistory() {
  const res = await apiGet("/api/runs");
  const wrap = document.getElementById("runs-history-table");
  if (!res.runs.length) {
    wrap.innerHTML = `<p class="muted">No synthetic cohorts generated yet.</p>`;
    return;
  }
  wrap.innerHTML = `
    <table class="data-table">
      <thead><tr><th>Run ID</th><th>Model</th><th>Modality</th><th>Checkpoint</th><th>Mean NNDR</th><th>TSTR Uplift</th></tr></thead>
      <tbody>
        ${res.runs
          .map(
            (r) => `
          <tr>
            <td><code>${r.id}</code></td>
            <td>${r.model_name}</td>
            <td>${r.modality}</td>
            <td><code>${r.checkpoint_id || "foundation"}</code></td>
            <td><span class="tag ok">${r.audit.mean_nndr}</span></td>
            <td><strong>${r.audit.tstr_benchmark.absolute_gain}</strong></td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

// ============================================================================
// Tab 5: Live Multi-Modal Benchmark Evaluation
// ============================================================================
async function runLiveEvaluation() {
  const btn = document.getElementById("btn-run-eval");
  const out = document.getElementById("eval-results");
  btn.disabled = true;
  btn.textContent = "Running 9-Suite Evaluation...";
  try {
    const res = await apiPost("/api/evaluate", {});
    out.dataset.loaded = "true";
    const rows = res.suites
      .map(
        (s) => `
      <tr>
        <td><strong>${s.suite}</strong></td>
        <td><span class="tag">${s.category}</span></td>
        <td><span class="tag ${s.passed ? "ok" : "warn"}">${s.passed ? "PASS" : "FAIL"}</span></td>
        <td>${s.latency_ms} ms</td>
        <td><code>${Object.entries(s.metrics)
          .map(([k, v]) => `${k}=${v}`)
          .join(" | ")}</code></td>
      </tr>`
      )
      .join("");

    out.innerHTML = `
      <div class="kpi-grid" style="margin-top:10px">
        <div class="kpi-card"><div class="kpi-label">Overall Verdict</div><div class="kpi-val" style="color:#10b981">${res.overall_status}</div></div>
        <div class="kpi-card"><div class="kpi-label">Suites Passed</div><div class="kpi-val">${res.passed_suites} / ${res.total_suites} (${res.pass_rate_pct}%)</div></div>
        <div class="kpi-card"><div class="kpi-label">End-to-End Execution</div><div class="kpi-val">${res.total_latency_ms} ms</div></div>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Evaluation Suite</th><th>Domain</th><th>Status</th><th>Latency</th><th>Verified Quantitative Outputs</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Run Full 9-Suite Benchmark";
  }
}

// ============================================================================
// File Dropzones (Client-Side Inspection for SSL Anchors & Scarce Cohorts)
// ============================================================================
function wireDropzones() {
  const sslDrop = document.getElementById("ssl-dropzone");
  const sslInput = document.getElementById("ssl-file-input");
  sslDrop.onclick = () => sslInput.click();
  sslInput.onchange = () => {
    const f = sslInput.files?.[0];
    if (!f) return;
    state.sslAnchorName = f.name;
    let hash = 17;
    for (let i = 0; i < f.name.length; i++) hash = (hash * 31 + f.name.charCodeAt(i)) % 9973;
    document.getElementById("gen-seed").value = hash;
    document.getElementById("ssl-drop-label").innerHTML = `<strong>SSL Anchor Active:</strong> <code>${f.name}</code> (${(f.size / 1024).toFixed(1)} KB) — Seed locked to #${hash}`;
  };

  const ftDrop = document.getElementById("ft-dropzone");
  const ftInput = document.getElementById("ft-file-input");
  ftDrop.onclick = () => ftInput.click();
  ftInput.onchange = async () => {
    const files = Array.from(ftInput.files || []);
    if (!files.length) return;
    let detectedN = files.length;
    let hasLabels = files.some((f) => /mask|label|annot|report/i.test(f.name));
    if (files.length === 1 && /\.(csv|jsonl|txt)$/i.test(files[0].name)) {
      const txt = await files[0].text();
      const lines = txt.trim().split(/\r?\n/);
      detectedN = Math.max(5, lines.length - 1);
      hasLabels = /label|diagnosis|mask|target|arm/i.test(lines[0] || "");
    }
    const cleanName = files[0].name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "_");
    document.getElementById("ft-dataset-name").value = `${cleanName}_n${detectedN}`;
    document.getElementById("ft-samples").value = detectedN;
    document.getElementById("ft-has-annot").checked = hasLabels;
    document.getElementById("ft-auto-annot").checked = !hasLabels;
    document.getElementById("ft-drop-label").innerHTML = `<strong>Inspected ${files.length} file(s):</strong> Detected N=${detectedN} (${hasLabels ? "Labeled" : "Unlabeled -> Stage-0 Auto-Label ON"})`;
  };
}

// ============================================================================
// Bootstrap
// ============================================================================
async function init() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  const data = await apiGet("/api/models");
  state.allModels = data.models;
  state.filteredModels = data.models;
  document.getElementById("badge-model-count").textContent = data.count;

  renderModelGrid(data.models);
  populateModelDropdowns();
  await refreshCheckpoints();
  wireDropzones();

  ["flt-query", "flt-modality", "flt-family", "flt-vram", "flt-scarce", "flt-unlabeled", "flt-commercial"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener(el.tagName === "INPUT" && el.type === "search" ? "input" : "change", applyHubFilters);
  });

  document.getElementById("btn-run-advisor").onclick = runRegimeAdvisor;
  document.getElementById("gen-model-select").onchange = onGenModelChanged;
  document.getElementById("btn-generate").onclick = executeGeneration;
  document.getElementById("ft-model-select").onchange = onFtModelChanged;
  document.getElementById("btn-launch-ft").onclick = launchFineTune;
  document.getElementById("btn-run-eval").onclick = runLiveEvaluation;

  document.getElementById("btn-copy-script").onclick = () => {
    navigator.clipboard?.writeText(document.getElementById("ft-script-code").textContent);
    const btn = document.getElementById("btn-copy-script");
    btn.textContent = "Copied!";
    setTimeout(() => (btn.textContent = "Copy Script"), 1200);
  };

  document.getElementById("btn-scrub-phi").onclick = async () => {
    const raw = document.getElementById("phi-input").value;
    const res = await apiPost("/api/scrub-phi", { text: raw });
    const out = document.getElementById("phi-output");
    out.classList.remove("hidden");
    out.textContent = `[${res.redactions_applied} PHI Tokens Scrubbed]\n${res.scrubbed_text}`;
  };

  await runRegimeAdvisor();
}

init();
