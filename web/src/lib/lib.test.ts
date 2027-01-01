import { describe, expect, it } from "vitest";
import { diffPP, formatDiff, formatPct, formatValue, pct, rankings } from "./indicator";
import { COLORS, NO_DATA_COLOR, classify, colorFor, legend, stepExpression } from "./scale";

const BREAKS_TEST = [40, 60, 75, 85, 95];
import { label, normalize, search } from "./search";
import { parseState, serializeState } from "./url-state";
import type { Municipio } from "./data";

const m = (codigo: string, nome: string, uf: string): Municipio => ({ codigo, nome, uf, norm: normalize(nome), lon: 0, lat: 0 });
const INDEX = [
  m("3509502", "Campinas", "SP"),
  m("5204409", "Campinas do Sul", "RS"),
  m("3548500", "Santos", "SP"),
  m("2201903", "Bom Jesus", "PI"),
  m("4302303", "Bom Jesus", "RS"),
  m("3550308", "São Paulo", "SP"),
  m("3549904", "São José dos Campos", "SP"),
  m("5208707", "Goiânia", "GO"),
];

describe("indicator", () => {
  it("calcula percentual de razao com fator 100", () => {
    expect(pct([85, 100])).toBe(85);
    expect(pct([0, 50])).toBe(0);
  });
  it("calcula taxa por mil com fator 1000", () => {
    expect(pct([353, 47922], 1000)).toBeCloseTo(7.37, 1);
  });
  it("valor direto de taxa passa como esta", () => {
    expect(pct(2.31)).toBe(2.31);
  });
  it("trata ausencia e denominador zero como indisponivel", () => {
    expect(pct(null)).toBeNull();
    expect(pct(undefined)).toBeNull();
    expect(pct([0, 0])).toBeNull();
    expect(pct([5, 3])).toBeNull();
  });
  it("calcula diferenca antes de arredondar", () => {
    const a = pct([8549, 10000])!;
    const b = pct([7851, 10000])!;
    expect(diffPP(a, b)).toBeCloseTo(6.98, 10);
    expect(formatDiff(diffPP(a, b))).toBe("+7,0 p.p.");
    expect(formatDiff(diffPP(b, a))).toBe("−7,0 p.p.");
    expect(formatDiff(diffPP(a, a))).toBe("0,0 p.p.");
    expect(diffPP(a, null)).toBeNull();
  });
  it("formata em pt-BR e respeita a unidade", () => {
    expect(formatPct(99.3215)).toBe("99,3%");
    expect(formatPct(null)).toBe("Sem dado");
    expect(formatValue(7.37, "‰")).toBe("7,4‰");
    expect(formatDiff(2.1, "‰")).toBe("+2,1 por mil");
  });
});

describe("search", () => {
  it("encontra sem acentos e sem caixa", () => {
    expect(search(INDEX, "goiania")[0].codigo).toBe("5208707");
    expect(search(INDEX, "SAO PAULO")[0].codigo).toBe("3550308");
  });
  it("prefixo vem antes de contem", () => {
    expect(search(INDEX, "campinas").map((x) => x.codigo)).toEqual(["3509502", "5204409"]);
    expect(search(INDEX, "campos")[0].codigo).toBe("3549904");
  });
  it("mostra UF para homonimos e filtra por UF digitada", () => {
    const r = search(INDEX, "bom jesus");
    expect(r.map(label)).toEqual(["Bom Jesus - PI", "Bom Jesus - RS"]);
    expect(search(INDEX, "bom jesus rs").map((x) => x.codigo)).toEqual(["4302303"]);
    expect(search(INDEX, "bom jesus - pi").map((x) => x.codigo)).toEqual(["2201903"]);
  });
  it("consulta vazia nao retorna nada", () => {
    expect(search(INDEX, "   ")).toEqual([]);
  });
});

describe("url-state", () => {
  const valid = new Set(INDEX.map((x) => x.codigo));
  const inds = new Set(["agua-rede-geral", "esgoto"]);
  it("restaura estado valido", () => {
    const s = parseState(new URLSearchParams("a=3509502&b=3548500&ind=esgoto"), valid, inds);
    expect(s).toEqual({ a: "3509502", b: "3548500", ind: "esgoto", warnings: [] });
    expect(serializeState(s)).toBe("a=3509502&b=3548500&ind=esgoto");
  });
  it("omite o indicador padrao do link", () => {
    expect(serializeState({ a: "3509502", b: null, ind: "agua-rede-geral" })).toBe("a=3509502");
  });
  it("ignora codigos invalidos com aviso", () => {
    const s = parseState(new URLSearchParams("a=abc&b=3548500"), valid, inds);
    expect(s.a).toBe("3548500");
    expect(s.b).toBeNull();
    expect(s.warnings).toHaveLength(1);
    const t = parseState({ a: "9999999" }, valid, inds);
    expect(t.a).toBeNull();
    expect(t.warnings[0]).toContain("9999999");
  });
  it("descarta comparacao da cidade com ela mesma", () => {
    expect(parseState({ a: "3509502", b: "3509502" }, valid, inds).b).toBeNull();
  });
  it("cai no padrao com indicador desconhecido", () => {
    const s = parseState({ ind: "x" }, valid, inds);
    expect(s.ind).toBe("agua-rede-geral");
    expect(s.warnings).toHaveLength(1);
  });
});

describe("scale", () => {
  it("classifica nas quebras configuradas", () => {
    expect(classify(0, BREAKS_TEST)).toBe(0);
    expect(classify(39.99, BREAKS_TEST)).toBe(0);
    expect(classify(40, BREAKS_TEST)).toBe(1);
    expect(classify(100, BREAKS_TEST)).toBe(BREAKS_TEST.length);
  });
  it("sem dado tem cor propria, zero nao", () => {
    expect(classify(null, BREAKS_TEST)).toBe(-1);
    expect(colorFor(null, { quebras: BREAKS_TEST })).toBe(NO_DATA_COLOR);
    expect(colorFor(0, { quebras: BREAKS_TEST })).toBe(COLORS[0]);
    expect(COLORS).not.toContain(NO_DATA_COLOR);
  });
  it("inverte a escala quando o indicador e ruim pra cima", () => {
    const cfg = { quebras: [4, 8, 12, 16, 20], invertida: true };
    expect(colorFor(0, cfg)).toBe(COLORS[5]);
    expect(colorFor(99, cfg)).toBe(COLORS[0]);
  });
  it("legenda cobre a faixa inteira e bate com a expressao do mapa", () => {
    const l = legend({ quebras: BREAKS_TEST });
    expect(l).toHaveLength(COLORS.length);
    expect(l[0].min).toBe(0);
    expect(l[0].label).toContain("menos de");
    expect(stepExpression({ quebras: [...BREAKS_TEST] })).toEqual(["step", ["get", "v"], COLORS[0], 40, COLORS[1], 60, COLORS[2], 75, COLORS[3], 85, COLORS[4], 95, COLORS[5]]);
    expect(stepExpression({ quebras: [...BREAKS_TEST], invertida: true })[2]).toBe(COLORS[5]);
  });
});

describe("rankings", () => {
  const uf = (c: string) => (c.startsWith("35") ? "SP" : "RS");
  const values = { "3500001": [90, 100], "3500002": [80, 100], "4300001": [90, 100], "4300002": [50, 100], "4300003": null } as Record<string, import("./indicator").Entry>;
  it("ordena do melhor pro pior com empate dividindo posicao", () => {
    const r = rankings(values, uf, 100, false);
    expect(r.byCode.get("3500001")).toEqual({ pos: 1, total: 4, posUf: 1, totalUf: 2 });
    expect(r.byCode.get("4300001")!.pos).toBe(1);
    expect(r.byCode.get("3500002")!.pos).toBe(3);
    expect(r.byCode.get("4300002")).toEqual({ pos: 4, total: 4, posUf: 2, totalUf: 2 });
    expect(r.byCode.has("4300003")).toBe(false);
    expect(r.mediana).toBe(85);
  });
  it("inverte quando menor e melhor", () => {
    const r = rankings(values, uf, 100, true);
    expect(r.byCode.get("4300002")!.pos).toBe(1);
  });
});
