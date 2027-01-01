import csv
import json
import shutil
import subprocess
from pathlib import Path

from .common import UF_BY_CODE

MAPSHAPER = ["npx", "-y", "mapshaper@0.8.29"]
COUNTRY_SIMPLIFY = "3%"
UF_SIMPLIFY = "60%"


def run(args: list[str]) -> None:
    subprocess.run(MAPSHAPER + args, check=True, shell=shutil.which("npx") is None or Path(shutil.which("npx")).suffix.lower() == ".cmd")


def annotate(malha: dict, out: Path) -> set[str]:
    codes = set()
    for f in malha["features"]:
        code = str(f["properties"]["codarea"])
        f["properties"] = {"id": code, "uf": UF_BY_CODE[code[:2]]}
        codes.add(code)
    out.write_text(json.dumps(malha), encoding="utf-8")
    return codes


def build(annotated: Path, work: Path, out_geo: Path) -> dict[str, tuple[float, float]]:
    """Gera TopoJSON do país, um por UF e os pontos internos (para centralizar o mapa)."""
    src = str(annotated)
    work.mkdir(parents=True, exist_ok=True)
    tmp_uf = work / "uf"
    shutil.rmtree(tmp_uf, ignore_errors=True)
    tmp_uf.mkdir()
    points_csv = work / "points.csv"

    run([src, "-simplify", COUNTRY_SIMPLIFY, "keep-shapes", "-clean", "-rename-layers", "municipios",
         "-o", "format=topojson", "quantization=100000", str(work / "br-municipios-z0.json")])
    run([src, "-simplify", UF_SIMPLIFY, "keep-shapes", "-clean", "-split", "uf",
         "-o", "format=topojson", "singles", "quantization=100000", str(tmp_uf) + "/"])
    run([src, "-points", "inner", "-each", "lon=+this.x.toFixed(4), lat=+this.y.toFixed(4)",
         "-o", "format=csv", str(points_csv)])

    out_geo.mkdir(parents=True, exist_ok=True)
    (out_geo / "uf").mkdir(exist_ok=True)
    shutil.copy(work / "br-municipios-z0.json", out_geo / "br-municipios-z0.json")
    for f in tmp_uf.glob("*.json"):
        uf = f.stem.split("-")[-1]
        topo = json.loads(f.read_text(encoding="utf-8"))
        topo["objects"] = {"municipios": next(iter(topo["objects"].values()))}
        (out_geo / "uf" / f"{uf}.json").write_text(json.dumps(topo, separators=(",", ":")), encoding="utf-8")

    with points_csv.open(encoding="utf-8") as fh:
        return {r["id"]: (float(r["lon"]), float(r["lat"])) for r in csv.DictReader(fh)}
