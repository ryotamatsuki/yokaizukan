"""Structural validation only; does not certify meaning, rights or publication."""
import json
from pathlib import Path
from jsonschema import Draft202012Validator

base = Path(__file__).resolve().parents[1] / "docs" / "ehime-expansion"
schema = json.loads((base / "ledger.schema.json").read_text(encoding="utf-8"))
data = json.loads((base / "pilot-ledger.json").read_text(encoding="utf-8"))
Draft202012Validator.check_schema(schema)
Draft202012Validator(schema).validate(data)
print("PASS pilot ledger structure:", {key: len(rows) for key, rows in data.items()})
