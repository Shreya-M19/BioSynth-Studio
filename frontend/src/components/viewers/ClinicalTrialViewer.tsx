import React from 'react';
import { Download, FileText } from 'lucide-react';
import { triggerDownload } from '../../api/client';

export const ClinicalTrialViewer: React.FC<{ payload: Record<string, any> }> = ({ payload }) => {
  const p = payload.protocol || {};
  const patients: any[] = payload.patients || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-400" />
            {p.protocol_id}: {p.title}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            <strong>Primary Endpoint:</strong> {p.primary_endpoint} | <strong>ICD-10:</strong> {p.icd10}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => triggerDownload(`${p.protocol_id}_cdisc.csv`, payload.csv_export, 'text/csv')}
            className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs"
          >
            <Download className="w-3.5 h-3.5" /> CDISC Arm (.CSV)
          </button>
          <button
            onClick={() => triggerDownload(`${p.protocol_id}_fhir_r4.json`, payload.fhir_export, 'application/json')}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> HL7 FHIR R4 (.JSON)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="font-semibold text-teal-300 mb-1.5">Inclusion Criteria</div>
          <ul className="list-disc list-inside space-y-1 text-slate-300">
            {(p.inclusion_criteria || []).map((item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="font-semibold text-rose-300 mb-1.5">Exclusion Criteria</div>
          <ul className="list-disc list-inside space-y-1 text-slate-300">
            {(p.exclusion_criteria || []).map((item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-800 rounded-xl">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="p-2.5">USUBJID</th>
              <th className="p-2.5">Arm</th>
              <th className="p-2.5">Age / Sex</th>
              <th className="p-2.5">Demographics</th>
              <th className="p-2.5">Biomarker</th>
              <th className="p-2.5">PFS</th>
              <th className="p-2.5">Response</th>
              <th className="p-2.5">Adverse Event</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {patients.slice(0, 16).map((r) => (
              <tr key={r.usubjid} className="hover:bg-slate-900/40">
                <td className="p-2.5 font-mono text-slate-200">{r.usubjid}</td>
                <td className="p-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      r.arm === 'Treatment' ? 'bg-teal-500/15 text-teal-300' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {r.arm}
                  </span>
                </td>
                <td className="p-2.5">{r.age} / {r.sex[0]}</td>
                <td className="p-2.5">{r.race_ethnicity}</td>
                <td className="p-2.5">{r.biomarker_value}</td>
                <td className="p-2.5">{r.pfs_months} mo</td>
                <td className="p-2.5 font-semibold">{r.best_response}</td>
                <td className="p-2.5 text-slate-400">{r.adverse_event}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-400 mb-1.5">Sample HL7 FHIR R4 Patient + Clinical Narrative Bundle</div>
        <pre className="bg-[#050914] border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-52">
          {JSON.stringify((payload.fhir_bundles || [])[0], null, 2)}
        </pre>
      </div>
    </div>
  );
};
