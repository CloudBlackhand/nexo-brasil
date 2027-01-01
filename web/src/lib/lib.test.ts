import { describe, expect, it } from "vitest";
import { diffPP, formatPct, formatPP, pct } from "./indicator";
import { BREAKS, COLORS, NO_DATA_COLOR, classify, colorFor, legend, stepExpression } from "./scale";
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
  it("calcula percentual", () => {
    expect(pct([85, 100])).toBe(85);
    expect(pct([0, 50])).toBe(0);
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
    expect(formatPP(diffPP(a, b))).toBe("+7,0 p.p.");
    expect(formatPP(diffPP(b, a))).toBe("−7,0 p.p.");
    expect(formatPP(diffPP(a, a))).toBe("0,0 p.p.");
    expect(diffPP(a, null)).toBeNull();
  });
  it("formata em pt-BR", () => {
    expect(formatPct(99.3215)).toBe("99,3%");
    expect(formatPct(null)).toBe("Sem dado");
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
  it("restaura estado valido", () => {
    const s = parseState(new URLSearchParams("a=3509502&b=3548500&ind=agua-rede-geral&ano=2022"), valid);
    expect(s).toEqual({ a: "3509502", b: "3548500", ind: "agua-rede-geral", ano: 2022, warnings: [] });
    expect(serializeState(s)).toBe("a=3509502&b=3548500&ind=agua-rede-geral&ano=2022");
  });
  it("ignora codigos invalidos com aviso", () => {
    const s = parseState(new URLSearchParams("a=abc&b=3548500"), valid);
    expect(s.a).toBe("3548500");
    expect(s.b).toBeNull();
    expect(s.warnings).toHaveLength(1);
    const t = parseState({ a: "9999999" }, valid);
    expect(t.a).toBeNull();
    expect(t.warnings[0]).toContain("9999999");
  });
  it("descarta comparacao da cidade com ela mesma", () => {
    expect(parseState({ a: "3509502", b: "3509502" }, valid).b).toBeNull();
  });
  it("cai no padrao com indicador ou ano desconhecido", () => {
    const s = parseState({ ind: "x", ano: "1990" });
    expect(s.ind).toBe("agua-rede-geral");
    expect(s.ano).toBe(2022);
    expect(s.warnings).toHaveLength(2);
  });
});

describe("scale", () => {
  it("classifica nas quebras fixas", () => {
    expect(classify(0)).toBe(0);
    expect(classify(39.99)).toBe(0);
    expect(classify(40)).toBe(1);
    expect(classify(100)).toBe(BREAKS.length);
  });
  it("sem dado tem cor propria, zero nao", () => {
    expect(classify(null)).toBe(-1);
    expect(colorFor(null)).toBe(NO_DATA_COLOR);
    expect(colorFor(0)).toBe(COLORS[0]);
    expect(COLORS).not.toContain(NO_DATA_COLOR);
  });
  it("legenda cobre 0 a 100 e bate com a expressao do mapa", () => {
    const l = legend();
    expect(l).toHaveLength(COLORS.length);
    expect(l[0].min).toBe(0);
    expect(l.at(-1)!.max).toBe(100);
    expect(stepExpression()).toEqual(["step", ["get", "v"], COLORS[0], 40, COLORS[1], 60, COLORS[2], 75, COLORS[3], 85, COLORS[4], 95, COLORS[5]]);
  });
});
