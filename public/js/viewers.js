/**
 * Interactive Multi-Modal Biomedical Domain Viewers
 * - 3D Tri-Planar CT/MRI Slicer with HU Window/Level & Multi-Class Segmentation Overlay
 * - Histopathology Dual H&E <-> Virtual IHC Zoom Viewer
 * - 2D Chemical Skeletal SVG Renderer & Biological Sequence Inspector
 * - Single-Cell scRNA-seq UMAP Canvas & Marker Heatmap
 * - Clinical Trial Protocol, Cohort Table & HL7 FHIR R4 Inspector
 * - Live Fine-Tuning Telemetry SVG Chart & NNDR Privacy Gate
 */

const MASK_PALETTE = {
  1: [56, 189, 248],   // Parenchyma / Gray Matter
  2: [45, 212, 191],   // Lung / Ventricle / Kidney
  3: [167, 139, 250],  // Heart / Liver / White Matter
  4: [250, 204, 21],   // Cortical Bone / Skull
  5: [244, 63, 94],    // Target Synthetic Lesion / Tumor
};

export function triggerDownload(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ============================================================================
// 1. 2D Chemical Graph SVG & Biological Sequence Viewer
// ============================================================================
export function renderMoleculeSVG(graph) {
  const atoms = graph.atoms || [];
  const bonds = graph.bonds || [];
  if (!atoms.length) return "";

  const xs = atoms.map((a) => a.x);
  const ys = atoms.map((a) => a.y);
  const minX = Math.min(...xs) - 24;
  const maxX = Math.max(...xs) + 24;
  const minY = Math.min(...ys) - 24;
  const maxY = Math.max(...ys) + 24;
  const w = Math.max(180, maxX - minX);
  const h = Math.max(120, maxY - minY);

  const elemColor = {
    C: "#cbd5e1",
    N: "#38bdf8",
    O: "#f87171",
    F: "#34d399",
    Cl: "#4ade80",
    S: "#fbbf24",
  };

  let lines = "";
  for (const b of bonds) {
    const a1 = atoms[b.a];
    const a2 = atoms[b.b];
    if (!a1 || !a2) continue;
    lines += `<line x1="${a1.x}" y1="${a1.y}" x2="${a2.x}" y2="${a2.y}" stroke="#64748b" stroke-width="${b.order === 2 ? 3.0 : 1.8}" />`;
    if (b.order === 2) {
      lines += `<line x1="${a1.x}" y1="${a1.y - 3.2}" x2="${a2.x}" y2="${a2.y - 3.2}" stroke="#94a3b8" stroke-width="1.2" />`;
    }
  }

  let labels = "";
  for (const a of atoms) {
    if (a.element !== "C") {
      const col = elemColor[a.element] || "#e2e8f0";
      labels += `<circle cx="${a.x}" cy="${a.y}" r="8.5" fill="#070d19" />`;
      labels += `<text x="${a.x}" y="${a.y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${col}">${a.element}</text>`;
    }
  }

  return `<svg viewBox="${minX} ${minY} ${w} ${h}" width="100%" height="135">${lines}${labels}</svg>`;
}

export function mountMolecularViewer(container, payload) {
  if (payload.sub_type === "biological_sequences") {
    const rows = payload.records
      .map(
        (s) => `
      <tr>
        <td><code>${s.id}</code></td>
        <td>${s.sequence_type}</td>
        <td>${s.length}</td>
        <td><span class="tag ok">${s.conserved_motif}</span></td>
        <td>${s.gc_or_hydrophobic_pct}%</td>
        <td>${s.confidence_score}</td>
        <td><code style="font-size:11px">${s.sequence.slice(0, 44)}...</code></td>
      </tr>`
      )
      .join("");

    container.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3>Synthesized De Novo Biological Sequences (FASTA)</h3>
          <p class="muted">Conserved functional/regulatory motif conditioning verified.</p>
        </div>
        <button id="dl-fasta" class="btn btn-secondary btn-sm">Download .FASTA</button>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Type</th><th>Length</th><th>Motif</th><th>GC / Hydro%</th><th>Score</th><th>Sequence Preview</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    container.querySelector("#dl-fasta").onclick = () =>
      triggerDownload("biosynth_sequences.fasta", payload.fasta_export);
    return;
  }

  const cards = payload.records
    .map(
      (m) => `
    <div class="mol-card">
      <div class="badge-row">
        <span class="tag diffusion">${m.id}</span>
        <span class="tag ${m.lipinski_pass ? "ok" : "warn"}">${m.lipinski_pass ? "Lipinski Pass" : "MW>500"}</span>
        <span class="tag">QED ${m.qed}</span>
      </div>
      <div class="mol-svg-wrap">${renderMoleculeSVG(m.graph)}</div>
      <div class="repo-line">${m.smiles}</div>
      <div class="muted"><strong>Scaffold:</strong> ${m.scaffold} + ${m.r_group}</div>
      <div class="muted">MW: ${m.mw} | cLogP: ${m.clogp} | TPSA: ${m.tpsa} | SA: ${m.sa_score} | Vina: ${m.docking_kcal_mol} kcal/mol</div>
    </div>`
    )
    .join("");

  container.innerHTML = `
    <div class="card-header-row">
      <div>
        <h3>Synthesized Small-Molecule Library (2D Graph + 3D V2000 Conformer Ready)</h3>
        <p class="muted">Includes SELFIES syntactic guarantees, Lipinski Rule-of-5 checks, and synthetic accessibility (SA) scoring.</p>
      </div>
      <div class="btn-row">
        <button id="dl-sdf" class="btn btn-primary btn-sm">Export 3D .SDF</button>
        <button id="dl-mol-csv" class="btn btn-secondary btn-sm">Export .CSV</button>
      </div>
    </div>
    <div class="mol-grid">${cards}</div>`;

  container.querySelector("#dl-sdf").onclick = () =>
    triggerDownload("biosynth_molecules_3d.sdf", payload.sdf_export);
  container.querySelector("#dl-mol-csv").onclick = () => {
    const header = "id,smiles,scaffold,r_group,mw,clogp,tpsa,qed,sa_score,docking_kcal_mol\n";
    const body = payload.records
      .map((m) => `${m.id},"${m.smiles}","${m.scaffold}","${m.r_group}",${m.mw},${m.clogp},${m.tpsa},${m.qed},${m.sa_score},${m.docking_kcal_mol}`)
      .join("\n");
    triggerDownload("biosynth_molecules.csv", header + body, "text/csv");
  };
}

// ============================================================================
// 2. Single-Cell scRNA-seq UMAP & Expression Heatmap Viewer
// ============================================================================
export function mountOmicsViewer(container, payload) {
  const markers = payload.markers;
  const heatRows = payload.heatmap
    .map((row) => {
      const tds = row.mean_expression
        .map((v) => {
          const alpha = Math.min(0.9, v / 5.5);
          return `<td style="background:rgba(20,184,166,${alpha.toFixed(2)});color:${v > 2.6 ? "#042f2e" : "#e2e8f0"};font-weight:600">${v.toFixed(1)}</td>`;
        })
        .join("");
      return `<tr><td><strong>${row.cell_type}</strong> (${row.count})</td>${tds}</tr>`;
    })
    .join("");

  container.innerHTML = `
    <div class="card-header-row">
      <div>
        <h3>Single-Cell Transcriptomic Manifold (${payload.tissue} — ${payload.perturbation})</h3>
        <p class="muted">Interactive 2D UMAP projection (circles = Control, triangles = Perturbed) &amp; canonical log1p marker expression heatmap.</p>
      </div>
      <div class="btn-row">
        <button id="dl-omics-csv" class="btn btn-primary btn-sm">Download Count Matrix (.CSV)</button>
        <button id="dl-anndata" class="btn btn-secondary btn-sm">Export AnnData Metadata (.JSON)</button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:340px 1fr;gap:16px;align-items:start">
      <div class="plane-box">
        <canvas id="umap-canvas" width="320" height="280"></canvas>
        <div id="umap-legend" class="legend-row" style="justify-content:center"></div>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Cell Population</th>${markers.map((g) => `<th>${g}</th>`).join("")}</tr></thead>
          <tbody>${heatRows}</tbody>
        </table>
      </div>
    </div>`;

  const canvas = container.querySelector("#umap-canvas");
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#060b16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const palette = ["#2dd4bf", "#38bdf8", "#a78bfa", "#f59e0b", "#f43f5e", "#4ade80"];
  const types = [...new Set(payload.cells.map((c) => c.cell_type))];
  const colorMap = Object.fromEntries(types.map((t, i) => [t, palette[i % palette.length]]));

  for (const c of payload.cells) {
    const px = ((c.umap_x + 6.0) / 12.0) * (canvas.width - 30) + 15;
    const py = ((6.0 - c.umap_y) / 12.0) * (canvas.height - 30) + 15;
    ctx.fillStyle = colorMap[c.cell_type];
    ctx.beginPath();
    if (c.condition !== "Control") {
      ctx.moveTo(px, py - 4);
      ctx.lineTo(px - 3.5, py + 3);
      ctx.lineTo(px + 3.5, py + 3);
      ctx.closePath();
    } else {
      ctx.arc(px, py, 3.1, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  container.querySelector("#umap-legend").innerHTML = types
    .map((t) => `<span><i class="legend-swatch" style="background:${colorMap[t]}"></i>${t}</span>`)
    .join("");

  container.querySelector("#dl-omics-csv").onclick = () =>
    triggerDownload("biosynth_scrnaseq_counts.csv", payload.csv_export, "text/csv");
  container.querySelector("#dl-anndata").onclick = () =>
    triggerDownload("biosynth_anndata_meta.json", JSON.stringify(payload.anndata_preview, null, 2), "application/json");
}

// ============================================================================
// 3. Clinical Trial Protocol, Survival Cohort & HL7 FHIR R4 Viewer
// ============================================================================
export function mountClinicalViewer(container, payload) {
  const p = payload.protocol;
  const rows = payload.patients
    .slice(0, 20)
    .map(
      (r) => `
    <tr>
      <td><code>${r.usubjid}</code></td>
      <td><span class="tag ${r.arm === "Treatment" ? "diffusion" : ""}">${r.arm}</span></td>
      <td>${r.age} / ${r.sex[0]}</td>
      <td>${r.race_ethnicity}</td>
      <td>${r.biomarker_value}</td>
      <td>${r.pfs_months} mo</td>
      <td><strong>${r.best_response}</strong></td>
      <td>${r.adverse_event}</td>
    </tr>`
    )
    .join("");

  container.innerHTML = `
    <div class="card-header-row">
      <div>
        <h3>${p.protocol_id}: ${p.title}</h3>
        <p class="muted"><strong>Primary Endpoint:</strong> ${p.primary_endpoint} | <strong>ICD-10:</strong> ${p.icd10}</p>
      </div>
      <div class="btn-row">
        <button id="dl-cdisc" class="btn btn-primary btn-sm">Download CDISC Arm (.CSV)</button>
        <button id="dl-fhir" class="btn btn-secondary btn-sm">Download HL7 FHIR R4 (.JSON)</button>
      </div>
    </div>

    <div class="row-2" style="margin-bottom:14px">
      <div class="meta-box">
        <strong>Inclusion Criteria</strong>
        <ul style="margin:6px 0 0 18px;padding:0">${p.inclusion_criteria.map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>
      <div class="meta-box">
        <strong>Exclusion Criteria</strong>
        <ul style="margin:6px 0 0 18px;padding:0">${p.exclusion_criteria.map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>
    </div>

    <h4>Synthetic Subject-Level Trial Table (First 20 of ${payload.patients.length} Subjects)</h4>
    <div style="overflow-x:auto;margin-bottom:14px">
      <table class="data-table">
        <thead><tr><th>USUBJID</th><th>Arm</th><th>Age/Sex</th><th>Demographics</th><th>Biomarker</th><th>PFS</th><th>Response</th><th>Adverse Event</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <h4>Paired Unstructured Clinical Note + HL7 FHIR R4 Bundle Sample</h4>
    <pre class="code-block" style="max-height:220px">${JSON.stringify(payload.fhir_bundles[0], null, 2)}</pre>`;

  container.querySelector("#dl-cdisc").onclick = () =>
    triggerDownload(`${p.protocol_id}_cdisc.csv`, payload.csv_export, "text/csv");
  container.querySelector("#dl-fhir").onclick = () =>
    triggerDownload(`${p.protocol_id}_fhir_r4.json`, payload.fhir_export, "application/json");
}

// ============================================================================
// 4. 2D & 3D Medical Imaging Viewer (Tri-Planar Slicer + Pathology Dual Stain)
// ============================================================================
export function mountImagingViewer(container, payload) {
  if (payload.is_3d && payload.volume_data) {
    const vol = payload.volume_data;
    const [D, H, W] = vol.dimensions;
    let zIdx = Math.floor(D / 2);
    let yIdx = Math.floor(H / 2);
    let xIdx = Math.floor(W / 2);
    let showMask = true;
    let wl = vol.is_ct_hu ? -350 : 128;
    let ww = vol.is_ct_hu ? 1400 : 255;

    const legendItems = Object.entries(vol.mask_legend)
      .filter(([k]) => k !== "0")
      .map(([k, name]) => {
        const rgb = MASK_PALETTE[k] || [200, 200, 200];
        return `<span><i class="legend-swatch" style="background:rgb(${rgb.join(",")})"></i>${name}</span>`;
      })
      .join("");

    container.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3>Interactive 3D Tri-Planar Volume &amp; Voxel Segmentation Mask Inspector</h3>
          <p class="muted">Scrub Axial, Coronal, and Sagittal planes, switch Hounsfield Unit (HU) windows, and toggle automated multi-class anatomical + tumor ground-truth masks.</p>
        </div>
        <div class="btn-row">
          ${
            vol.is_ct_hu
              ? `<select id="hu-preset" style="width:auto">
                  <option value="-350,1400">Lung Window (WL -350 / WW 1400)</option>
                  <option value="50,380">Soft Tissue / Abdomen (WL 50 / WW 380)</option>
                  <option value="350,1600">Bone Window (WL 350 / WW 1600)</option>
                 </select>`
              : ""
          }
          <label class="checkbox-label" style="margin:0"><input type="checkbox" id="chk-mask-overlay" checked /><span>Overlay Segmentation Mask</span></label>
          <button id="dl-vol-json" class="btn btn-secondary btn-sm">Export 3D Volume + Mask (.JSON)</button>
        </div>
      </div>

      <div class="triplanar-grid">
        <div class="plane-box">
          <div><strong>Axial (Z = <span id="lbl-z">${zIdx}</span>/${D - 1})</strong></div>
          <canvas id="cv-axial" width="${W}" height="${H}"></canvas>
          <input type="range" id="sl-z" min="0" max="${D - 1}" value="${zIdx}" style="width:100%;margin-top:6px" />
        </div>
        <div class="plane-box">
          <div><strong>Coronal (Y = <span id="lbl-y">${yIdx}</span>/${H - 1})</strong></div>
          <canvas id="cv-coronal" width="${W}" height="${D * 4}"></canvas>
          <input type="range" id="sl-y" min="0" max="${H - 1}" value="${yIdx}" style="width:100%;margin-top:6px" />
        </div>
        <div class="plane-box">
          <div><strong>Sagittal (X = <span id="lbl-x">${xIdx}</span>/${W - 1})</strong></div>
          <canvas id="cv-sagittal" width="${H}" height="${D * 4}"></canvas>
          <input type="range" id="sl-x" min="0" max="${W - 1}" value="${xIdx}" style="width:100%;margin-top:6px" />
        </div>
      </div>
      <div class="legend-row">${legendItems}</div>

      <h4 style="margin-top:16px">Generated Cohort Thumbnails</h4>
      <div class="gallery-grid">
        ${payload.samples
          .map(
            (s) => `
          <div class="img-tile">
            <img src="${s.image_png}" alt="${s.id}" />
            <div><strong>${s.id}</strong></div>
            <div class="muted">${s.modality}</div>
            <a href="${s.image_png}" download="${s.id}.png" class="btn btn-secondary btn-sm" style="margin-top:5px;text-decoration:none">Download PNG</a>
          </div>`
          )
          .join("")}
      </div>`;

    const paintPixel = (huVal, maskCls) => {
      const low = wl - ww / 2.0;
      const gray = Math.max(0, Math.min(255, Math.round(((huVal - low) / ww) * 255)));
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

    const drawAllPlanes = () => {
      // Axial (W x H)
      const cvA = container.querySelector("#cv-axial");
      const ctxA = cvA.getContext("2d");
      const imgA = ctxA.createImageData(W, H);
      let p = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const [r, g, b] = paintPixel(vol.volume_hu[zIdx][y][x], vol.volume_mask[zIdx][y][x]);
          imgA.data[p++] = r;
          imgA.data[p++] = g;
          imgA.data[p++] = b;
          imgA.data[p++] = 255;
        }
      }
      ctxA.putImageData(imgA, 0, 0);

      // Coronal (W x D*4)
      const cvC = container.querySelector("#cv-coronal");
      const ctxC = cvC.getContext("2d");
      const imgC = ctxC.createImageData(W, D * 4);
      p = 0;
      for (let z = D - 1; z >= 0; z--) {
        for (let rep = 0; rep < 4; rep++) {
          for (let x = 0; x < W; x++) {
            const [r, g, b] = paintPixel(vol.volume_hu[z][yIdx][x], vol.volume_mask[z][yIdx][x]);
            imgC.data[p++] = r;
            imgC.data[p++] = g;
            imgC.data[p++] = b;
            imgC.data[p++] = 255;
          }
        }
      }
      ctxC.putImageData(imgC, 0, 0);

      // Sagittal (H x D*4)
      const cvS = container.querySelector("#cv-sagittal");
      const ctxS = cvS.getContext("2d");
      const imgS = ctxS.createImageData(H, D * 4);
      p = 0;
      for (let z = D - 1; z >= 0; z--) {
        for (let rep = 0; rep < 4; rep++) {
          for (let y = 0; y < H; y++) {
            const [r, g, b] = paintPixel(vol.volume_hu[z][y][xIdx], vol.volume_mask[z][y][xIdx]);
            imgS.data[p++] = r;
            imgS.data[p++] = g;
            imgS.data[p++] = b;
            imgS.data[p++] = 255;
          }
        }
      }
      ctxS.putImageData(imgS, 0, 0);
    };

    drawAllPlanes();

    container.querySelector("#sl-z").oninput = (e) => {
      zIdx = Number(e.target.value);
      container.querySelector("#lbl-z").textContent = zIdx;
      drawAllPlanes();
    };
    container.querySelector("#sl-y").oninput = (e) => {
      yIdx = Number(e.target.value);
      container.querySelector("#lbl-y").textContent = yIdx;
      drawAllPlanes();
    };
    container.querySelector("#sl-x").oninput = (e) => {
      xIdx = Number(e.target.value);
      container.querySelector("#lbl-x").textContent = xIdx;
      drawAllPlanes();
    };
    container.querySelector("#chk-mask-overlay").onchange = (e) => {
      showMask = e.target.checked;
      drawAllPlanes();
    };
    const huSel = container.querySelector("#hu-preset");
    if (huSel) {
      huSel.onchange = (e) => {
        const [newWl, newWw] = e.target.value.split(",").map(Number);
        wl = newWl;
        ww = newWw;
        drawAllPlanes();
      };
    }
    container.querySelector("#dl-vol-json").onclick = () =>
      triggerDownload("biosynth_3d_volume_and_mask.json", JSON.stringify(vol), "application/json");
    return;
  }

  // 2D Imaging Gallery (Histopathology Dual H&E + Virtual IHC, X-Ray, Ultrasound, Dermoscopy)
  const isPathology = payload.modality === "histopathology";
  container.innerHTML = `
    <div class="card-header-row">
      <div>
        <h3>Synthesized 2D Medical Imaging Cohort (${payload.modality.toUpperCase()})</h3>
        <p class="muted">${isPathology ? "Paired H&E morphology + Virtual DAB Immunohistochemistry (PD-L1/HER2) tiles generated via SSL/diffusion conditioning." : "Lossless radiographs/scans ready for downstream classifier & segmentation augmentation."}</p>
      </div>
    </div>
    <div class="gallery-grid">
      ${payload.samples
        .map(
          (s) => `
        <div class="img-tile">
          <img src="${s.image_png}" alt="${s.id}" />
          ${
            s.paired_ihc_png
              ? `<div class="row-2" style="margin-bottom:6px">
                  <div><small class="muted">H&amp;E Stain</small><img src="${s.paired_he_png}" alt="HE" /></div>
                  <div><small class="muted">Virtual IHC</small><img src="${s.paired_ihc_png}" alt="IHC" /></div>
                 </div>`
              : ""
          }
          <div><strong>${s.id}</strong></div>
          <div class="muted">${s.modality}</div>
          ${s.nuclei_count ? `<div class="muted">Segmented Nuclei: ${s.nuclei_count}</div>` : ""}
          <a href="${s.image_png}" download="${s.id}.png" class="btn btn-secondary btn-sm" style="margin-top:6px;text-decoration:none">Download PNG</a>
        </div>`
        )
        .join("")}
    </div>`;
}

// ============================================================================
// 5. Fine-Tuning Live SVG Telemetry & NNDR Privacy Gate Renderer
// ============================================================================
export function renderTelemetrySVG(history) {
  if (!history || !history.length) return `<p class="muted">Waiting for first training step...</p>`;
  const W = 680;
  const H = 185;
  const pad = 34;
  const maxStep = Math.max(...history.map((h) => h.step), 1);

  const ptsLoss = history
    .map((h, i) => {
      const x = pad + ((i / Math.max(1, history.length - 1)) * (W - pad * 2));
      const y = H - pad - Math.min(1, h.loss / 0.95) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const ptsCmmd = history
    .map((h, i) => {
      const x = pad + ((i / Math.max(1, history.length - 1)) * (W - pad * 2));
      const y = H - pad - Math.min(1, h.val_cmmd / 0.25) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="190" style="background:#060a14;border:1px solid #283548;border-radius:8px">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="#334155" />
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${H - pad}" stroke="#334155" />
      <polyline fill="none" stroke="#14b8a6" stroke-width="2.5" points="${ptsLoss}" />
      <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5,3" points="${ptsCmmd}" />
      <text x="${pad + 8}" y="${pad + 12}" fill="#14b8a6" font-size="11" font-weight="600">— Training Loss</text>
      <text x="${pad + 130}" y="${pad + 12}" fill="#38bdf8" font-size="11" font-weight="600">-- Validation CMMD (BiomedCLIP/UNI2-h)</text>
      <text x="${W - pad}" y="${H - 10}" text-anchor="end" fill="#94a3b8" font-size="11">Step ${maxStep}</text>
    </svg>`;
}

export function renderPrivacyAuditPanel(container, audit, runMeta) {
  const bars = audit.sample_checks
    .map((s) => {
      const pct = Math.round(s.nndr * 100);
      const ok = s.status === "PASS";
      return `
        <tr>
          <td>Sample #${s.sample_index}</td>
          <td>${s.d_nearest_real}</td>
          <td>${s.d_second_nearest}</td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:120px;height:8px;background:#0b1120;border-radius:4px;overflow:hidden">
                <div style="width:${pct}%;height:100%;background:${ok ? "#10b981" : "#ef4444"}"></div>
              </div>
              <strong>${s.nndr}</strong>
            </div>
          </td>
          <td><span class="tag ${ok ? "ok" : "warn"}">${s.status}</span></td>
        </tr>`;
    })
    .join("");

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Privacy Gate Status</div>
        <div class="kpi-val" style="color:${audit.gate_passed ? "#10b981" : "#ef4444"}">${audit.gate_passed ? "PASSED (SAFE)" : "BLOCKED"}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Mean Latent NNDR (&tau;=${audit.nndr_threshold})</div>
        <div class="kpi-val">${audit.mean_nndr}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">TSTR Downstream Gain</div>
        <div class="kpi-val">${audit.tstr_benchmark.absolute_gain}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Privacy Mechanism</div>
        <div class="kpi-val" style="font-size:13px">${audit.dp_guarantee}</div>
      </div>
    </div>

    <div class="meta-box" style="margin-bottom:14px">
      <strong>Audited Cohort:</strong> ${runMeta.model_name} (<code>${runMeta.id}</code>) |
      <strong>Encoder Space:</strong> <code>${audit.encoder_space}</code> |
      <strong>TSTR Utility (${audit.tstr_benchmark.metric}):</strong> Real-Only <code>${audit.tstr_benchmark.real_only_score}</code> &rarr; Real+Synthetic <code>${audit.tstr_benchmark.real_plus_synthetic_score}</code>
    </div>

    <h4>Sample-Level Nearest-Neighbor Memorization Check</h4>
    <table class="data-table">
      <thead><tr><th>Synthetic Sample</th><th>d(s, Real_1)</th><th>d(s, Real_2)</th><th>NNDR Ratio</th><th>Disposition</th></tr></thead>
      <tbody>${bars}</tbody>
    </table>`;
}
