"""Vercel Python Fluid Compute Serverless Entrypoint for BioSynth Studio."""

from __future__ import annotations
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.db import BioSynthDB
from backend.server import create_app_handler

_DB = BioSynthDB()
handler = create_app_handler(_DB)
