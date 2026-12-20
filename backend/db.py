"""Thread-safe SQLite database for BioSynth Studio (Local & Serverless /tmp compatible)."""

from __future__ import annotations
from contextlib import contextmanager
import json
import os
import sqlite3
import tempfile
import threading
import time
import uuid
from pathlib import Path
from typing import Any, Iterator


def _resolve_default_data_dir() -> Path:
    if os.environ.get("BIOSYNTH_DATA_DIR"):
        return Path(os.environ["BIOSYNTH_DATA_DIR"])
    if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
        return Path(tempfile.gettempdir()) / "biosynth_data"
    candidate = Path(__file__).resolve().parent.parent / "data"
    try:
        candidate.mkdir(parents=True, exist_ok=True)
        return candidate
    except OSError:
        return Path(tempfile.gettempdir()) / "biosynth_data"


class BioSynthDB:
    def __init__(self, db_path: Path | None = None) -> None:
        data_dir = _resolve_default_data_dir()
        data_dir.mkdir(parents=True, exist_ok=True)
        (data_dir / "exports").mkdir(parents=True, exist_ok=True)
        self.data_dir = data_dir
        self.db_path = db_path or (data_dir / "biosynth.db")
        self._lock = threading.Lock()
        self._init_schema()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._lock, self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS generation_runs (
                    id TEXT PRIMARY KEY,
                    created_at REAL NOT NULL,
                    model_id TEXT NOT NULL,
                    model_name TEXT NOT NULL,
                    modality TEXT NOT NULL,
                    checkpoint_id TEXT,
                    params_json TEXT NOT NULL,
                    summary_json TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    audit_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS finetune_jobs (
                    id TEXT PRIMARY KEY,
                    created_at REAL NOT NULL,
                    updated_at REAL NOT NULL,
                    dataset_name TEXT NOT NULL,
                    modality TEXT NOT NULL,
                    sample_count INTEGER NOT NULL,
                    has_annotations INTEGER NOT NULL,
                    auto_annotate INTEGER NOT NULL,
                    phi_scrubbed INTEGER NOT NULL,
                    dp_enabled INTEGER NOT NULL,
                    dp_epsilon REAL,
                    base_model_id TEXT NOT NULL,
                    base_model_name TEXT NOT NULL,
                    recipe TEXT NOT NULL,
                    total_steps INTEGER NOT NULL,
                    current_step INTEGER NOT NULL,
                    status TEXT NOT NULL,
                    config_json TEXT NOT NULL,
                    telemetry_json TEXT NOT NULL,
                    script_code TEXT NOT NULL,
                    checkpoint_id TEXT
                );

                CREATE TABLE IF NOT EXISTS checkpoints (
                    id TEXT PRIMARY KEY,
                    created_at REAL NOT NULL,
                    job_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    base_model_id TEXT NOT NULL,
                    modality TEXT NOT NULL,
                    recipe TEXT NOT NULL,
                    metrics_json TEXT NOT NULL
                );
                """
            )

    def save_generation_run(
        self,
        model_id: str,
        model_name: str,
        modality: str,
        params: dict[str, Any],
        summary: dict[str, Any],
        payload: dict[str, Any],
        audit: dict[str, Any],
        checkpoint_id: str | None = None,
    ) -> dict[str, Any]:
        run_id = f"gen_{uuid.uuid4().hex[:10]}"
        now = time.time()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO generation_runs
                (id, created_at, model_id, model_name, modality, checkpoint_id,
                 params_json, summary_json, payload_json, audit_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run_id,
                    now,
                    model_id,
                    model_name,
                    modality,
                    checkpoint_id,
                    json.dumps(params),
                    json.dumps(summary),
                    json.dumps(payload),
                    json.dumps(audit),
                ),
            )
        return self.get_generation_run(run_id)  # type: ignore[return-value]

    def get_generation_run(self, run_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM generation_runs WHERE id = ?", (run_id,)
            ).fetchone()
        if not row:
            return None
        return {
            "id": row["id"],
            "created_at": row["created_at"],
            "model_id": row["model_id"],
            "model_name": row["model_name"],
            "modality": row["modality"],
            "checkpoint_id": row["checkpoint_id"],
            "params": json.loads(row["params_json"]),
            "summary": json.loads(row["summary_json"]),
            "payload": json.loads(row["payload_json"]),
            "audit": json.loads(row["audit_json"]),
        }

    def list_generation_runs(self, limit: int = 25) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                """
                SELECT id, created_at, model_id, model_name, modality, checkpoint_id,
                       params_json, summary_json, audit_json
                FROM generation_runs
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "created_at": r["created_at"],
                "model_id": r["model_id"],
                "model_name": r["model_name"],
                "modality": r["modality"],
                "checkpoint_id": r["checkpoint_id"],
                "params": json.loads(r["params_json"]),
                "summary": json.loads(r["summary_json"]),
                "audit": json.loads(r["audit_json"]),
            }
            for r in rows
        ]

    def create_finetune_job(self, record: dict[str, Any]) -> dict[str, Any]:
        now = record.get("created_at", time.time())
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO finetune_jobs
                (id, created_at, updated_at, dataset_name, modality, sample_count,
                 has_annotations, auto_annotate, phi_scrubbed, dp_enabled, dp_epsilon,
                 base_model_id, base_model_name, recipe, total_steps, current_step,
                 status, config_json, telemetry_json, script_code, checkpoint_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record["id"],
                    now,
                    now,
                    record["dataset_name"],
                    record["modality"],
                    int(record["sample_count"]),
                    int(bool(record["has_annotations"])),
                    int(bool(record["auto_annotate"])),
                    int(bool(record["phi_scrubbed"])),
                    int(bool(record["dp_enabled"])),
                    record.get("dp_epsilon"),
                    record["base_model_id"],
                    record["base_model_name"],
                    record["recipe"],
                    int(record["total_steps"]),
                    int(record.get("current_step", 0)),
                    record["status"],
                    json.dumps(record["config"]),
                    json.dumps(record["telemetry"]),
                    record["script_code"],
                    record.get("checkpoint_id"),
                ),
            )
        return self.get_finetune_job(record["id"])  # type: ignore[return-value]

    def update_finetune_job(
        self,
        job_id: str,
        current_step: int,
        status: str,
        telemetry: dict[str, Any],
        checkpoint_id: str | None = None,
    ) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                UPDATE finetune_jobs
                SET updated_at = ?, current_step = ?, status = ?,
                    telemetry_json = ?, checkpoint_id = COALESCE(?, checkpoint_id)
                WHERE id = ?
                """,
                (
                    time.time(),
                    current_step,
                    status,
                    json.dumps(telemetry),
                    checkpoint_id,
                    job_id,
                ),
            )

    def get_finetune_job(self, job_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM finetune_jobs WHERE id = ?", (job_id,)
            ).fetchone()
        return self._row_to_job(row) if row else None

    def list_finetune_jobs(self, limit: int = 25) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM finetune_jobs ORDER BY created_at DESC LIMIT ?", (limit,)
            ).fetchall()
        return [self._row_to_job(r) for r in rows]

    @staticmethod
    def _row_to_job(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
            "dataset_name": row["dataset_name"],
            "modality": row["modality"],
            "sample_count": row["sample_count"],
            "has_annotations": bool(row["has_annotations"]),
            "auto_annotate": bool(row["auto_annotate"]),
            "phi_scrubbed": bool(row["phi_scrubbed"]),
            "dp_enabled": bool(row["dp_enabled"]),
            "dp_epsilon": row["dp_epsilon"],
            "base_model_id": row["base_model_id"],
            "base_model_name": row["base_model_name"],
            "recipe": row["recipe"],
            "total_steps": row["total_steps"],
            "current_step": row["current_step"],
            "status": row["status"],
            "config": json.loads(row["config_json"]),
            "telemetry": json.loads(row["telemetry_json"]),
            "script_code": row["script_code"],
            "checkpoint_id": row["checkpoint_id"],
        }

    def register_checkpoint(
        self,
        checkpoint_id: str,
        job_id: str,
        name: str,
        base_model_id: str,
        modality: str,
        recipe: str,
        metrics: dict[str, Any],
    ) -> dict[str, Any]:
        now = time.time()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO checkpoints
                (id, created_at, job_id, name, base_model_id, modality, recipe, metrics_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    checkpoint_id,
                    now,
                    job_id,
                    name,
                    base_model_id,
                    modality,
                    recipe,
                    json.dumps(metrics),
                ),
            )
        return {
            "id": checkpoint_id,
            "created_at": now,
            "job_id": job_id,
            "name": name,
            "base_model_id": base_model_id,
            "modality": modality,
            "recipe": recipe,
            "metrics": metrics,
        }

    def list_checkpoints(self, modality: str | None = None) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            if modality:
                rows = conn.execute(
                    "SELECT * FROM checkpoints WHERE modality = ? ORDER BY created_at DESC",
                    (modality,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM checkpoints ORDER BY created_at DESC"
                ).fetchall()
        return [
            {
                "id": r["id"],
                "created_at": r["created_at"],
                "job_id": r["job_id"],
                "name": r["name"],
                "base_model_id": r["base_model_id"],
                "modality": r["modality"],
                "recipe": r["recipe"],
                "metrics": json.loads(r["metrics_json"]),
            }
            for r in rows
        ]
