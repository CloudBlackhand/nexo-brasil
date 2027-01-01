"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Feature, FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from "geojson";
import { loadTopo, type IndicatorMeta, type Municipio, type Values } from "@/lib/data";
import { formatValue, pct } from "@/lib/indicator";
import { stepExpression } from "@/lib/scale";

maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

type Props = {
  values: Values;
  meta: IndicatorMeta;
  byCode: Map<string, Municipio>;
  a: string | null;
  b: string | null;
  onPick: (codigo: string) => void;
};
type MuniProps = { id: string; uf: string; v?: number };
type MuniFeature = Feature<Polygon | MultiPolygon, MuniProps>;
type Topo = Topology<{ municipios: GeometryCollection<MuniProps> }>;
type BBox = [number, number, number, number];

const BRAZIL: BBox = [-74, -33.8, -28.8, 5.3];
const DETAIL_ZOOM = 5.5;
const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };
const SLOT_COLOR = { a: "#1351B4", b: "#B45309" };

function bboxOf(f: MuniFeature): BBox {
  const b: BBox = [Infinity, Infinity, -Infinity, -Infinity];
  const visit = (p: Position) => {
    b[0] = Math.min(b[0], p[0]);
    b[1] = Math.min(b[1], p[1]);
    b[2] = Math.max(b[2], p[0]);
    b[3] = Math.max(b[3], p[1]);
  };
  const g = f.geometry;
  (g.type === "Polygon" ? [g.coordinates] : g.coordinates).forEach((poly) => poly.forEach((ring) => ring.forEach(visit)));
  return b;
}

const union = (x: BBox, y: BBox): BBox => [Math.min(x[0], y[0]), Math.min(x[1], y[1]), Math.max(x[2], y[2]), Math.max(x[3], y[3])];
const intersects = (x: BBox, y: BBox) => x[0] <= y[2] && x[2] >= y[0] && x[1] <= y[3] && x[3] >= y[1];

function padding(): maplibregl.PaddingOptions {
  if (window.innerWidth >= 768) return { left: 230, right: 64, top: 48, bottom: 48 };
  return { left: 24, right: 24, top: 24, bottom: Math.round(window.innerHeight * 0.55) };
}

type Selection = ["a" | "b", string][];

function paintSelection(m: maplibregl.Map, selection: Selection, features: Map<string, MuniFeature>) {
  (m.getSource("sel") as maplibregl.GeoJSONSource | undefined)?.setData({
    type: "FeatureCollection",
    features: selection.filter(([, c]) => features.has(c)).map(([slot, c]) => ({ ...features.get(c)!, properties: { color: SLOT_COLOR[slot] } })),
  });
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function hatch(): ImageData {
  const size = 8;
  const data = new Uint8ClampedArray(size * size * 4);
  const c = [0xe6, 0xe6, 0xe6];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const on = (x + y) % size < 2;
      data.set(on ? [0x9e, 0x9e, 0x9e, 255] : [c[0], c[1], c[2], 255], i);
    }
  return new ImageData(data, size, size);
}

function decorate(topo: Topo, values: Values, meta: IndicatorMeta): MuniFeature[] {
  const fc = feature(topo, topo.objects.municipios) as FeatureCollection<Polygon | MultiPolygon, MuniProps>;
  return fc.features.map((f) => ({ ...f, id: Number(f.properties.id), properties: { ...f.properties, v: pct(values[f.properties.id], meta.fator) ?? -1 } }));
}

function fillPaint(meta: IndicatorMeta) {
  return stepExpression({ quebras: meta.quebras, invertida: meta.invertida });
}

function addMuniLayers(map: maplibregl.Map, source: string, meta: IndicatorMeta, minzoom = 0, lineMaxzoom = 24) {
  map.addLayer({ id: `${source}-fill`, type: "fill", source, minzoom, filter: [">=", ["get", "v"], 0], paint: { "fill-color": fillPaint(meta) as never } });
  map.addLayer({ id: `${source}-nodata`, type: "fill", source, minzoom, filter: ["<", ["get", "v"], 0], paint: { "fill-pattern": "hatch" } });
  map.addLayer({
    id: `${source}-line`,
    type: "line",
    source,
    minzoom,
    maxzoom: lineMaxzoom,
    paint: { "line-color": "#FFFFFF", "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.1, 6, 0.5, 9, 1], "line-opacity": 0.9 },
  });
}

export default function MapView({ values, meta, byCode, a, b, onPick }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const features = useRef(new Map<string, MuniFeature>());
  const bboxes = useRef(new Map<string, BBox>());
  const brTopo = useRef<Topo | null>(null);
  const ufTopos = useRef(new Map<string, Topo>());
  const onPickRef = useRef(onPick);
  const valuesRef = useRef(values);
  const metaRef = useRef(meta);
  const selection = useRef<Selection>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; codigo: string } | null>(null);

  useEffect(() => {
    onPickRef.current = onPick;
    valuesRef.current = values;
    metaRef.current = meta;
  }, [onPick, values, meta]);

  useEffect(() => {
    let disposed = false;
    const m = new maplibregl.Map({
      container: el.current!,
      style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#E8EDF3" } }] },
      bounds: BRAZIL,
      fitBoundsOptions: { padding: padding() },
      minZoom: 2.5,
      maxZoom: 12,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true, customAttribution: "Malha municipal 2022, IBGE" },
    });
    map.current = m;
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const ufBoxes = new Map<string, BBox>();
    const loadingUf = new Set<string>();
    const loadedUfBorder = new Map<string, MultiLineString>();

    const refreshDetail = () => {
      if (disposed || m.getZoom() < DETAIL_ZOOM) return;
      const bb = m.getBounds();
      const view: BBox = [bb.getWest(), bb.getSouth(), bb.getEast(), bb.getNorth()];
      const needed = [...ufBoxes].filter(([uf, box]) => intersects(box, view) && !ufTopos.current.has(uf) && !loadingUf.has(uf)).map(([uf]) => uf);
      needed.forEach((uf) => {
        loadingUf.add(uf);
        loadTopo<Topo>(`geo/uf/${uf}.json`)
          .then((topo) => {
            if (disposed) return;
            ufTopos.current.set(uf, topo);
            const fs = decorate(topo, valuesRef.current, metaRef.current);
            fs.forEach((f) => features.current.set(f.properties.id, f));
            if (selection.current.length) paintSelection(m, selection.current, features.current);
            loadedUfBorder.set(uf, mesh(topo, topo.objects.municipios, (x, y) => x === y));
            (m.getSource("detail") as maplibregl.GeoJSONSource).setData({
              type: "FeatureCollection",
              features: [...ufTopos.current.values()].flatMap((t) => decorate(t, valuesRef.current, metaRef.current)),
            });
            (m.getSource("detail-ufs") as maplibregl.GeoJSONSource).setData({
              type: "FeatureCollection",
              features: [...loadedUfBorder.values()].map((geometry) => ({ type: "Feature", properties: {}, geometry })),
            });
          })
          .finally(() => loadingUf.delete(uf));
      });
    };

    m.on("load", async () => {
      try {
        const topo = await loadTopo<Topo>("geo/br-municipios-z0.json");
        if (disposed) return;
        brTopo.current = topo;
        const fs = decorate(topo, valuesRef.current, metaRef.current);
        fs.forEach((f) => {
          const box = bboxOf(f);
          features.current.set(f.properties.id, f);
          bboxes.current.set(f.properties.id, box);
          ufBoxes.set(f.properties.uf, ufBoxes.has(f.properties.uf) ? union(ufBoxes.get(f.properties.uf)!, box) : box);
        });
        const obj = topo.objects.municipios;
        m.addImage("hatch", hatch());
        m.addSource("br", { type: "geojson", data: { type: "FeatureCollection", features: fs } });
        m.addSource("detail", { type: "geojson", data: EMPTY });
        m.addSource("ufs", { type: "geojson", data: mesh(topo, obj, (x, y) => (x.properties as MuniProps).uf !== (y.properties as MuniProps).uf) });
        m.addSource("detail-ufs", { type: "geojson", data: EMPTY });
        m.addSource("hover", { type: "geojson", data: EMPTY });
        m.addSource("sel", { type: "geojson", data: EMPTY });
        addMuniLayers(m, "br", metaRef.current, 0, DETAIL_ZOOM);
        addMuniLayers(m, "detail", metaRef.current, DETAIL_ZOOM);
        const ufLine = { "line-color": "#333333", "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.7, 8, 1.8], "line-opacity": 0.75 } as const;
        m.addLayer({ id: "ufs-line", type: "line", source: "ufs", maxzoom: DETAIL_ZOOM, paint: ufLine as never });
        m.addLayer({ id: "detail-ufs-line", type: "line", source: "detail-ufs", minzoom: DETAIL_ZOOM, paint: ufLine as never });
        m.addLayer({ id: "hover-line", type: "line", source: "hover", paint: { "line-color": "#071D41", "line-width": 2 } });
        m.addLayer({ id: "sel-halo", type: "line", source: "sel", paint: { "line-color": "#FFFFFF", "line-width": 7 } });
        m.addLayer({ id: "sel-line", type: "line", source: "sel", paint: { "line-color": ["get", "color"], "line-width": 3 } });
        setReady(true);
        refreshDetail();
      } catch (e) {
        setError(String(e));
      }
    });
    m.on("moveend", refreshDetail);

    const layers = ["br-fill", "br-nodata", "detail-fill", "detail-nodata"];
    const codeOf = (e: maplibregl.MapLayerMouseEvent) => {
      const id = e.features?.[0]?.id;
      return id === undefined ? null : String(id);
    };
    const setHover = (codigo: string | null) => {
      const f = codigo ? features.current.get(codigo) : null;
      (m.getSource("hover") as maplibregl.GeoJSONSource | undefined)?.setData(f ? { type: "FeatureCollection", features: [f] } : EMPTY);
    };
    let lastHover: string | null = null;
    m.on("mousemove", layers, (e) => {
      const codigo = codeOf(e);
      m.getCanvas().style.cursor = "pointer";
      if (codigo !== lastHover) setHover((lastHover = codigo));
      if (codigo) setTip({ x: e.point.x, y: e.point.y, codigo });
    });
    m.on("mouseleave", layers, () => {
      m.getCanvas().style.cursor = "";
      setHover((lastHover = null));
      setTip(null);
    });
    m.on("click", layers, (e) => {
      const codigo = codeOf(e);
      if (codigo) onPickRef.current(codigo);
    });

    return () => {
      disposed = true;
      m.remove();
      map.current = null;
    };
    // o mapa e criado uma vez so; mudancas de indicador entram pelo efeito abaixo
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !brTopo.current) return;
    const paint = fillPaint(meta) as never;
    m.setPaintProperty("br-fill", "fill-color", paint);
    m.setPaintProperty("detail-fill", "fill-color", paint);
    const br = decorate(brTopo.current, values, meta);
    br.forEach((f) => features.current.set(f.properties.id, f));
    (m.getSource("br") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: br });
    if (ufTopos.current.size) {
      const detail = [...ufTopos.current.values()].flatMap((t) => decorate(t, values, meta));
      detail.forEach((f) => features.current.set(f.properties.id, f));
      (m.getSource("detail") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: detail });
    }
    paintSelection(m, selection.current, features.current);
  }, [values, meta, ready]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const selected = (
      [
        ["a", a],
        ["b", b],
      ] as const
    ).filter((x): x is ["a" | "b", string] => !!x[1] && features.current.has(x[1]));
    selection.current = selected;
    paintSelection(m, selected, features.current);
    const boxes = selected.map(([, c]) => bboxes.current.get(c)!).filter(Boolean);
    if (!boxes.length) return;
    const box = boxes.reduce(union);
    m.fitBounds(box, { padding: padding(), maxZoom: 9, duration: reducedMotion() ? 0 : 1200 });
  }, [a, b, ready]);

  const tipMuni = tip ? byCode.get(tip.codigo) : null;
  return (
    <div className="absolute inset-0" aria-hidden>
      <div ref={el} className="h-full w-full" data-testid="map" data-ready={ready} />
      {error && <p className="absolute left-1/2 top-4 -translate-x-1/2 rounded-md border border-line bg-surface px-3 py-2 text-sm shadow">Não foi possível carregar o mapa. Use a tabela.</p>}
      {tip && tipMuni && (
        <div
          className="pointer-events-none absolute z-10 rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-[0_4px_12px_rgba(51,51,51,0.2)]"
          style={{ left: tip.x + 12, top: tip.y + 12 }}
        >
          <span className="font-medium">
            {tipMuni.nome} - {tipMuni.uf}
          </span>{" "}
          <span className="font-bold text-primary-darker">{formatValue(pct(values[tip.codigo], meta.fator), meta.unidade, meta.decimais ?? 1)}</span>
        </div>
      )}
    </div>
  );
}
