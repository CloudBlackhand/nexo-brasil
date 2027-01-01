import json
import time
from datetime import date
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "raw"
WEB_DATA = ROOT.parent / "web" / "public" / "data"
REPORT = ROOT / "validation-report.json"

UF_BY_CODE = {
    "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
    "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
    "31": "MG", "32": "ES", "33": "RJ", "35": "SP",
    "41": "PR", "42": "SC", "43": "RS",
    "50": "MS", "51": "MT", "52": "GO", "53": "DF",
}


def get(url: str, tries: int = 4) -> requests.Response:
    for i in range(tries):
        try:
            r = requests.get(url, timeout=180, headers={"User-Agent": "nexo-brasil-pipeline"})
            r.raise_for_status()
            return r
        except requests.RequestException:
            if i == tries - 1:
                raise
            time.sleep(2 ** i)
    raise RuntimeError("unreachable")


def save_raw(name: str, content: bytes) -> Path:
    RAW.mkdir(parents=True, exist_ok=True)
    path = RAW / f"{name}_{date.today().isoformat()}.json"
    path.write_bytes(content)
    return path


def latest_raw(name: str) -> Path:
    files = sorted(RAW.glob(f"{name}_*.json"))
    if not files:
        raise FileNotFoundError(f"nenhum arquivo bruto para {name}, rode sem --offline")
    return files[-1]


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))
