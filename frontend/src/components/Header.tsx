import React from 'react';
import { Sparkles, Database, Sliders, ShieldCheck, CheckCircle2, Cpu } from 'lucide-react';
import { TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  modelCount: number;
  ckptCount: number;
  browserMode: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  modelCount,
  ckptCount,
  browserMode,
}) => {
  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'hub', label: '1. Model Hub & Advisor', icon: <Database className="w-3.5 h-3.5" />, badge: modelCount },
    { id: 'generate', label: '2. Generation Studio', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'finetune', label: '3. Fine-Tune & Auto-Label', icon: <Sliders className="w-3.5 h-3.5" />, badge: ckptCount },
    { id: 'audit', label: '4. Privacy & TSTR Gate', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'benchmark', label: '5. Live Evaluation', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-30 bg-obsidian/90 backdrop-blur-md border-b border-slate-800 px-6 py-3">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 border border-teal-500/40 flex items-center justify-center shadow-lg shadow-teal-500/10">
            <Sparkles className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold tracking-tight text-white">BioSynth Studio</h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-teal-300">
                <Cpu className="w-3 h-3" />
                {browserMode ? 'In-Browser Engine' : 'Python API Connected'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Open-Weight Biomedical Synthetic Data Generation, Stage-0 Auto-Annotation &amp; Fine-Tuning
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap gap-1.5" role="tablist">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                data-tab={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-teal-500 text-slate-950 shadow-sm shadow-teal-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.badge !== undefined ? (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      active ? 'bg-slate-950/25 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
