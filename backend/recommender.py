"""Decision engine for scarce-data (low-N) and annotation-absent biomedical regimes."""

from __future__ import annotations
from typing import Any
from backend.model_registry import list_models


def recommend_pipeline(
    modality: str,
    sample_count: int = 0,
    has_annotations: bool = False,
    has_clinical_text: bool = False,
    vram_gb: int = 24,
    commercial_only: bool = False,
) -> dict[str, Any]:
    """Recommend optimal open-weight models, pre-labeling steps, and adaptation recipes."""
    candidates = list_models(
        modality=modality,
        max_vram_gb=vram_gb,
        commercial_only=commercial_only,
    )
    if not candidates:
        # Relax VRAM constraint if user picked a heavy modality like 3D CT on tiny VRAM
        candidates = list_models(modality=modality, commercial_only=commercial_only)

    has_any_metadata = has_annotations or has_clinical_text
    auto_annotation_steps: list[dict[str, str]] = []
    privacy_warnings: list[str] = []

    if sample_count == 0:
        regime = "zero_shot"
        strategy_title = "Zero-Shot Foundation Conditional Synthesis"
        rationale = (
            "With N = 0 local samples, bypass fine-tuning entirely and sample directly from pretrained "
            "biomedical foundation weights using explicit biological, anatomical, or clinical constraints."
        )
        recommended_recipe = "none_zero_shot"
    elif sample_count <= 25:
        regime = "ultra_scarce"
        if not has_any_metadata:
            strategy_title = "One/Few-Shot Self-Supervised Embedding Conditioning + Lesion Inpainting"
            rationale = (
                f"With only N = {sample_count} unlabeled samples, weight fine-tuning risks severe overfitting "
                "and patient memorization. Extract frozen SSL embeddings (UNI2-h / BiomedCLIP / scVI) as "
                "conditioning anchors or use healthy-organ lesion inpainting (DiffTumor / RadEdit)."
            )
            recommended_recipe = "ssl_embedding_guidance"
        else:
            strategy_title = "DreamBooth / Rank-4 LoRA with Prior Preservation"
            rationale = (
                f"With N = {sample_count} labeled samples, freeze >99.5% of backbone weights and apply "
                "ultra-low-rank LoRA (r=4) with Prior Preservation loss to retain anatomical diversity."
            )
            recommended_recipe = "dreambooth_prior_pres"
        privacy_warnings.append(
            "Mandatory NNDR latent memorization screening enabled (high copy risk when N <= 25)."
        )
    elif sample_count <= 500:
        regime = "image_scarce"
        if not has_any_metadata:
            strategy_title = "Stage-0 Auto-Annotation + Few-Shot LoRA / StyleGAN2-ADA"
            rationale = (
                f"For N = {sample_count} unannotated samples, either run Stage-0 automated pseudo-labeling "
                "(TotalSegmentator / MedSAM-2 + MedGemma-4B) followed by LoRA, or train StyleGAN2-ADA / "
                "unpaired CUT/CycleGAN directly on raw images."
            )
            recommended_recipe = "ada_few_shot_gan" if modality in {"xray", "histopathology", "ultrasound_derm_other"} else "lora_with_pseudo_labels"
        else:
            strategy_title = "Parameter-Efficient Adaptation (LoRA / DoRA / scArches)"
            rationale = (
                f"N = {sample_count} annotated samples is the sweet spot for Rank-8/16 LoRA, ControlNet "
                "spatial adapters, QLoRA (4-bit), or scArches reference surgery."
            )
            recommended_recipe = "lora_rank16"
        privacy_warnings.append(
            "Recommend enabling NNDR memorization gate (tau = 0.82) or DP-LoRA (epsilon <= 8.0) before external export."
        )
    else:
        regime = "moderate_to_large"
        if not has_any_metadata:
            strategy_title = "Automated Pseudo-Label Bootstrapping + Joint Image-Annotation Synthesis"
            rationale = (
                f"You have a strong raw archive (N = {sample_count}) lacking metadata. Bootstrap masks and "
                "clinical captions automatically, then train a joint image+mask ControlNet / LDM."
            )
            recommended_recipe = "controlnet_pseudo_labeled"
        else:
            strategy_title = "Full Domain ControlNet / Multi-Modal Adapter / DPO Tuning"
            rationale = (
                f"With N = {sample_count} annotated records, train dense spatial ControlNets, multi-attribute "
                "flow-matching adapters, or QLoRA + DPO preference alignment."
            )
            recommended_recipe = "controlnet_or_dpo"

    # Populate Stage-0 Auto-Annotation steps when metadata/annotations are missing
    if sample_count > 0 and not has_any_metadata:
        if modality in {"ct", "mri"}:
            auto_annotation_steps.append(
                {
                    "tool": "TotalSegmentator v2 + MONAI VISTA-3D",
                    "purpose": "Automatically extract 117+ 3D anatomical organ/vessel/bone NIfTI masks from raw volumes.",
                }
            )
            auto_annotation_steps.append(
                {
                    "tool": "MedGemma-4B-IT (Local VLM)",
                    "purpose": "Synthesize structured radiology findings and DICOM body-part/contrast tags.",
                }
            )
        elif modality == "xray":
            auto_annotation_steps.append(
                {
                    "tool": "MedSAM-2 + TorchXRayVision",
                    "purpose": "Segment lung fields, cardiac silhouette, and pleural regions automatically.",
                }
            )
            auto_annotation_steps.append(
                {
                    "tool": "MedGemma-4B-IT (Local VLM)",
                    "purpose": "Draft MIMIC-style radiology impressions for conditional LoRA training.",
                }
            )
        elif modality == "histopathology":
            auto_annotation_steps.append(
                {
                    "tool": "UNI2-h / CONCH Self-Supervised Encoder",
                    "purpose": "Extract 1536-d morphology embeddings per WSI tile for zero-label PixCell conditioning.",
                }
            )
        elif modality == "gene_expression":
            auto_annotation_steps.append(
                {
                    "tool": "scVI Latent Leiden + CellTypist",
                    "purpose": "Unsupervised ZINB manifold clustering and automated marker-based cell-type labeling.",
                }
            )
        elif modality == "molecular":
            auto_annotation_steps.append(
                {
                    "tool": "RDKit + Murcko Scaffold Annotator",
                    "purpose": "Compute MW, cLogP, TPSA, QED, SA score, and Bemis-Murcko scaffolds automatically.",
                }
            )
        elif modality == "clinical_trial":
            auto_annotation_steps.append(
                {
                    "tool": "OpenBioLLM / MedGemma Clinical NER",
                    "purpose": "Extract ICD-10, SNOMED-CT, RxNorm, and eligibility entities from raw clinical documents.",
                }
            )

    # Score and rank candidate models for this specific regime
    def _score(model: dict[str, Any]) -> tuple[int, int, int]:
        score = 0
        if sample_count <= 500 and model["scarce_data_ready"]:
            score += 4
        if not has_any_metadata and model["annotation_free_ready"]:
            score += 5
        if sample_count > 0 and not has_any_metadata and model["family"] in {"gan", "vae"}:
            score += 2
        if has_any_metadata and model["family"] in {"diffusion", "llm_transformer"}:
            score += 3
        if model["vram_gb"] <= vram_gb:
            score += 3
        return (score, int(model["commercial_ok"]), -model["vram_gb"])

    ranked = sorted(candidates, key=_score, reverse=True)

    return {
        "modality": modality,
        "sample_count": sample_count,
        "regime": regime,
        "strategy_title": strategy_title,
        "rationale": rationale,
        "recommended_recipe": recommended_recipe,
        "auto_annotation_steps": auto_annotation_steps,
        "privacy_warnings": privacy_warnings,
        "recommended_models": ranked[:5],
    }
