import React, { useEffect, useState } from 'react';
import { CheckpointRecord, GenerationRun, OpenWeightModel, TabId } from './types';
import { apiGet, isBrowserEngineMode } from './api/client';
import { Header } from './components/Header';
import { ModelHubTab } from './components/ModelHubTab';
import { GenerationTab } from './components/GenerationTab';
import { FineTuneTab } from './components/FineTuneTab';
import { PrivacyAuditTab } from './components/PrivacyAuditTab';
import { BenchmarkTab } from './components/BenchmarkTab';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('hub');
  const [allModels, setAllModels] = useState<OpenWeightModel[]>([]);
  const [checkpoints, setCheckpoints] = useState<CheckpointRecord[]>([]);
  const [genModelId, setGenModelId] = useState<string>('nvidia-maisi-v2');
  const [genCkptId, setGenCkptId] = useState<string>('');
  const [ftModelId, setFtModelId] = useState<string>('difftumor-3d');
  const [latestRun, setLatestRun] = useState<GenerationRun | null>(null);
  const [browserMode, setBrowserMode] = useState<boolean>(false);

  const refreshCheckpoints = async () => {
    const res = await apiGet<{ checkpoints: CheckpointRecord[] }>('/api/checkpoints');
    setCheckpoints(res.checkpoints || []);
  };

  useEffect(() => {
    Promise.all([
      isBrowserEngineMode(),
      apiGet<{ models: OpenWeightModel[] }>('/api/models'),
      apiGet<{ checkpoints: CheckpointRecord[] }>('/api/checkpoints'),
    ]).then(([isBrowser, modelsRes, ckptRes]) => {
      setBrowserMode(isBrowser);
      setAllModels(modelsRes.models || []);
      setCheckpoints(ckptRes.checkpoints || []);
      if (modelsRes.models?.length) {
        const hasMaisi = modelsRes.models.some((m) => m.id === 'nvidia-maisi-v2');
        setGenModelId(hasMaisi ? 'nvidia-maisi-v2' : modelsRes.models[0].id);
      }
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        modelCount={allModels.length}
        ckptCount={checkpoints.length}
        browserMode={browserMode}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-5">
        {activeTab === 'hub' ? (
          <ModelHubTab
            allModels={allModels}
            onPickForGenerate={(id) => {
              setGenModelId(id);
              setGenCkptId('');
              setActiveTab('generate');
            }}
            onPickForFineTune={(id) => {
              setFtModelId(id);
              setActiveTab('finetune');
            }}
          />
        ) : activeTab === 'generate' ? (
          <GenerationTab
            allModels={allModels}
            selectedModelId={genModelId}
            onChangeModel={(id) => {
              setGenModelId(id);
              setGenCkptId('');
            }}
            checkpoints={checkpoints}
            selectedCheckpointId={genCkptId}
            onChangeCheckpoint={setGenCkptId}
            latestRun={latestRun}
            onRunComplete={setLatestRun}
          />
        ) : activeTab === 'finetune' ? (
          <FineTuneTab
            allModels={allModels}
            selectedModelId={ftModelId}
            onChangeModel={setFtModelId}
            onJobsUpdated={refreshCheckpoints}
            onPromoteCheckpoint={async (baseId, ckptId) => {
              await refreshCheckpoints();
              setGenModelId(baseId);
              setGenCkptId(ckptId);
              setActiveTab('generate');
            }}
          />
        ) : activeTab === 'audit' ? (
          <PrivacyAuditTab latestRun={latestRun} />
        ) : (
          <BenchmarkTab />
        )}
      </main>
    </div>
  );
};
