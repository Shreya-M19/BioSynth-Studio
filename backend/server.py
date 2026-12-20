"""BioSynth Studio HTTP API & Static Frontend Server (Local & Vercel Fluid Compute Ready)."""

from __future__ import annotations
import argparse
import json
import mimetypes
import traceback
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from backend.db import BioSynthDB
from backend.engines.clinical import generate_clinical_cohort
from backend.engines.evaluator import run_full_platform_evaluation
from backend.engines.finetune import launch_finetune_job, scrub_phi_text, sync_finetune_job
from backend.engines.imaging import generate_imaging_cohort
from backend.engines.molecular import generate_molecular_cohort
from backend.engines.omics import generate_omics_cohort
from backend.engines.privacy_audit import run_privacy_and_utility_audit
from backend.model_registry import OPEN_WEIGHT_MODELS, get_model_by_id, list_models
from backend.recommender import recommend_pipeline

PUBLIC_DIR = Path(__file__).resolve().parent.parent / "public"


def create_app_handler(db: BioSynthDB) -> type[BaseHTTPRequestHandler]:
    class BioSynthHandler(BaseHTTPRequestHandler):
        server_version = "BioSynthStudio/1.0"

        def log_message(self, fmt: str, *args: Any) -> None:
            return

        def _send_json(self, data: Any, status: int = 200) -> None:
            raw = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()
            self.wfile.write(raw)

        def _read_json(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                return {}
            body = self.rfile.read(length).decode("utf-8")
            return json.loads(body) if body.strip() else {}

        def do_OPTIONS(self) -> None:  # noqa: N802
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            path = parsed.path
            qs = parse_qs(parsed.query)

            try:
                if path == "/api/health":
                    self._send_json(
                        {
                            "status": "ok",
                            "service": "BioSynth Studio",
                            "version": "1.0.0",
                            "total_open_weight_models": len(OPEN_WEIGHT_MODELS),
                            "checkpoints": len(db.list_checkpoints()),
                        }
                    )
                    return

                if path == "/api/models":
                    max_vram_raw = qs.get("max_vram_gb", [None])[0]
                    models = list_models(
                        category=qs.get("category", [None])[0],
                        modality=qs.get("modality", [None])[0],
                        family=qs.get("family", [None])[0],
                        max_vram_gb=int(max_vram_raw) if max_vram_raw else None,
                        commercial_only=qs.get("commercial_only", ["false"])[0].lower() == "true",
                        scarce_only=qs.get("scarce_only", ["false"])[0].lower() == "true",
                        annotation_free_only=qs.get("annotation_free_only", ["false"])[0].lower() == "true",
                        query=qs.get("q", [None])[0],
                    )
                    self._send_json({"count": len(models), "models": models})
                    return

                if path == "/api/evaluate":
                    self._send_json(run_full_platform_evaluation())
                    return

                if path == "/api/runs":
                    self._send_json({"runs": db.list_generation_runs()})
                    return

                if path.startswith("/api/runs/"):
                    run_id = path.split("/api/runs/", 1)[1]
                    run = db.get_generation_run(run_id)
                    if not run:
                        self._send_json({"error": "Generation run not found"}, 404)
                    else:
                        self._send_json(run)
                    return

                if path == "/api/finetune":
                    jobs = db.list_finetune_jobs()
                    synced = [sync_finetune_job(db, j["id"]) or j for j in jobs]
                    self._send_json({"jobs": synced})
                    return

                if path.startswith("/api/finetune/"):
                    job_id = path.split("/api/finetune/", 1)[1]
                    job = sync_finetune_job(db, job_id)
                    if not job:
                        self._send_json({"error": "Fine-tuning job not found"}, 404)
                    else:
                        self._send_json(job)
                    return

                if path == "/api/checkpoints":
                    modality = qs.get("modality", [None])[0]
                    self._send_json({"checkpoints": db.list_checkpoints(modality=modality)})
                    return

                # Serve static frontend from public/
                rel = "index.html" if path in {"/", ""} else path.lstrip("/")
                target = (PUBLIC_DIR / rel).resolve()
                if not str(target).startswith(str(PUBLIC_DIR.resolve())) or not target.is_file():
                    target = PUBLIC_DIR / "index.html"
                if not target.is_file():
                    self._send_json({"error": "Frontend assets not found"}, 404)
                    return

                content = target.read_bytes()
                ctype, _ = mimetypes.guess_type(str(target))
                self.send_response(200)
                self.send_header("Content-Type", ctype or "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(content)))
                self.end_headers()
                self.wfile.write(content)
            except Exception as exc:  # pragma: no cover
                traceback.print_exc()
                self._send_json({"error": str(exc)}, 500)

        def do_POST(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            path = parsed.path

            try:
                body = self._read_json()

                if path == "/api/evaluate":
                    self._send_json(run_full_platform_evaluation())
                    return

                if path == "/api/recommend":
                    rec = recommend_pipeline(
                        modality=str(body.get("modality", "ct")),
                        sample_count=int(body.get("sample_count", 0)),
                        has_annotations=bool(body.get("has_annotations", False)),
                        has_clinical_text=bool(body.get("has_clinical_text", False)),
                        vram_gb=int(body.get("vram_gb", 24)),
                        commercial_only=bool(body.get("commercial_only", False)),
                    )
                    self._send_json(rec)
                    return

                if path == "/api/generate":
                    model_id = str(body.get("model_id", "nvidia-maisi-v2"))
                    model = get_model_by_id(model_id)
                    if not model:
                        self._send_json({"error": f"Unknown model_id: {model_id}"}, 400)
                        return

                    params = body.get("params", {}) or {}
                    checkpoint_id = body.get("checkpoint_id")
                    modality = model["modality"]

                    if modality == "molecular":
                        gen_out = generate_molecular_cohort(model, params)
                    elif modality == "gene_expression":
                        gen_out = generate_omics_cohort(model, params)
                    elif modality == "clinical_trial":
                        gen_out = generate_clinical_cohort(model, params)
                    else:
                        gen_out = generate_imaging_cohort(model, params)

                    audit = run_privacy_and_utility_audit(
                        model=model,
                        params=params,
                        checkpoint_id=checkpoint_id,
                    )

                    saved = db.save_generation_run(
                        model_id=model["id"],
                        model_name=model["name"],
                        modality=modality,
                        params=params,
                        summary=gen_out["summary"],
                        payload=gen_out,
                        audit=audit,
                        checkpoint_id=checkpoint_id,
                    )
                    self._send_json(saved, 201)
                    return

                if path == "/api/finetune":
                    model_id = str(body.get("base_model_id", "nvidia-maisi-v2"))
                    model = get_model_by_id(model_id)
                    if not model:
                        self._send_json({"error": f"Unknown base_model_id: {model_id}"}, 400)
                        return
                    job = launch_finetune_job(db=db, model=model, payload=body)
                    self._send_json(job, 201)
                    return

                if path == "/api/scrub-phi":
                    raw_text = str(body.get("text", ""))
                    self._send_json(scrub_phi_text(raw_text))
                    return

                self._send_json({"error": f"Route not found: {path}"}, 404)
            except Exception as exc:  # pragma: no cover
                traceback.print_exc()
                self._send_json({"error": str(exc)}, 500)

    return BioSynthHandler


def run_server(host: str = "127.0.0.1", port: int = 8765) -> None:
    db = BioSynthDB()
    server = ThreadingHTTPServer((host, port), create_app_handler(db))
    print(f"BioSynth Studio running on http://{host}:{port} ({len(OPEN_WEIGHT_MODELS)} open-weight models loaded)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="BioSynth Studio Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    run_server(host=args.host, port=args.port)
