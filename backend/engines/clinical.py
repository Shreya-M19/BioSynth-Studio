"""Clinical Trial Protocol, CDISC Tabular Arm, and HL7 FHIR R4 + Clinical Narrative synthesis engine."""

from __future__ import annotations
import json
import random
import uuid
from typing import Any

INDICATION_PROFILES: dict[str, dict[str, Any]] = {
    "Non-Small Cell Lung Cancer (NSCLC)": {
        "icd10": "C34.90",
        "snomed": "254637007",
        "biomarker_name": "PD-L1 TPS (%)",
        "biomarker_range": (1.0, 95.0),
        "investigational_drug": "BS-4092 (EGFR/MET Bispecific)",
        "comparator": "Platinum Doublet + Pembrolizumab",
        "primary_endpoint": "Progression-Free Survival (PFS) per RECIST v1.1 at 12 Months",
        "inclusion": [
            "Histologically confirmed Stage IIIB/IV NSCLC not amenable to curative surgery or radiation.",
            "Measurable disease per RECIST v1.1 (>= 10 mm longest diameter on spiral CT).",
            "ECOG Performance Status 0 or 1 and adequate hematologic/hepatic organ function.",
        ],
        "exclusion": [
            "Symptomatic untreated CNS metastases requiring corticosteroids > 10 mg/day prednisone equivalent.",
            "History of Grade >= 2 interstitial lung disease (ILD) or active radiation pneumonitis.",
            "Uncontrolled intercurrent cardiac arrhythmia or QTcF > 470 ms.",
        ],
    },
    "Type 2 Diabetes & MASH Fibrosis": {
        "icd10": "E11.9 / K75.81",
        "snomed": "44054006",
        "biomarker_name": "HbA1c (%) / Liver Fat MRI-PDFF",
        "biomarker_range": (7.1, 10.6),
        "investigational_drug": "BS-881 (Oral GLP-1/FGF21 Dual Agonist)",
        "comparator": "Placebo + Standard-of-Care Lifestyle Counseling",
        "primary_endpoint": ">= 1-Stage Liver Fibrosis Improvement Without Worsening of MASH at Week 48",
        "inclusion": [
            "Adults aged 18-75 years with T2DM (HbA1c 7.0% to 10.5%) and biopsy/MRE-confirmed F2-F3 fibrosis.",
            "MRI-PDFF hepatic steatosis >= 8% at baseline screening.",
            "Stable background metformin or SGLT2i therapy for >= 90 days.",
        ],
        "exclusion": [
            "Decompensated cirrhosis (Child-Pugh B/C), variceal hemorrhage, or hepatic encephalopathy.",
            "Personal or family history of medullary thyroid carcinoma or MEN2.",
            "eGFR < 30 mL/min/1.73m^2.",
        ],
    },
    "Relapsing-Remitting Multiple Sclerosis": {
        "icd10": "G35",
        "snomed": "24700007",
        "biomarker_name": "Serum Neurofilament Light (pg/mL)",
        "biomarker_range": (8.5, 48.0),
        "investigational_drug": "BS-219 (CNS-Penetrant BTK Inhibitor)",
        "comparator": "Teriflunomide 14 mg QD",
        "primary_endpoint": "Annualized Relapse Rate (ARR) and Gd-Enhancing T1 MRI Lesions over 96 Weeks",
        "inclusion": [
            "Diagnosis of RRMS per 2017 Revised McDonald Criteria.",
            "EDSS score between 0.0 and 5.5 at screening.",
            "At least 1 documented relapse within the prior 12 months or >= 1 Gd+ T1 brain MRI lesion.",
        ],
        "exclusion": [
            "Primary progressive MS or non-relapsing secondary progressive MS.",
            "Active hepatitis B/C infection or clinically significant bleeding disorder.",
        ],
    },
}


def generate_clinical_cohort(model: dict[str, Any], params: dict[str, Any]) -> dict[str, Any]:
    """Generate clinical trial protocol, CDISC patient-level survival/biomarker table, and HL7 FHIR R4 EHR bundles."""
    indication = str(params.get("indication", "Non-Small Cell Lung Cancer (NSCLC)"))
    if indication not in INDICATION_PROFILES:
        indication = "Non-Small Cell Lung Cancer (NSCLC)"
    phase = str(params.get("trial_phase", "Phase IIb"))
    n_patients = max(10, min(int(params.get("n_patients", 40)), 400))
    seed = int(params.get("seed", 42))
    rng = random.Random(seed)
    prof = INDICATION_PROFILES[indication]

    protocol_id = f"SYNTH-{prof['icd10'].split()[0].replace('.', '')}-{seed % 1000:03d}"
    protocol_doc = {
        "protocol_id": protocol_id,
        "title": f"A Randomized, Double-Blind, Controlled {phase} Synthetic Study of {prof['investigational_drug']} vs. {prof['comparator']} in {indication}",
        "indication": indication,
        "icd10": prof["icd10"],
        "phase": phase,
        "primary_endpoint": prof["primary_endpoint"],
        "inclusion_criteria": prof["inclusion"],
        "exclusion_criteria": prof["exclusion"],
    }

    patients: list[dict[str, Any]] = []
    fhir_bundles: list[dict[str, Any]] = []

    sexes = ["Female", "Male"]
    ethnicities = ["Asian", "Black or African American", "Hispanic/Latino", "White", "Multiracial"]
    ae_grades = ["None", "Grade 1 Fatigue", "Grade 1 Nausea", "Grade 2 Cytopenia", "Grade 2 Rash", "Grade 3 Transaminitis"]

    b_low, b_high = prof["biomarker_range"]

    for i in range(n_patients):
        subj_id = f"SUBJ-{i + 1:04d}"
        arm = "Treatment" if i % 2 == 0 else "Control"
        age = rng.randint(34, 78)
        sex = sexes[i % 2 if rng.random() > 0.25 else rng.randint(0, 1)]
        ethnicity = ethnicities[i % len(ethnicities)]
        biomarker_val = round(rng.uniform(b_low, b_high), 1)

        # Treatment effect simulated realistically
        base_pfs = rng.uniform(5.2, 16.5) if arm == "Treatment" else rng.uniform(3.4, 11.8)
        pfs_months = round(base_pfs, 1)
        event_observed = 0 if (arm == "Treatment" and rng.random() < 0.58) else rng.choice([0, 1])
        response = (
            rng.choices(["CR", "PR", "SD", "PD"], weights=[12, 46, 30, 12])[0]
            if arm == "Treatment"
            else rng.choices(["CR", "PR", "SD", "PD"], weights=[4, 24, 42, 30])[0]
        )
        adverse_event = rng.choices(ae_grades, weights=[38, 22, 18, 10, 8, 4])[0]

        clinical_note = (
            f"SYNTHETIC CLINICAL SUMMARY ({subj_id} | ZERO-PHI): {age}-year-old {sex.lower()} enrolled in "
            f"{protocol_id} ({arm} Arm: {prof['investigational_drug'] if arm == 'Treatment' else prof['comparator']}). "
            f"Baseline {prof['biomarker_name']} = {biomarker_val}. Follow-up at {pfs_months} months demonstrates "
            f"overall response {response} with adverse event profile: {adverse_event}."
        )

        patients.append(
            {
                "usubjid": subj_id,
                "arm": arm,
                "age": age,
                "sex": sex,
                "race_ethnicity": ethnicity,
                "biomarker_name": prof["biomarker_name"],
                "biomarker_value": biomarker_val,
                "pfs_months": pfs_months,
                "progressed_event": event_observed,
                "best_response": response,
                "adverse_event": adverse_event,
                "clinical_note": clinical_note,
            }
        )

        if len(fhir_bundles) < 10:
            pat_uuid = str(uuid.UUID(int=rng.getrandbits(128)))
            fhir_bundles.append(
                {
                    "resourceType": "Bundle",
                    "type": "collection",
                    "id": f"fhir-{subj_id.lower()}",
                    "entry": [
                        {
                            "resource": {
                                "resourceType": "Patient",
                                "id": pat_uuid,
                                "identifier": [{"system": "urn:biosynth:synthetic-subject", "value": subj_id}],
                                "gender": sex.lower(),
                                "birthDate": f"{2026 - age}-06-15",
                                "meta": {"security": [{"code": "SYNTHETIC", "display": "Synthetic Non-PHI Cohort"}]},
                            }
                        },
                        {
                            "resource": {
                                "resourceType": "Condition",
                                "subject": {"reference": f"Patient/{pat_uuid}"},
                                "code": {
                                    "coding": [
                                        {"system": "http://hl7.org/fhir/sid/icd-10", "code": prof["icd10"].split()[0], "display": indication},
                                        {"system": "http://snomed.info/sct", "code": prof["snomed"], "display": indication},
                                    ]
                                },
                            }
                        },
                        {
                            "resource": {
                                "resourceType": "Observation",
                                "status": "final",
                                "subject": {"reference": f"Patient/{pat_uuid}"},
                                "code": {"text": prof["biomarker_name"]},
                                "valueQuantity": {"value": biomarker_val},
                            }
                        },
                        {
                            "resource": {
                                "resourceType": "DocumentReference",
                                "status": "current",
                                "subject": {"reference": f"Patient/{pat_uuid}"},
                                "description": clinical_note,
                            }
                        },
                    ],
                }
            )

    # CDISC CSV
    csv_cols = [
        "usubjid",
        "arm",
        "age",
        "sex",
        "race_ethnicity",
        "biomarker_value",
        "pfs_months",
        "progressed_event",
        "best_response",
        "adverse_event",
    ]
    csv_lines = [",".join(csv_cols)]
    for p in patients:
        csv_lines.append(",".join(str(p[c]).replace(",", ";") for c in csv_cols))

    trt = [p for p in patients if p["arm"] == "Treatment"]
    ctrl = [p for p in patients if p["arm"] == "Control"]
    trt_pfs = round(sum(p["pfs_months"] for p in trt) / max(1, len(trt)), 1)
    ctrl_pfs = round(sum(p["pfs_months"] for p in ctrl) / max(1, len(ctrl)), 1)
    trt_orr = round(sum(1 for p in trt if p["best_response"] in {"CR", "PR"}) / max(1, len(trt)) * 100, 1)
    ctrl_orr = round(sum(1 for p in ctrl if p["best_response"] in {"CR", "PR"}) / max(1, len(ctrl)) * 100, 1)

    return {
        "protocol": protocol_doc,
        "patients": patients,
        "fhir_bundles": fhir_bundles,
        "csv_export": "\n".join(csv_lines),
        "fhir_export": json.dumps(fhir_bundles, indent=2),
        "summary": {
            "generated_subjects": n_patients,
            "treatment_median_pfs_mo": trt_pfs,
            "control_median_pfs_mo": ctrl_pfs,
            "treatment_orr_pct": trt_orr,
            "control_orr_pct": ctrl_orr,
            "fhir_bundles_ready": len(fhir_bundles),
        },
    }
