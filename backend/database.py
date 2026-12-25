"""
SQLite persistence for prediction history.

The database file is created automatically on first use. Only model inputs
and computed outputs are stored — never personal/customer information.
"""

from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "predictions.db"
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS predictions (
    prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    distance_km REAL NOT NULL,
    weather TEXT NOT NULL,
    traffic_level TEXT NOT NULL,
    time_of_day TEXT NOT NULL,
    vehicle_type TEXT NOT NULL,
    preparation_time_min INTEGER NOT NULL,
    courier_experience_yrs REAL NOT NULL,
    predicted_eta_min REAL NOT NULL,
    sla_threshold_min REAL NOT NULL,
    sla_status TEXT NOT NULL,
    estimated_fee_bdt REAL NOT NULL,
    fee_breakdown_json TEXT
)
"""


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(SCHEMA)
    return conn


def save_prediction(record: dict) -> int:
    with _connect() as conn:
        cursor = conn.execute(
            """
            INSERT INTO predictions
                (created_at, distance_km, weather, traffic_level, time_of_day,
                 vehicle_type, preparation_time_min, courier_experience_yrs,
                 predicted_eta_min, sla_threshold_min, sla_status,
                 estimated_fee_bdt, fee_breakdown_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                datetime.now(timezone.utc).isoformat(),
                record["distance_km"],
                record["weather"],
                record["traffic_level"],
                record["time_of_day"],
                record["vehicle_type"],
                record["preparation_time_min"],
                record["courier_experience_yrs"],
                record["predicted_eta_min"],
                record["sla_threshold_min"],
                record["sla_status"],
                record["estimated_fee_bdt"],
                json.dumps(record.get("fee_breakdown")),
            ),
        )
        return cursor.lastrowid


def list_predictions(limit: int = 50, offset: int = 0, sla_status: str | None = None):
    query = "SELECT * FROM predictions"
    params: tuple = ()
    if sla_status:
        query += " WHERE sla_status = ?"
        params = (sla_status,)
    query += " ORDER BY created_at DESC, prediction_id DESC LIMIT ? OFFSET ?"
    with _connect() as conn:
        return [dict(row) for row in conn.execute(query, (*params, limit, offset))]


def count_predictions() -> int:
    with _connect() as conn:
        return conn.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]


def clear_predictions() -> int:
    with _connect() as conn:
        before = conn.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
        conn.execute("DELETE FROM predictions")
        return before
