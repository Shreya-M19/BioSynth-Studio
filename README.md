# BioSynth Studio

**End-to-End Multi-Modal Biomedical Synthetic Data Generation, Missing-Metadata Auto-Annotation & Low-Code Fine-Tuning Platform**

[![License](https://img.shields.io/badge/License-Apache_2.0-teal.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.11%2B-38bdf8.svg)](pyproject.toml)
[![Open-Weight Models](https://img.shields.io/badge/Open--Weight_Models-43_Curated-2dd4bf.svg)](backend/model_registry.py)
[![Live Demo](https://img.shields.io/badge/Live_App-GitHub_Pages-10b981.svg)](https://shreya-m19.github.io/BioSynth-Studio/)

- **Live Web Application:** https://shreya-m19.github.io/BioSynth-Studio/
- **GitHub Repository:** https://github.com/Shreya-M19/BioSynth-Studio

**BioSynth Studio** unifies **textual & biological sequence modalities** (small molecules, proteins/DNA, single-cell & bulk gene expression, clinical trial protocols/CDISC cohorts, longitudinal HL7 FHIR R4 EHRs) and **2D/3D medical imaging modalities** (volumetric CT, chest X-rays, pan-cancer histopathology WSI tiles, multi-contrast MRI, echocardiography/ultrasound, dermoscopy, retinal OCT/fundus) across **Diffusion / Rectified Flow**, **GAN**, **VAE / VQ-VAE**, and **Biomedical Transformer / LLM** open-weight models.

It is specifically engineered for **image-scarce (`N < 500`)** and **metadata/annotation-absent** clinical regimes.

---

## Core Architecture

```mermaid
flowchart LR
    subgraph UI["Web Studio (public/)"]
        Hub["Model Hub & Scarce-Data Advisor"]
        Gen["Multi-Modal Generation Studio"]
        FT["Fine-Tuning & Auto-Annotation Wizard"]
        Eval["NNDR Privacy Gate & 9-Suite Evaluator"]
    end

    subgraph API["Control Plane (backend/ & api/index.py)"]
        Router["REST Router + Stateless Job Sync"]
        Rec["Regime Recommender (Low-N & Unlabeled)"]
        Audit["NNDR Memorization & TSTR Utility Gate"]
    end

    subgraph Engines["Domain Synthesis & Adaptation Engines"]
        Mol["Molecular 2D/3D SDF + DNA/Protein FASTA"]
        Omics["scRNA-seq ZINB/Diffusion + UMAP"]
        Clin["Clinical Trial Protocols + CDISC + FHIR R4"]
        Img["3D CT/MRI Volumes + Voxel Masks + Dual H&E/IHC"]
    end

    UI <--> API
    API --> Engines
    Engines --> Audit
```

---

## Curated Open-Weight Model Catalog

| Domain / Modality | Diffusion / Rectified Flow | GANs | VAEs / VQ-VAEs | LLMs / Bio-Transformers & Hybrid |
| :--- | :--- | :--- | :--- | :--- |
| **Small Molecules, Proteins & Genomics** | `DiffSBDD`, `TargetDiff`, `GeoLDM` | — | `JT-VAE`, `HierVAE` | `TxGemma` (2B/9B/27B), `LlaSMol`, `ChemLLM`, `SAFE-GPT`, `BioT5+`, `ESM3-Open`, `Evo 2` (7B/40B) |
| **Single-Cell & Bulk Gene Expression** | `scDiffusion`, `scLDM` (Flow DiT), `Squidiff` | `cscGAN`, `scGAN` | `scVI`, `totalVI`, `CPA` (`scvi-tools`) | `scGPT` (33M cells), `Geneformer V2` (95M cells) |
| **Clinical Trials & Longitudinal EHR** | `TabDDPM` (Tabular Trial Arms) | `CTGAN` | `TVAE` | `MedGemma` (4B/27B), `Panacea-7B`, `OpenBioLLM`, `BioMistral-7B`, `HALO / CEHR-GPT`, `Synthea + LLM Bridge` |
| **3D / 2D CT Scans** | `NVIDIA MAISI-v2` (3D CT + 127-class masks), `DiffTumor` (3D lesion inpainting), `GenerateCT`, `MedSyn` | `HA-GAN` (3D Thorax), `3D CycleGAN / RegGAN` | `MONAI 3D AutoencoderKL & VQ-VAE` | — |
| **2D Radiography / X-Ray** | `RoentGen-v2` (Demographic fairness), `Cheff`, `RadEdit` (BiomedCLIP mask edit), `Medfusion` | `StyleGAN2-ADA` (Ultra-scarce `N=100-500`) | `MONAI 2D KL-VAE & VQ-VAE` | — |
| **Digital Histopathology (WSI)** | `PixCell` (`UNI2-h` annotation-free SSL), `PathLDM` (`PLIP` TIL conditioning) | `HistAuGAN`, `CUT / CycleGAN` (Unpaired H&E $\rightarrow$ Virtual IHC) | `VQ-GAN (TCGA)` | — |
| **Multi-Contrast 3D MRI** | `MONAI 3D Brain-LDM`, `SynDiff` (Unpaired MRI contrasts), `Med-DDPM` | `BrainSPADE 3D`, `ResViT` | `MONAI 3D β-VAE` | — |
| **Ultrasound, Dermoscopy & Retina** | `EchoDiffusion` (LVEF-conditioned), `Derm-T2IM`, `Medfusion-ISIC/AIROGS` | `RetinaGAN` | `IMPA` (Cell Painting) | — |

---

## Handling Scarce Images & Missing Metadata/Annotations

1. **Zero-Label Self-Supervised Conditioning (`PixCell` / `UNI2-h` & `BiomedCLIP`):** Drop a single unlabeled biopsy tile or radiograph to condition generation in frozen SSL latent space—zero clinical captions or manual labels needed.
2. **Stage-0 Missing-Annotation Bootstrapper:** Automatically invokes `TotalSegmentator v2` / `MONAI VISTA-3D` (3D CT/MRI masks), `MedSAM-2` (2D radiographs), `MedGemma-4B` (structured clinical impressions), or `scVI Leiden` before adapter fine-tuning.
3. **Healthy-to-Lesion Inpainting (`DiffTumor` & `RadEdit`):** Synthesizes rare tumors onto abundant healthy organ scans together with exact ground-truth voxel masks.
4. **Adaptive Few-Shot Training Recipes:** Auto-selects `Rank-4/8 LoRA + Prior Preservation`, `StyleGAN2-ADA` (`r_t = 0.6`), `QLoRA + Opacus DP-SGD`, or `scArches` reference surgery, and exports standalone PyTorch / MONAI / Diffusers / PEFT scripts.
5. **Privacy & Memorization Gate (`NNDR` + `TSTR`):** Screens generated samples in domain encoder space (`NNDR = d1 / d2 >= tau`) to prevent patient data regurgitation and estimates downstream `Train-on-Synthetic, Test-on-Real` (`TSTR`) Dice/AUROC gains.

---

## Quick Start

### 1. Full-Stack Development (Python API + React/Vite HMR)

```bash
git clone https://github.com/Shreya-M19/BioSynth-Studio.git
cd BioSynth-Studio

# Terminal 1 — Start Python Backend API (:8765)
make dev

# Terminal 2 — Start React + TypeScript + Tailwind Vite Dev Server (:5173)
cd frontend && npm install && npm run dev
```

*(Note: `make dev` on port `8765` also serves the pre-built production React bundle from `public/` directly with zero Node runtime required.)*

### 2. Run Automated Integration & 9-Suite Benchmark Tests

```bash
make test
```

### 3. Multi-Container GPU Worker Stack (Docker Compose)

```bash
docker compose up --build
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, loaded open-weight model count, registered checkpoints |
| `GET` | `/api/models` | Filter models by `modality`, `family`, `max_vram_gb`, `scarce_only`, `annotation_free_only`, `commercial_only`, `q` |
| `POST` | `/api/recommend` | Scarce-data & annotation-absent regime recommender |
| `POST` | `/api/generate` | Multi-modal cohort synthesis + automatic `NNDR` privacy & `TSTR` utility gate |
| `POST` | `/api/finetune` | Launch adaptation job + Stage-0 auto-annotation + generate standalone GPU script |
| `GET` | `/api/finetune/<id>` | Poll live step loss, `CMMD`, and `NNDR` telemetry (serverless stateless compatible) |
| `POST` | `/api/scrub-phi` | HIPAA Safe-Harbor clinical text & DICOM metadata PHI scrubber |
| `POST` | `/api/evaluate` | Execute full 9-suite multi-modal functional & quantitative benchmark |
