export const OPEN_WEIGHT_MODELS = [
  {
    "id": "txgemma-9b-chat",
    "name": "TxGemma (2B / 9B / 27B)",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "Decoder LLM (Gemma Therapeutic Tuning)",
    "repo_id": "google/txgemma-9b-chat",
    "source": "Hugging Face",
    "license": "Gemma Terms",
    "commercial_ok": true,
    "vram_gb": 16,
    "vram_ft_gb": 24,
    "output_formats": [
      "SMILES",
      "SELFIES",
      "Property JSON",
      "SDF"
    ],
    "conditioning": [
      "property_targets",
      "scaffold_smarts",
      "target_protein_prompt"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16",
      "dpo_validity"
    ],
    "summary": "Therapeutic discovery foundation model for ADMET-constrained small-molecule design, biologics, and reaction reasoning."
  },
  {
    "id": "llasmol-mistral-7b",
    "name": "LlaSMol-Mistral-7B",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "Mistral-7B SFT on SMolInstruct",
    "repo_id": "osunlp/LlaSMol-Mistral-7B",
    "source": "Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 14,
    "vram_ft_gb": 18,
    "output_formats": [
      "SMILES",
      "IUPAC",
      "Reaction SMARTS",
      "SDF"
    ],
    "conditioning": [
      "text_description",
      "property_targets",
      "retrosynthesis"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16",
      "dpo_validity"
    ],
    "summary": "Open-weight chemistry LLM instruction-tuned on SMolInstruct for accurate text-to-SMILES generation and forward/retrosynthesis."
  },
  {
    "id": "chemllm-7b-chat",
    "name": "ChemLLM (7B / 20B)",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "InternLM2 Chemical Instruction LLM",
    "repo_id": "AI4Chem/ChemLLM-7B-Chat",
    "source": "Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 14,
    "vram_ft_gb": 20,
    "output_formats": [
      "SMILES",
      "SELFIES",
      "SDF"
    ],
    "conditioning": [
      "text_description",
      "property_targets",
      "functional_group_edit"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16"
    ],
    "summary": "Chemical dialogue and molecular optimization model supporting functional-group editing and multi-objective ADMET design."
  },
  {
    "id": "safe-gpt",
    "name": "SAFE-GPT / MolGPT",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "Fragment-Based Autoregressive GPT",
    "repo_id": "datamol-io/safe-gpt",
    "source": "Hugging Face / GitHub",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 6,
    "vram_ft_gb": 8,
    "output_formats": [
      "SAFE",
      "SMILES",
      "SDF"
    ],
    "conditioning": [
      "scaffold_smarts",
      "linker_design",
      "property_targets"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_bf16",
      "full_finetune"
    ],
    "summary": "Sequential Attachment-based Fragment Embedding generator ideal for scaffold decoration, PROTAC linkers, and small-N lead series."
  },
  {
    "id": "biot5-plus-base",
    "name": "BioT5+ / MolT5",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "Encoder-Decoder T5 (SELFIES + BioText)",
    "repo_id": "QizhiPei/biot5-plus-base",
    "source": "Hugging Face",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 6,
    "vram_ft_gb": 10,
    "output_formats": [
      "SELFIES",
      "SMILES",
      "SDF"
    ],
    "conditioning": [
      "text_description",
      "protein_sequence"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_bf16",
      "full_finetune"
    ],
    "summary": "Uses robust SELFIES grammar guaranteeing 100% syntactic valence validity for bidirectional molecule-text generation."
  },
  {
    "id": "diffsbdd-3d",
    "name": "DiffSBDD / TargetDiff",
    "category": "text_bio",
    "modality": "molecular",
    "family": "diffusion",
    "architecture": "3D SE(3)-Equivariant Graph Diffusion",
    "repo_id": "arneschneuing/DiffSBDD",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 10,
    "vram_ft_gb": 16,
    "output_formats": [
      "3D SDF",
      "PDB",
      "SMILES"
    ],
    "conditioning": [
      "pocket_pdb",
      "pharmacophore_inpainting"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_egnn",
      "pocket_adapter"
    ],
    "summary": "Generates 3D ligand coordinates directly inside scarce target protein binding pockets without requiring known active ligands."
  },
  {
    "id": "geoldm-3d",
    "name": "GeoLDM (Geometric Latent Diffusion)",
    "category": "text_bio",
    "modality": "molecular",
    "family": "diffusion",
    "architecture": "SE(3)-Equivariant VAE + Latent Diffusion",
    "repo_id": "MinkaiXu/GeoLDM",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "3D SDF",
      "XYZ",
      "SMILES"
    ],
    "conditioning": [
      "polarizability",
      "homo_lumo_gap",
      "unconditional"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "latent_ddpm_ft"
    ],
    "summary": "3D molecular conformer generation in equivariant latent space with smooth interpolation and quantum-property guidance."
  },
  {
    "id": "jt-vae-chem",
    "name": "JT-VAE / HierVAE",
    "category": "text_bio",
    "modality": "molecular",
    "family": "vae",
    "architecture": "Junction-Tree Substructure Graph VAE",
    "repo_id": "wengong-jin/icml18-jtnn",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 4,
    "vram_ft_gb": 6,
    "output_formats": [
      "SMILES",
      "SDF"
    ],
    "conditioning": [
      "latent_interpolation",
      "bayesian_optimization",
      "unconditional"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "vae_kl_annealing"
    ],
    "summary": "Tree-structured chemical motif VAE producing 100% valid molecules on small congeneric chemical series (N < 300) without metadata."
  },
  {
    "id": "esm3-sm-open",
    "name": "ESM3-Open (1.4B) & ProGen2",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "Multimodal Masked Protein Language Model",
    "repo_id": "EvolutionaryScale/esm3-sm-open-v1",
    "source": "Hugging Face",
    "license": "Cambrian Non-Commercial",
    "commercial_ok": false,
    "vram_gb": 12,
    "vram_ft_gb": 20,
    "output_formats": [
      "FASTA",
      "PDB Backbone"
    ],
    "conditioning": [
      "active_site_motif",
      "secondary_structure",
      "function_keywords"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_bf16"
    ],
    "summary": "Jointly reasons over protein sequence, 3D structure, and function tokens to synthesize programmable de novo proteins."
  },
  {
    "id": "evo-2-7b",
    "name": "Evo 2 (7B / 40B Genomic LM)",
    "category": "text_bio",
    "modality": "molecular",
    "family": "llm_transformer",
    "architecture": "StripedHyena2 Single-Nucleotide Genomic Model",
    "repo_id": "arcinstitute/evo2_7b",
    "source": "Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 18,
    "vram_ft_gb": 32,
    "output_formats": [
      "FASTA (DNA/RNA)",
      "GenBank"
    ],
    "conditioning": [
      "promoter_context",
      "species_tag",
      "regulatory_motif"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16"
    ],
    "summary": "1-megabase context DNA/RNA/protein foundation model trained on 9T+ nucleotides for synthetic regulatory element and genome design."
  },
  {
    "id": "scdiffusion",
    "name": "scDiffusion",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "diffusion",
    "architecture": "Transcriptomic Autoencoder + Latent DDPM",
    "repo_id": "EperLuo/scDiffusion",
    "source": "GitHub / Zenodo",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "AnnData (.h5ad)",
      "Count Matrix CSV",
      "UMAP JSON"
    ],
    "conditioning": [
      "cell_type",
      "tissue_organ",
      "disease_state",
      "unconditional"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "classifier_guidance_ft",
      "latent_ddpm_ft"
    ],
    "summary": "Generates realistic high-dimensional scRNA-seq profiles for rare cell subpopulations while preserving gene-gene regulatory correlations."
  },
  {
    "id": "scldm-flow",
    "name": "scLDM (Flow-Matching DiT)",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "diffusion",
    "architecture": "Transformer-VAE + Diffusion Transformer (Flow Matching)",
    "repo_id": "single-cell-ldm/scLDM",
    "source": "GitHub / Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 12,
    "vram_ft_gb": 16,
    "output_formats": [
      "AnnData (.h5ad)",
      "Count Matrix CSV"
    ],
    "conditioning": [
      "multi_attribute_cfg",
      "cell_type",
      "perturbation",
      "donor_batch"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_dit",
      "flow_adapter"
    ],
    "summary": "Permutation-invariant Transformer-VAE + Flow Matching model enabling multi-attribute conditional cell synthesis."
  },
  {
    "id": "squidiff",
    "name": "Squidiff",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "diffusion",
    "architecture": "Conditional Transcriptomic Diffusion",
    "repo_id": "SiyuHe/Squidiff",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "AnnData (.h5ad)",
      "CSV"
    ],
    "conditioning": [
      "drug_perturbation",
      "crispr_knockout",
      "differentiation_time"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "latent_ddpm_ft"
    ],
    "summary": "Simulates continuous developmental trajectories, CRISPR knockouts, and unseen drug perturbation transcriptomes."
  },
  {
    "id": "scgpt-human",
    "name": "scGPT (33M-Cell Foundation)",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "llm_transformer",
    "architecture": "Generative Pretrained Single-Cell Transformer",
    "repo_id": "bowang-lab/scGPT",
    "source": "GitHub / Hugging Face",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 10,
    "vram_ft_gb": 16,
    "output_formats": [
      "AnnData (.h5ad)",
      "Gene Embeddings",
      "CSV"
    ],
    "conditioning": [
      "cell_type_prompt",
      "genetic_perturbation",
      "multi_omic_atac"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_bf16",
      "prompt_tuning"
    ],
    "summary": "Treats genes as tokens across 33M+ human cells for contextual expression generation and in-silico perturbation forecasting."
  },
  {
    "id": "geneformer-v2",
    "name": "Geneformer V2 (95M Cells)",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "llm_transformer",
    "architecture": "Rank-Value Transcriptome Transformer",
    "repo_id": "ctheodoris/Geneformer",
    "source": "Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 14,
    "output_formats": [
      "Ranked Expression JSON",
      "Perturbed State Embeddings"
    ],
    "conditioning": [
      "in_silico_knockout",
      "overexpression",
      "disease_shift"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_bf16",
      "head_tuning"
    ],
    "summary": "Rank-based single-cell foundation model resilient to technical batch dropout; models network shifts in scarce patient biopsies."
  },
  {
    "id": "scvi-zinb-vae",
    "name": "scVI / totalVI / CPA (scvi-tools)",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "vae",
    "architecture": "Zero-Inflated Negative Binomial (ZINB) VAE",
    "repo_id": "scverse/scvi-tools",
    "source": "PyPI / scvi-hub",
    "license": "BSD-3-Clause",
    "commercial_ok": true,
    "vram_gb": 4,
    "vram_ft_gb": 6,
    "output_formats": [
      "AnnData (.h5ad)",
      "Posterior Counts CSV"
    ],
    "conditioning": [
      "batch_covariate",
      "unconditional_leiden",
      "drug_dosage_cpa"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "scarches_surgery",
      "vae_posterior_ft"
    ],
    "summary": "Gold-standard probabilistic VAE for unannotated small cohorts; scArches surgery maps scarce samples onto reference atlases without retraining."
  },
  {
    "id": "cscgan-scrna",
    "name": "cscGAN / scGAN",
    "category": "text_bio",
    "modality": "gene_expression",
    "family": "gan",
    "architecture": "Conditional Wasserstein GAN-GP",
    "repo_id": "imsb-uke/scGAN",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 4,
    "vram_ft_gb": 8,
    "output_formats": [
      "Count Matrix CSV",
      "AnnData (.h5ad)"
    ],
    "conditioning": [
      "cluster_id",
      "unconditional"
    ],
    "scarce_data_ready": false,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "wgan_gp_ft"
    ],
    "summary": "Fast projection-conditional Wasserstein GAN baseline for rapid oversampling of minority transcriptomic clusters."
  },
  {
    "id": "medgemma-4b-it",
    "name": "MedGemma (4B Multimodal / 27B Text)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "llm_transformer",
    "architecture": "Gemma 3 + MedSigLIP Multimodal Clinical Model",
    "repo_id": "google/medgemma-4b-it",
    "source": "Hugging Face",
    "license": "Health AI Developer Foundations",
    "commercial_ok": true,
    "vram_gb": 10,
    "vram_ft_gb": 16,
    "output_formats": [
      "Clinical Notes",
      "Radiology Reports",
      "FHIR R4 JSON",
      "Image Auto-Captions"
    ],
    "conditioning": [
      "icd10_codes",
      "demographics",
      "raw_medical_image_captioning"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16",
      "dp_lora"
    ],
    "summary": "Dual-purpose clinical workhorse: generates realistic EHR notes/reports AND auto-captions unannotated X-ray/CT/pathology folders."
  },
  {
    "id": "panacea-7b-trial",
    "name": "Panacea-7B (Clinical Trial Foundation)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "llm_transformer",
    "architecture": "Clinical Trial Instruction-Tuned LLM",
    "repo_id": "linjc16/Panacea-7B",
    "source": "Hugging Face / GitHub",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 14,
    "vram_ft_gb": 20,
    "output_formats": [
      "Protocol Markdown",
      "Eligibility Criteria",
      "Synthetic Patient Vignettes"
    ],
    "conditioning": [
      "indication",
      "trial_phase",
      "endpoint_design",
      "biomarker_strata"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16"
    ],
    "summary": "Purpose-built for clinical trial protocol drafting, inclusion/exclusion criteria synthesis, arm design, and synthetic patient cohorts."
  },
  {
    "id": "openbiollm-8b",
    "name": "OpenBioLLM (8B / 70B)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "llm_transformer",
    "architecture": "Llama-3 Biomedical SFT + DPO",
    "repo_id": "aaditya/Llama3-OpenBioLLM-8B",
    "source": "Hugging Face",
    "license": "Llama 3 Community",
    "commercial_ok": true,
    "vram_gb": 16,
    "vram_ft_gb": 22,
    "output_formats": [
      "Discharge Summaries",
      "Case Vignettes",
      "FHIR Narrative"
    ],
    "conditioning": [
      "ontology_graph",
      "icd10_codes",
      "specialty_persona"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16",
      "dp_lora"
    ],
    "summary": "High-accuracy clinical reasoning LLM for knowledge-grounded longitudinal patient record synthesis without training on local PHI."
  },
  {
    "id": "biomistral-7b",
    "name": "BioMistral-7B (Multilingual)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "llm_transformer",
    "architecture": "Mistral-7B Continually Pretrained on PMC",
    "repo_id": "BioMistral/BioMistral-7B",
    "source": "Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 14,
    "vram_ft_gb": 18,
    "output_formats": [
      "Multilingual Clinical Notes",
      "Trial Summaries",
      "JSONL"
    ],
    "conditioning": [
      "language_code",
      "clinical_specialty",
      "few_shot_examples"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "qlora_4bit",
      "lora_bf16",
      "dp_lora"
    ],
    "summary": "Apache-2.0 multilingual biomedical LLM capable of synthesizing clinical narratives across 7+ languages on single 16 GB GPUs."
  },
  {
    "id": "halo-ehr-gpt",
    "name": "HALO / CEHR-GPT",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "llm_transformer",
    "architecture": "Hierarchical Autoregressive Longitudinal EHR Model",
    "repo_id": "btheodorou/HALO_Inpatient",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 6,
    "vram_ft_gb": 10,
    "output_formats": [
      "Longitudinal ICD/CPT/Rx JSON",
      "OMOP CDM Tables"
    ],
    "conditioning": [
      "baseline_comorbidities",
      "index_diagnosis",
      "age_sex"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_bf16",
      "dp_sgd"
    ],
    "summary": "Models multi-visit patient timelines with realistic inter-visit intervals, lab trajectories, and medication co-prescriptions."
  },
  {
    "id": "tabddpm-clinical",
    "name": "TabDDPM (Clinical Trial Tabular Diffusion)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "diffusion",
    "architecture": "Gaussian + Multinomial Tabular Diffusion",
    "repo_id": "vanderschaarlab/synthcity",
    "source": "GitHub / PyPI",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 4,
    "vram_ft_gb": 6,
    "output_formats": [
      "CDISC CSV",
      "Parquet",
      "Survival Arm Table"
    ],
    "conditioning": [
      "treatment_arm",
      "survival_status",
      "biomarker_cutoffs"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "tabddpm_ft",
      "dp_tabddpm"
    ],
    "summary": "Outperforms tabular GANs on mixed continuous lab values and categorical clinical trial endpoints, including external control arm augmentation."
  },
  {
    "id": "ctgan-tvae-sdv",
    "name": "CTGAN & TVAE (SDV / Synthcity)",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "gan",
    "architecture": "Conditional Tabular GAN & Tabular VAE",
    "repo_id": "sdv-dev/CTGAN",
    "source": "GitHub / PyPI",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 2,
    "vram_ft_gb": 4,
    "output_formats": [
      "CDISC CSV",
      "Parquet"
    ],
    "conditioning": [
      "minority_category_oversampling",
      "schema_constraints"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "ctgan_pac_ft",
      "tvae_ft"
    ],
    "summary": "Lightweight CPU/GPU conditional GAN and VAE tailored for small Phase I/II trial tables (N < 500) with severe adverse-event class imbalance."
  },
  {
    "id": "synthea-llm-bridge",
    "name": "Synthea + Open-LLM Clinical Bridge",
    "category": "text_bio",
    "modality": "clinical_trial",
    "family": "hybrid",
    "architecture": "Disease State-Machine Simulator + Local LLM Narrator",
    "repo_id": "synthetichealth/synthea",
    "source": "GitHub",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "HL7 FHIR R4 Bundle",
      "CCDA",
      "Paired Clinical Notes"
    ],
    "conditioning": [
      "disease_module",
      "us_census_demographics",
      "cohort_size"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "module_json_calibration",
      "qlora_4bit"
    ],
    "summary": "Zero-PHI synthetic population engine: Synthea enforces valid clinical timelines/labs while an open LLM renders matching unstructured notes."
  },
  {
    "id": "nvidia-maisi-v2",
    "name": "NVIDIA MAISI-v2 (MONAI 3D Rectified Flow)",
    "category": "medical_imaging",
    "modality": "ct",
    "family": "diffusion",
    "architecture": "3DKL-VAE + Latent Rectified Flow + ControlNet",
    "repo_id": "monai/maisi_ct_generative",
    "source": "MONAI Model Zoo / Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 24,
    "vram_ft_gb": 48,
    "output_formats": [
      "3D NIfTI (.nii.gz)",
      "127-Class Mask NIfTI",
      "DICOM Series"
    ],
    "conditioning": [
      "body_region",
      "voxel_spacing",
      "organ_size_sliders",
      "mask_controlnet"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "controlnet_3d",
      "lora_3d_unet"
    ],
    "summary": "Synthesizes high-res 3D CT up to 512x512x768 paired with 127-class organ/tumor masks (33x faster flow sampling; solves missing annotations)."
  },
  {
    "id": "difftumor-3d",
    "name": "DiffTumor (3D Lesion Inpainting Diffusion)",
    "category": "medical_imaging",
    "modality": "ct",
    "family": "diffusion",
    "architecture": "3D VQ-GAN/Autoencoder + Latent Diffusion Inpainting",
    "repo_id": "MrGiovanni/DiffTumor",
    "source": "GitHub / Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 16,
    "vram_ft_gb": 24,
    "output_formats": [
      "3D CT ROI NIfTI",
      "Exact Tumor Mask NIfTI"
    ],
    "conditioning": [
      "healthy_organ_ct",
      "tumor_shape_mask",
      "stage_size"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_inpaint_3d",
      "autoencoder_organ_ft"
    ],
    "summary": "Purpose-built for scarce tumor cohorts: inpaints realistic liver, pancreas, and kidney tumors onto abundant healthy CT scans with exact masks."
  },
  {
    "id": "generatect-3d",
    "name": "GenerateCT / MedSyn (Text-to-3D Chest CT)",
    "category": "medical_imaging",
    "modality": "ct",
    "family": "diffusion",
    "architecture": "3D CT-ViT + Cascaded Volumetric Diffusion",
    "repo_id": "ibrahimethemhamamci/GenerateCT",
    "source": "Hugging Face / GitHub",
    "license": "CC-BY-NC-4.0 (MedSyn: MIT)",
    "commercial_ok": false,
    "vram_gb": 24,
    "vram_ft_gb": 40,
    "output_formats": [
      "3D Chest CT NIfTI",
      "Airway/Vessel Mask"
    ],
    "conditioning": [
      "radiology_report_prompt",
      "anatomical_vessel_prior"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_3d_unet"
    ],
    "summary": "Generates spatially consistent 3D chest CT volumes directly from free-text radiology findings and lobular/vascular priors."
  },
  {
    "id": "ha-gan-3d-ct",
    "name": "HA-GAN (3D Hierarchical Amortized GAN)",
    "category": "medical_imaging",
    "modality": "ct",
    "family": "gan",
    "architecture": "Memory-Amortized Sub-Volume 3D GAN",
    "repo_id": "batmanlab/HA-GAN",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 12,
    "vram_ft_gb": 16,
    "output_formats": [
      "3D CT Volume (256^3)",
      "PNG Slices"
    ],
    "conditioning": [
      "class_label",
      "unconditional"
    ],
    "scarce_data_ready": false,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "gan_ada_3d"
    ],
    "summary": "Trains directly on unannotated 3D thorax/brain volumes at 256^3 within a single 16 GB GPU without requiring paired text or dense masks."
  },
  {
    "id": "cyclegan-reggan-ct",
    "name": "3D CycleGAN / RegGAN (Unpaired CT <-> MRI)",
    "category": "medical_imaging",
    "modality": "ct",
    "family": "gan",
    "architecture": "Cycle-Consistent + Registration-Guided Adversarial Net",
    "repo_id": "Project-MONAI/GenerativeModels",
    "source": "GitHub / MONAI",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 10,
    "vram_ft_gb": 16,
    "output_formats": [
      "Synthetic CT NIfTI",
      "Contrast CT"
    ],
    "conditioning": [
      "source_mri_or_ldct"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "unpaired_cycle_ft"
    ],
    "summary": "Zero paired metadata required: translates existing unannotated MRI scans into pseudo-CT or non-contrast CT into virtual contrast CT."
  },
  {
    "id": "roentgen-v2-cxr",
    "name": "RoentGen-v2 / Cheff (Chest X-Ray LDM)",
    "category": "medical_imaging",
    "modality": "xray",
    "family": "diffusion",
    "architecture": "Latent Diffusion (MIMIC-CXR + Demographic Conditioning)",
    "repo_id": "stanfordmimi/RoentGen-v2",
    "source": "Hugging Face / GitHub",
    "license": "Research Open Weights (Cheff: MIT)",
    "commercial_ok": false,
    "vram_gb": 8,
    "vram_ft_gb": 14,
    "output_formats": [
      "DICOM",
      "16-bit PNG (512x512 - 1024x1024)"
    ],
    "conditioning": [
      "radiology_impression",
      "pathology_tags",
      "age_sex_race_fairness"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_sd",
      "dreambooth_prior_pres",
      "dp_lora"
    ],
    "summary": "Synthesizes high-fidelity chest X-rays from clinical prompts + explicit demographic controls to eliminate subgroup underrepresentation."
  },
  {
    "id": "radedit-biomedclip",
    "name": "RadEdit (Microsoft Counterfactual CXR Editor)",
    "category": "medical_imaging",
    "modality": "xray",
    "family": "diffusion",
    "architecture": "SDXL U-Net + BiomedCLIP + Mask Control",
    "repo_id": "microsoft/radedit",
    "source": "Hugging Face",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 12,
    "vram_ft_gb": 18,
    "output_formats": [
      "Edited PNG",
      "Edit Mask PNG",
      "DICOM"
    ],
    "conditioning": [
      "source_xray",
      "inpaint_bounding_box",
      "finding_prompt"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_sd",
      "controlnet_2d"
    ],
    "summary": "Inserts or removes rare pathologies, support devices, or artifacts inside user-drawn masks on scarce radiographs with MIT weights."
  },
  {
    "id": "medfusion-2d",
    "name": "Medfusion (CXR / Pathology / Eye / Skin)",
    "category": "medical_imaging",
    "modality": "xray",
    "family": "diffusion",
    "architecture": "Medical Autoencoder + Class/Latent DDPM",
    "repo_id": "mueller-franzes/medfusion",
    "source": "GitHub / Hugging Face",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "PNG (256x256 - 512x512)",
      "DICOM"
    ],
    "conditioning": [
      "pathology_class",
      "unconditional"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_unet",
      "dreambooth_prior_pres"
    ],
    "summary": "Permissive MIT-licensed 2D latent diffusion backbone outperforming StyleGAN2 in pathology diversity across CheXpert, CRC, and AIROGS."
  },
  {
    "id": "stylegan2-ada-med",
    "name": "StyleGAN2-ADA (Ultra-Low-Sample Medical GAN)",
    "category": "medical_imaging",
    "modality": "xray",
    "family": "gan",
    "architecture": "Style-Based GAN with Adaptive Discriminator Augmentation",
    "repo_id": "NVlabs/stylegan2-ada-pytorch",
    "source": "GitHub",
    "license": "NVIDIA Source Code License",
    "commercial_ok": false,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "PNG (256x256 - 1024x1024)",
      "Style-Space Latents"
    ],
    "conditioning": [
      "unconditional",
      "class_label",
      "style_mixing"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "ada_few_shot_gan",
      "freeze_d_transfer"
    ],
    "summary": "Essential weapon for tiny unlabeled cohorts (N = 100 to 500 images) where standard diffusion fine-tuning collapses or memorizes."
  },
  {
    "id": "monai-2d-vqvae",
    "name": "MONAI 2D AutoencoderKL & VQ-VAE",
    "category": "medical_imaging",
    "modality": "xray",
    "family": "vae",
    "architecture": "2D Perceptual KL-VAE / Vector-Quantized VAE",
    "repo_id": "Project-MONAI/GenerativeModels",
    "source": "GitHub / MONAI",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 6,
    "vram_ft_gb": 8,
    "output_formats": [
      "PNG",
      "Latent Codebook Tensor"
    ],
    "conditioning": [
      "unconditional_latent_walk",
      "ssl_cluster_centroid"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "vae_perceptual_ft"
    ],
    "summary": "Smooth, fully permissive variational autoencoder for unsupervised anomaly detection and latent interpolation when labels are absent."
  },
  {
    "id": "pixcell-pathology",
    "name": "PixCell (Pan-Cancer UNI2-h SSL Diffusion)",
    "category": "medical_imaging",
    "modality": "histopathology",
    "family": "diffusion",
    "architecture": "Progressive Diffusion Transformer + UNI2-h SSL Conditioning",
    "repo_id": "StonyBrook-CVLab/PixCell",
    "source": "Hugging Face / GitHub",
    "license": "CC-BY-NC-ND-4.0",
    "commercial_ok": false,
    "vram_gb": 16,
    "vram_ft_gb": 24,
    "output_formats": [
      "TIFF / PNG Tiles (256px - 1024px)",
      "Virtual IHC Tile"
    ],
    "conditioning": [
      "uni2h_ssl_reference_image",
      "he_to_ihc_stain",
      "pan_cancer_morphology"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_dit_pathology",
      "stain_controlnet"
    ],
    "summary": "Solves annotation absence in pathology: feed 1 unlabeled biopsy patch to synthesize morphologically matched cohorts via UNI2-h SSL embeddings."
  },
  {
    "id": "pathldm-plip",
    "name": "PathLDM (PLIP Text-Conditioned Pathology LDM)",
    "category": "medical_imaging",
    "modality": "histopathology",
    "family": "diffusion",
    "architecture": "Latent Diffusion + PLIP Pathology Text Encoder",
    "repo_id": "StonyBrook-CVLab/PathLDM",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 10,
    "vram_ft_gb": 16,
    "output_formats": [
      "PNG Tile (256x256 - 512x512)"
    ],
    "conditioning": [
      "pathology_report_text",
      "til_score_density",
      "tumor_grade"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_sd",
      "dreambooth_prior_pres"
    ],
    "summary": "MIT-licensed pathology diffusion model conditioned on tumor subtype text and Tumor-Infiltrating Lymphocyte (TIL) scores."
  },
  {
    "id": "histaugan-cut-ihc",
    "name": "HistAuGAN & CUT (Stain Augmentation / Virtual IHC GAN)",
    "category": "medical_imaging",
    "modality": "histopathology",
    "family": "gan",
    "architecture": "Multi-Domain Disentangled GAN & Patchwise Contrastive GAN",
    "repo_id": "sophiajw/HistAuGAN",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "Multi-Scanner H&E PNG",
      "Virtual HER2/PD-L1 IHC PNG"
    ],
    "conditioning": [
      "source_he_tile",
      "scanner_stain_domain_index"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "cut_unpaired_stain_ft",
      "histaugan_domain_ft"
    ],
    "summary": "Simulates multi-hospital scanner stain variations on scarce biopsies and performs unpaired H&E-to-IHC virtual restaining without paired slides."
  },
  {
    "id": "monai-brain-ldm",
    "name": "MONAI 3D Brain-LDM (UK Biobank Pretrained)",
    "category": "medical_imaging",
    "modality": "mri",
    "family": "diffusion",
    "architecture": "3D AutoencoderKL + Covariate-Conditioned Latent DDPM",
    "repo_id": "monai/braintumor_mri_generative",
    "source": "MONAI Model Zoo / Hugging Face",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 16,
    "vram_ft_gb": 24,
    "output_formats": [
      "3D Brain T1w/FLAIR NIfTI (160x224x160)"
    ],
    "conditioning": [
      "age_sex",
      "ventricular_volume",
      "brain_parenchyma_volume"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_3d_unet",
      "controlnet_3d"
    ],
    "summary": "Synthesizes 3D brain MRIs conditioned on continuous demographic and morphometric covariates with Apache-2.0 weights."
  },
  {
    "id": "syndiff-resvit-mri",
    "name": "SynDiff & ResViT (Unpaired Multi-Contrast MRI)",
    "category": "medical_imaging",
    "modality": "mri",
    "family": "diffusion",
    "architecture": "Adversarial Diffusion + Residual Vision-Transformer GAN",
    "repo_id": "icon-lab/SynDiff",
    "source": "GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 12,
    "vram_ft_gb": 16,
    "output_formats": [
      "Synthesized T1ce / T2 / FLAIR NIfTI"
    ],
    "conditioning": [
      "available_mri_contrasts"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "unpaired_syndiff_ft"
    ],
    "summary": "Imputes missing MRI sequences (e.g., contrast-free T1 -> synthetic Gadolinium T1ce or FLAIR) without requiring paired training volumes."
  },
  {
    "id": "brainspade-medddpm",
    "name": "Med-DDPM & BrainSPADE (Semantic Mask-to-MRI)",
    "category": "medical_imaging",
    "modality": "mri",
    "family": "gan",
    "architecture": "3D SPADE-VAE-GAN / Semantic 3D DDPM",
    "repo_id": "dcepeda/BrainSPADE3D",
    "source": "GitHub",
    "license": "Apache-2.0",
    "commercial_ok": true,
    "vram_gb": 16,
    "vram_ft_gb": 24,
    "output_formats": [
      "4-Channel BraTS MRI NIfTI",
      "Paired Tumor Mask"
    ],
    "conditioning": [
      "3d_tissue_lesion_mask",
      "style_modality_code"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "spade_decoder_ft"
    ],
    "summary": "Generates 4-contrast brain tumor MRIs (T1, T1ce, T2, FLAIR) from synthetic or deformed anatomical/glioma masks."
  },
  {
    "id": "echodiffusion-us",
    "name": "EchoDiffusion (Cardiac Ultrasound Video/2D LDM)",
    "category": "medical_imaging",
    "modality": "ultrasound_derm_other",
    "family": "diffusion",
    "architecture": "Spatiotemporal Latent Diffusion",
    "repo_id": "hreynaud/EchoDiffusion",
    "source": "GitHub / Hugging Face",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 12,
    "vram_ft_gb": 18,
    "output_formats": [
      "PNG Frame",
      "Cine-Loop JSON/MP4"
    ],
    "conditioning": [
      "lvef_percentage",
      "end_diastolic_mask"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": false,
    "supported_ft_recipes": [
      "lora_spatiotemporal"
    ],
    "summary": "Generates B-mode echocardiography frames and cardiac cycles conditioned on Left Ventricular Ejection Fraction (LVEF)."
  },
  {
    "id": "derm-medfusion-isic",
    "name": "Derm-T2IM & Medfusion-ISIC / AIROGS / IMPA",
    "category": "medical_imaging",
    "modality": "ultrasound_derm_other",
    "family": "diffusion",
    "architecture": "Latent Diffusion + Morphological Perturbation Autoencoder",
    "repo_id": "mueller-franzes/medfusion",
    "source": "Hugging Face / GitHub",
    "license": "MIT",
    "commercial_ok": true,
    "vram_gb": 8,
    "vram_ft_gb": 12,
    "output_formats": [
      "Dermoscopy PNG",
      "Retinal Fundus/OCT PNG",
      "Cell Painting PNG"
    ],
    "conditioning": [
      "fitzpatrick_skin_tone",
      "lesion_diagnosis",
      "glaucoma_cup_disc",
      "compound_perturbation"
    ],
    "scarce_data_ready": true,
    "annotation_free_ready": true,
    "supported_ft_recipes": [
      "lora_sd",
      "dreambooth_prior_pres"
    ],
    "summary": "Covers dermoscopy across underrepresented Fitzpatrick V-VI skin tones, glaucoma fundus/OCT scans, and Cell Painting microscopy."
  }
];
