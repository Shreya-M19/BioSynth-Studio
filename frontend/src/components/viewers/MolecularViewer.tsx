import React from 'react';
import { Download, Atom, Dna } from 'lucide-react';
import { triggerDownload } from '../../api/client';

const ELEM_COLORS: Record<string, string> = {
  C: '#cbd5e1',
  N: '#38bdf8',
  O: '#f87171',
  F: '#34d399',
  Cl: '#4ade80',
  S: '#fbbf24',
};

const MoleculeGraphSvg: React.FC<{ graph: { atoms: any[]; bonds: any[] } }> = ({ graph }) => {
  const atoms = graph?.atoms || [];
  const bonds = graph?.bonds || [];
  if (!atoms.length) return null;

  const xs = atoms.map((a) => a.x);
  const ys = atoms.map((a) => a.y);
  const minX = Math.min(...xs) - 24;
  const maxX = Math.max(...xs) + 24;
  const minY = Math.min(...ys) - 24;
  const maxY = Math.max(...ys) + 24;

  return (
    <svg viewBox={`${minX} ${minY} ${Math.max(180, maxX - minX)} ${Math.max(120, maxY - minY)}`} className="w-full h-32">
      {bonds.map((b, idx) => {
        const a1 = atoms[b.a];
        const a2 = atoms[b.b];
        if (!a1 || !a2) return null;
        return (
          <g key={idx}>
            <line x1={a1.x} y1={a1.y} x2={a2.x} y2={a2.y} stroke="#64748b" strokeWidth={b.order === 2 ? 2.8 : 1.8} />
            {b.order === 2 ? (
              <line x1={a1.x} y1={a1.y - 3.2} x2={a2.x} y2={a2.y - 3.2} stroke="#94a3b8" strokeWidth={1.2} />
            ) : null}
          </g>
        );
      })}
      {atoms.map((a) =>
        a.element !== 'C' ? (
          <g key={a.idx}>
            <circle cx={a.x} cy={a.y} r={8.5} fill="#050914" />
            <text
              x={a.x}
              y={a.y + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill={ELEM_COLORS[a.element] || '#e2e8f0'}
            >
              {a.element}
            </text>
          </g>
        ) : null
      )}
    </svg>
  );
};

export const MolecularViewer: React.FC<{ payload: Record<string, any> }> = ({ payload }) => {
  if (payload.sub_type === 'biological_sequences') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Dna className="w-4 h-4 text-teal-400" />
              Synthesized De Novo Biological Sequences (FASTA)
            </h3>
            <p className="text-xs text-slate-400">Conserved regulatory/functional motif conditioning verified across generated sequences.</p>
          </div>
          <button
            onClick={() => triggerDownload('biosynth_sequences.fasta', payload.fasta_export)}
            className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Download .FASTA
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-900/90 text-slate-400">
              <tr>
                <th className="p-2.5">ID</th>
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Length</th>
                <th className="p-2.5">Motif</th>
                <th className="p-2.5">GC / Hydro %</th>
                <th className="p-2.5">Score</th>
                <th className="p-2.5">Sequence Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {(payload.records || []).map((s: any) => (
                <tr key={s.id} className="hover:bg-slate-900/40">
                  <td className="p-2.5 font-mono text-teal-300">{s.id}</td>
                  <td className="p-2.5">{s.sequence_type}</td>
                  <td className="p-2.5">{s.length}</td>
                  <td className="p-2.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                      {s.conserved_motif}
                    </span>
                  </td>
                  <td className="p-2.5">{s.gc_or_hydrophobic_pct}%</td>
                  <td className="p-2.5 font-semibold">{s.confidence_score}</td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-400">{String(s.sequence).slice(0, 46)}...</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const exportCsv = () => {
    const header = 'id,smiles,scaffold,r_group,mw,clogp,tpsa,qed,sa_score,docking_kcal_mol\n';
    const rows = (payload.records || [])
      .map((m: any) => `${m.id},"${m.smiles}","${m.scaffold}","${m.r_group}",${m.mw},${m.clogp},${m.tpsa},${m.qed},${m.sa_score},${m.docking_kcal_mol}`)
      .join('\n');
    triggerDownload('biosynth_molecules.csv', header + rows, 'text/csv');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Atom className="w-4 h-4 text-teal-400" />
            Synthesized Small-Molecule Library (2D Graph + 3D V2000 Conformer Ready)
          </h3>
          <p className="text-xs text-slate-400">
            Includes SELFIES syntactic validity guarantees, Lipinski Rule-of-5 checks, QED, SA score, and Vina pocket affinity estimates.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => triggerDownload('biosynth_molecules_3d.sdf', payload.sdf_export)}
            className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export 3D .SDF
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Export .CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {(payload.records || []).map((m: any) => (
          <div key={m.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30">
                {m.id}
              </span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                  m.lipinski_pass
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {m.lipinski_pass ? 'Lipinski Pass' : 'MW > 500'}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                QED {m.qed}
              </span>
            </div>

            <div className="bg-[#050914] border border-slate-800/80 rounded-lg p-1">
              <MoleculeGraphSvg graph={m.graph} />
            </div>

            <div className="font-mono text-[11px] text-slate-400 break-all">{m.smiles}</div>
            <div className="text-xs text-slate-300">
              <span className="text-slate-400">Scaffold:</span> {m.scaffold} + {m.r_group}
            </div>
            <div className="text-[11px] text-slate-400">
              MW: {m.mw} | cLogP: {m.clogp} | TPSA: {m.tpsa} | SA: {m.sa_score} | {m.docking_kcal_mol} kcal/mol
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
