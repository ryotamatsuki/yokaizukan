"""Structural validation only; does not certify meaning, rights or publication."""
import json
from pathlib import Path
from jsonschema import Draft202012Validator

base = Path(__file__).resolve().parents[1] / "docs" / "ehime-expansion"
schema = json.loads((base / "ledger.schema.json").read_text(encoding="utf-8"))
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
for filename in ("pilot-ledger.json", "priority-draft-ledger.json"):
    data = json.loads((base / filename).read_text(encoding="utf-8"))
    validator.validate(data)
    print("PASS ledger structure", filename, {key: len(rows) for key, rows in data.items()})
