export type TabId = 'hub' | 'generate' | 'finetune' | 'audit' | 'benchmark';

export interface OpenWeightModel {
  id: string;
  name: string;
  category: string;
  modality: string;
  family: 'diffusion' | 'gan' | 'vae' | 'llm_transformer' | 'hybrid' | string;
  architecture: string;
  repo_id: string;
  source: string;
  license: string;
  commercial_ok: boolean;
  vram_gb: number;
  vram_ft_gb: number;
  output_formats: string[];
  conditioning: string[];
  scarce_data_ready: boolean;
  annotation_free_ready: boolean;
  supported_ft_recipes: string[];
  summary: string;
}

export interface RegimeRecommendation {
  modality: string;
  sample_count: number;
  regime: string;
  strategy_title: string;
  rationale: string;
  recommended_recipe: string;
  auto_annotation_steps: Array<{ tool: string; purpose: string }>;
  privacy_warnings: string[];
  recommended_models: OpenWeightModel[];
}

export interface CheckpointRecord {
  id: string;
  name: string;
  base_model_id?: string;
  modality: string;
  recipe?: string;
  metrics: {
    nndr_privacy: number;
    final_loss?: number;
    val_cmmd?: number;
    dp_enabled?: boolean;
  };
}

export interface PrivacyAudit {
  gate_passed: boolean;
  encoder_space: string;
  nndr_threshold: number;
  mean_nndr: number;
  evaluated_samples: number;
  quarantined_samples: number;
  dp_guarantee: string;
  tstr_benchmark: {
    metric: string;
    real_only_score: number;
    real_plus_synthetic_score: number;
    absolute_gain: string;
  };
  sample_checks: Array<{
    sample_index: number;
    d_nearest_real: number;
    d_second_nearest: number;
    nndr: number;
    status: string;
  }>;
}

export interface GenerationRun {
  id: string;
  created_at: number;
  model_id: string;
  model_name: string;
  modality: string;
  checkpoint_id: string | null;
  params: Record<string, any>;
  summary: Record<string, any>;
  payload: Record<string, any>;
  audit: PrivacyAudit;
}

export interface FineTuneJob {
  id: string;
  created_at: number;
  dataset_name: string;
  modality: string;
  sample_count: number;
  has_annotations: boolean;
  auto_annotate: boolean;
  dp_enabled: boolean;
  dp_epsilon: number | null;
  base_model_id: string;
  base_model_name: string;
  recipe: string;
  total_steps: number;
  current_step: number;
  status: 'running' | 'completed' | string;
  telemetry: {
    stage: string;
    history: Array<{
      step: number;
      loss: number;
      val_cmmd: number;
      nndr_privacy: number;
      lr?: number;
    }>;
    pseudo_labels_created: number;
    peak_vram_gb?: number;
  };
  script_code: string;
  checkpoint_id: string | null;
}

export interface BenchmarkReport {
  overall_status: string;
  passed_suites: number;
  total_suites: number;
  pass_rate_pct: number;
  total_latency_ms: number;
  suites: Array<{
    suite: string;
    category: string;
    passed: boolean;
    latency_ms: number;
    metrics: Record<string, any>;
  }>;
}
