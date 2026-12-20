"""End-to-end integration & serverless parity tests for BioSynth Studio."""

from __future__ import annotations
import json
import os
import socket
import tempfile
import threading
import time
import unittest
from pathlib import Path
from typing import Any

from backend.db import BioSynthDB, _resolve_default_data_dir
from backend.engines.finetune import sync_finetune_job
from backend.server import create_app_handler


class _DummyServer:
    server_name = "127.0.0.1"
    server_port = 8765


class TestBioSynthPlatform(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp_dir = tempfile.TemporaryDirectory()
        db_path = Path(cls.tmp_dir.name) / "test_biosynth.db"
        cls.db = BioSynthDB(db_path=db_path)
        cls.db.data_dir = Path(cls.tmp_dir.name)
        (cls.db.data_dir / "exports").mkdir(parents=True, exist_ok=True)
        cls.handler_cls = create_app_handler(cls.db)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp_dir.cleanup()

    def _raw_http(self, method: str, path: str, payload: dict[str, Any] | None = None) -> tuple[int, bytes]:
        client_sock, server_sock = socket.socketpair()
        try:
            body_bytes = json.dumps(payload).encode("utf-8") if payload is not None else b""
            req = (
                f"{method} {path} HTTP/1.0\r\n"
                f"Host: 127.0.0.1:8765\r\n"
                f"Content-Type: application/json\r\n"
                f"Content-Length: {len(body_bytes)}\r\n\r\n"
            ).encode("utf-8") + body_bytes
            client_sock.sendall(req)
            client_sock.shutdown(socket.SHUT_WR)

            def _serve() -> None:
                try:
                    self.handler_cls(server_sock, ("127.0.0.1", 55000), _DummyServer())
                finally:
                    server_sock.close()

            srv_t = threading.Thread(target=_serve, daemon=True)
            srv_t.start()

            chunks: list[bytes] = []
            while True:
                chunk = client_sock.recv(65536)
                if not chunk:
                    break
                chunks.append(chunk)
            srv_t.join(timeout=5)
            raw_resp = b"".join(chunks)
            header_part, resp_body = raw_resp.split(b"\r\n\r\n", 1)
            status_line = header_part.split(b"\r\n", 1)[0].decode("ascii")
            status_code = int(status_line.split()[1])
            return status_code, resp_body
        finally:
            client_sock.close()

    def _get(self, path: str) -> dict[str, Any]:
        status, body = self._raw_http("GET", path)
        self.assertEqual(status, 200, body.decode("utf-8", errors="replace"))
        return json.loads(body.decode("utf-8"))

    def _post(self, path: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        status, body = self._raw_http("POST", path, payload)
        return status, json.loads(body.decode("utf-8"))

    def test_01_health_and_static_ui(self) -> None:
        health = self._get("/api/health")
        self.assertEqual(health["status"], "ok")
        self.assertGreaterEqual(health["total_open_weight_models"], 30)

        status, html_bytes = self._raw_http("GET", "/")
        self.assertEqual(status, 200)
        html = html_bytes.decode("utf-8")
        self.assertIn("BioSynth Studio", html)
        self.assertIn('<div id="root"></div>', html)

    def test_02_model_filtering_across_families_and_regimes(self) -> None:
        diff = self._get("/api/models?family=diffusion")
        gan = self._get("/api/models?family=gan")
        vae = self._get("/api/models?family=vae")
        llm = self._get("/api/models?family=llm_transformer")
        unlab = self._get("/api/models?annotation_free_only=true&scarce_only=true")

        self.assertGreater(diff["count"], 5)
        self.assertGreater(gan["count"], 3)
        self.assertGreater(vae["count"], 2)
        self.assertGreater(llm["count"], 5)
        self.assertGreater(unlab["count"], 8)

    def test_03_scarce_and_annotation_absent_recommender(self) -> None:
        status, rec = self._post(
            "/api/recommend",
            {
                "modality": "histopathology",
                "sample_count": 18,
                "has_annotations": False,
                "has_clinical_text": False,
                "vram_gb": 24,
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(rec["regime"], "ultra_scarce")
        self.assertTrue(len(rec["auto_annotation_steps"]) >= 1)
        self.assertTrue(len(rec["recommended_models"]) >= 1)

    def test_04_multimodal_generation_and_privacy_gate(self) -> None:
        for model_id, params in [
            ("txgemma-9b-chat", {"count": 6, "target_family": "KRAS-G12C"}),
            ("evo-2-7b", {"count": 5, "motif": "TATAAA"}),
            ("scdiffusion", {"tissue": "Tumor Microenvironment", "n_cells": 60}),
            ("panacea-7b-trial", {"n_patients": 20}),
            ("nvidia-maisi-v2", {"count": 2, "include_lesion": True}),
            ("roentgen-v2-cxr", {"count": 2, "prompt": "Left basilar pleural effusion"}),
            ("pixcell-pathology", {"count": 2, "ssl_reference_mode": True}),
            ("monai-brain-ldm", {"count": 1, "mri_contrast": "FLAIR"}),
            ("echodiffusion-us", {"count": 2, "sub_modality": "Cardiac Echocardiography"}),
        ]:
            st, run = self._post("/api/generate", {"model_id": model_id, "params": params})
            self.assertEqual(st, 201, model_id)
            self.assertTrue(run["audit"]["gate_passed"], model_id)

    def test_05_phi_scrubber_and_stateless_serverless_finetune(self) -> None:
        st, scrubbed = self._post(
            "/api/scrub-phi",
            {"text": "Patient: John Smith | MRN: Z918273 | SSN: 123-45-6789 | DOB: 11/22/1968"},
        )
        self.assertEqual(st, 200)
        self.assertGreaterEqual(scrubbed["redactions_applied"], 4)

        st, job = self._post(
            "/api/finetune",
            {
                "base_model_id": "difftumor-3d",
                "dataset_name": "scarce_liver_ct",
                "sample_count": 45,
                "has_annotations": False,
                "auto_annotate": True,
                "dp_enabled": True,
                "total_steps": 80,
            },
        )
        self.assertEqual(st, 201)
        job_id = job["id"]

        time.sleep(2.15)
        final_job = self._get(f"/api/finetune/{job_id}")
        self.assertEqual(final_job["status"], "completed")
        self.assertIsNotNone(final_job["checkpoint_id"])

        # Verify stateless serverless cold-instance recovery from job token alone
        with tempfile.TemporaryDirectory() as cold_dir:
            cold_db = BioSynthDB(db_path=Path(cold_dir) / "cold.db")
            reconstructed = sync_finetune_job(cold_db, job_id)
            self.assertIsNotNone(reconstructed)
            assert reconstructed is not None
            self.assertEqual(reconstructed["status"], "completed")
            self.assertEqual(reconstructed["dataset_name"], "scarce_liver_ct")

    def test_06_full_9_suite_benchmark_and_vercel_tmp_dir(self) -> None:
        st, report = self._post("/api/evaluate", {})
        self.assertEqual(st, 200)
        self.assertEqual(report["overall_status"], "ALL_PASSED")
        self.assertEqual(report["passed_suites"], 9)
        self.assertEqual(report["total_suites"], 9)

        prev = os.environ.get("VERCEL")
        try:
            os.environ["VERCEL"] = "1"
            resolved = _resolve_default_data_dir()
            self.assertIn("biosynth_data", str(resolved))
        finally:
            if prev is None:
                os.environ.pop("VERCEL", None)
            else:
                os.environ["VERCEL"] = prev


if __name__ == "__main__":
    unittest.main()
