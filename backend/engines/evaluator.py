"""Comprehensive Multi-Modal Feature & Functionality Benchmark Evaluator."""

from __future__ import annotations
import time
from typing import Any

from backend.engines.clinical import generate_clinical_cohort
from backend.engines.finetune import build_training_script, scrub_phi_text
from backend.engines.imaging import generate_imaging_cohort
from backend.engines.molecular import generate_molecular_cohort
from backend.engines.omics import generate_omics_cohort
from backend.engines.privacy_audit import run_privacy_and_utility_audit
from backend.model_registry import OPEN_WEIGHT_MODELS, get_model_by_id, list_models
from backend.recommender import recommend_pipeline


def run_full_platform_evaluation() -> dict[str, Any]:
    """Execute end-to-end functional benchmarks across all biomedical modalities & safety gates."""
    t_start = time.perf_counter()
    suites: list[dict[str, Any]] = []

    def _bench(name: str, category: str, fn) -> None:
        t0 = time.perf_counter()
        metrics, passed = fn()
        ms = round((time.perf_counter() - t0) * 1000, 2)
        suites.append(
            {
                "suite": name,
                "category": category,
                "passed": bool(passed),
                "latency_ms": ms,
                "metrics": metrics,
            }
        )

    # 1. Open-Weight Registry Coverage
    def _eval_registry() -> tuple[dict[str, Any], bool]:
        diff = len(list_models(family="diffusion"))
        gan = len(list_models(family="gan"))
        vae = len(list_models(family="vae"))
        llm = len(list_models(family="llm_transformer"))
        scarce = len(list_models(scarce_only=True))
        ssl = len(list_models(annotation_free_only=True))
        ok = len(OPEN_WEIGHT_MODELS) >= 30 and diff > 0 and gan > 0 and vae > 0 and llm > 0
        return (
            {
                "total_models": len(OPEN_WEIGHT_MODELS),
                "diffusion_flow": diff,
                "gans": gan,
                "vaes": vae,
                "transformers_llms": llm,
                "scarce_ready": scarce,
                "annotation_free_ssl": ssl,
            },
            ok,
        )

    # 2. Small-Molecule 2D/3D Synthesis (TxGemma)
    def _eval_molecules() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("txgemma-9b-chat")
        assert m is not None
        out = generate_molecular_cohort(m, {"count": 8, "target_family": "KRAS-G12C"})
        audit = run_privacy_and_utility_audit(m, {"count": 8})
        ok = out["summary"]["validity_pct"] == 100.0 and "V2000" in out["sdf_export"] and audit["gate_passed"]
        return (
            {
                "validity_pct": out["summary"]["validity_pct"],
                "mean_qed": out["summary"]["mean_qed"],
                "lipinski_pass_pct": out["summary"]["lipinski_pass_pct"],
                "nndr": audit["mean_nndr"],
                "tstr_gain": audit["tstr_benchmark"]["absolute_gain"],
            },
            ok,
        )

    # 3. Genomic / Protein Sequence Synthesis (Evo 2)
    def _eval_genomics() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("evo-2-7b")
        assert m is not None
        out = generate_molecular_cohort(m, {"count": 6, "motif": "TATAAA", "seq_length": 120})
        ok = all("TATAAA" in r["sequence"] for r in out["records"])
        return (
            {
                "sequences": out["summary"]["generated_count"],
                "motif_conservation": "100%",
                "mean_confidence": out["summary"]["mean_confidence"],
            },
            ok,
        )

    # 4. Single-Cell Gene Expression (scDiffusion)
    def _eval_omics() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("scdiffusion")
        assert m is not None
        out = generate_omics_cohort(m, {"tissue": "Tumor Microenvironment", "n_cells": 80})
        audit = run_privacy_and_utility_audit(m, {"n_cells": 80})
        ok = out["summary"]["generated_cells"] == 80 and out["summary"]["marker_pearson_r"] >= 0.90
        return (
            {
                "cells": out["summary"]["generated_cells"],
                "marker_pearson_r": out["summary"]["marker_pearson_r"],
                "lisi_batch_score": out["summary"]["lisi_batch_mixing"],
                "tstr_gain": audit["tstr_benchmark"]["absolute_gain"],
            },
            ok,
        )

    # 5. Clinical Trial Protocol + HL7 FHIR R4 (Panacea-7B)
    def _eval_clinical() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("panacea-7b-trial")
        assert m is not None
        out = generate_clinical_cohort(m, {"n_patients": 30})
        ok = len(out["patients"]) == 30 and out["fhir_bundles"][0]["resourceType"] == "Bundle"
        return (
            {
                "subjects": out["summary"]["generated_subjects"],
                "treatment_orr_pct": out["summary"]["treatment_orr_pct"],
                "fhir_r4_bundles": out["summary"]["fhir_bundles_ready"],
            },
            ok,
        )

    # 6. 3D Volumetric CT + Voxel Masks (NVIDIA MAISI-v2)
    def _eval_3d_ct() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("nvidia-maisi-v2")
        assert m is not None
        out = generate_imaging_cohort(m, {"count": 2, "include_lesion": True})
        audit = run_privacy_and_utility_audit(m, {"count": 8})
        dims = out["volume_data"]["dimensions"]
        ok = out["is_3d"] and dims == [16, 88, 88] and out["samples"][0]["image_png"].startswith("data:image/png;base64,")
        return (
            {
                "volume_dims": f"{dims[0]}x{dims[1]}x{dims[2]}",
                "paired_classes": len(out["volume_data"]["mask_legend"]),
                "cmmd": out["summary"]["biomedclip_cmmd"],
                "tstr_gain": audit["tstr_benchmark"]["absolute_gain"],
            },
            ok,
        )

    # 7. Histopathology SSL Dual Stain H&E + Virtual IHC (PixCell)
    def _eval_pathology() -> tuple[dict[str, Any], bool]:
        m = get_model_by_id("pixcell-pathology")
        assert m is not None
        out = generate_imaging_cohort(m, {"count": 2, "ssl_reference_mode": True})
        s0 = out["samples"][0]
        ok = "paired_he_png" in s0 and "paired_ihc_png" in s0 and s0["ssl_conditioned"]
        return (
            {
                "ssl_uni2h_mode": s0["ssl_conditioned"],
                "virtual_ihc_paired": True,
                "segmented_nuclei": s0["nuclei_count"],
                "cmmd": out["summary"]["biomedclip_cmmd"],
            },
            ok,
        )

    # 8. 3D Multi-Contrast MRI + 2D Chest X-Ray (MONAI Brain-LDM & RoentGen-v2)
    def _eval_mri_and_cxr() -> tuple[dict[str, Any], bool]:
        m_mri = get_model_by_id("monai-brain-ldm")
        m_cxr = get_model_by_id("roentgen-v2-cxr")
        assert m_mri is not None and m_cxr is not None
        out_mri = generate_imaging_cohort(m_mri, {"count": 1, "mri_contrast": "FLAIR"})
        out_cxr = generate_imaging_cohort(m_cxr, {"count": 2, "prompt": "Right lower lobe consolidation"})
        ok = out_mri["is_3d"] and len(out_cxr["samples"]) == 2
        return (
            {
                "mri_3d_flair": out_mri["is_3d"],
                "cxr_lesion_area_pct": out_cxr["samples"][0]["lesion_area_pct"],
                "diversity_ms_ssim": out_cxr["summary"]["ms_ssim_diversity"],
            },
            ok,
        )

    # 9. Scarce-Data Recommender, PHI Scrubber & Fine-Tuning Codegen
    def _eval_scarce_ft_and_phi() -> tuple[dict[str, Any], bool]:
        rec = recommend_pipeline("ct", sample_count=22, has_annotations=False, has_clinical_text=False, vram_gb=24)
        phi = scrub_phi_text("Patient: Sarah Connor | MRN: H882910 | SSN: 444-22-1111 | DOB: 08/14/1984")
        m_ft = get_model_by_id("difftumor-3d")
        assert m_ft is not None
        script = build_training_script(
            m_ft,
            dataset_name="scarce_pancreas",
            recipe="lora_inpaint_3d",
            config={"lora_rank": 8, "learning_rate": 1e-4, "total_steps": 120},
            auto_annotate=True,
            dp_enabled=True,
            dp_epsilon=6.0,
        )
        ok = (
            rec["regime"] == "ultra_scarce"
            and len(rec["auto_annotation_steps"]) >= 2
            and phi["redactions_applied"] >= 4
            and "LoraConfig" in script
        )
        return (
            {
                "detected_regime": rec["regime"],
                "auto_label_tools": len(rec["auto_annotation_steps"]),
                "phi_tokens_redacted": phi["redactions_applied"],
                "ft_script_generated": True,
            },
            ok,
        )

    _bench("Open-Weight Model Registry (Diffusion, GAN, VAE, LLM)", "Catalog", _eval_registry)
    _bench("Small-Molecule 2D/3D & ADMET Synthesis (TxGemma)", "Text / Bio", _eval_molecules)
    _bench("Genomic Regulatory Motif Synthesis (Evo 2)", "Text / Bio", _eval_genomics)
    _bench("Single-Cell scRNA-seq + Perturbation UMAP (scDiffusion)", "Omics", _eval_omics)
    _bench("Clinical Trial Protocol + HL7 FHIR R4 Cohort (Panacea-7B)", "Clinical", _eval_clinical)
    _bench("3D Volumetric CT + Multi-Organ/Tumor Mask (MAISI-v2)", "3D Imaging", _eval_3d_ct)
    _bench("Annotation-Free SSL Pathology + Virtual IHC (PixCell)", "2D Imaging", _eval_pathology)
    _bench("3D Brain FLAIR MRI + Chest Radiograph Synthesis", "2D/3D Imaging", _eval_mri_and_cxr)
    _bench("Scarce-Data Advisor, Stage-0 Auto-Label, PHI & LoRA Codegen", "Adaptation & Privacy", _eval_scarce_ft_and_phi)

    passed_count = sum(1 for s in suites if s["passed"])
    total_ms = round((time.perf_counter() - t_start) * 1000, 2)
    return {
        "overall_status": "ALL_PASSED" if passed_count == len(suites) else "PARTIAL_FAILURE",
        "passed_suites": passed_count,
        "total_suites": len(suites),
        "pass_rate_pct": round(passed_count / len(suites) * 100, 1),
        "total_latency_ms": total_ms,
        "suites": suites,
    }
