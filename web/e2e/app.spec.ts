import { expect, test, type Page } from "@playwright/test";

const CAMPINAS = "3509502";
const SUMARE = "3552403";

async function pickCity(page: Page, field: string, query: string, option: RegExp) {
  const input = page.getByRole("combobox", { name: field });
  await input.fill(query);
  await page.getByRole("option", { name: option }).first().click();
}

test("busca sem acento, compara e gera link compartilhavel", async ({ page }) => {
  await page.goto("/");
  await pickCity(page, "Sua cidade", "campinas", /^Campinas\s*SP/);
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("99,3%");

  await pickCity(page, "Comparar com", "sumare", /^Sumaré\s*SP/);
  await expect(page.getByTestId(`pct-${SUMARE}`)).toHaveText("97,2%");
  await expect(page.getByTestId("diff")).toHaveText("+2,1 p.p.");
  await expect(page.getByText("Campinas está 2,1 p.p. acima de Sumaré.")).toBeVisible();

  await expect(page).toHaveURL(new RegExp(`a=${CAMPINAS}&b=${SUMARE}$`));
});

test("troca de indicador muda os valores e o link", async ({ page }) => {
  await page.goto(`/?a=${CAMPINAS}`);
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("99,3%");

  await page.getByRole("combobox", { name: "Escolha o indicador" }).selectOption("esgoto");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("94,2%");
  await expect(page).toHaveURL(/ind=esgoto/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/esgotamento adequado/);

  await page.getByRole("combobox", { name: "Escolha o indicador" }).selectOption("mortalidade-infantil");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText(/‰/);
  await expect(page).toHaveURL(/ind=mortalidade-infantil/);

  await page.getByRole("combobox", { name: "Escolha o indicador" }).selectOption("superior-completo");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("27,5%");
});

test("notas oficiais: ideb e gestao fiscal no mapa e na ficha", async ({ page }) => {
  await page.goto(`/?a=${CAMPINAS}`);
  // ficha sempre mostra as notas, mesmo em outro indicador
  await expect(page.getByText("IDEB 2025, anos iniciais")).toBeVisible();
  await expect(page.getByText("IDEB 2025, anos finais")).toBeVisible();
  await expect(page.getByText("Gestão fiscal (IFGF 2024)")).toBeVisible();
  await expect(page.getByText("Excelência", { exact: true })).toBeVisible();
  await expect(page.getByText(/º de .* no Brasil/)).toBeVisible();

  await page.getByRole("combobox", { name: "Escolha o indicador" }).selectOption("ideb-anos-iniciais");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("6,4");
  await expect(page).toHaveURL(/ind=ideb-anos-iniciais/);

  await page.getByRole("combobox", { name: "Escolha o indicador" }).selectOption("ifgf");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("0,82");
  await expect(page).toHaveURL(/ind=ifgf/);
});

test("link com indicador abre no indicador certo", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${baseURL}/?a=${CAMPINAS}&ind=esgoto`);
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("94,2%");
  await expect(page.getByRole("combobox", { name: "Escolha o indicador" })).toHaveValue("esgoto");
  await ctx.close();
});

test("link aberto em contexto novo restaura a comparacao", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${baseURL}/?a=${CAMPINAS}&b=${SUMARE}`);
  await expect(page.getByRole("region", { name: /Sua cidade: Campinas - SP/ })).toBeVisible();
  await expect(page.getByRole("region", { name: /Comparar com: Sumaré - SP/ })).toBeVisible();
  await expect(page.getByTestId("diff")).toHaveText("+2,1 p.p.");
  await ctx.close();
});

test("metadata do link descreve a comparacao", async ({ page }) => {
  await page.goto(`/?a=${CAMPINAS}&b=${SUMARE}`);
  await expect(page).toHaveTitle("Campinas - SP x Sumaré - SP | Nexo Brasil");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /Campinas - SP 99,3%, Sumaré - SP 97,2%/);
});

test("codigo e indicador invalidos no link mostram aviso sem quebrar", async ({ page }) => {
  await page.goto("/?a=abc&ind=inexistente");
  await expect(page.getByRole("status").filter({ hasText: "abc" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "inexistente" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Sua cidade" })).toBeVisible();
});

test("homonimos aparecem com UF", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Sua cidade" }).fill("bom jesus");
  await expect(page.getByRole("option", { name: /Bom Jesus - PI/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Bom Jesus - RS/ })).toBeVisible();
});

test("fluxo so com teclado e mapa desativado", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "teclado fisico so no desktop");
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Sua cidade" })).toBeVisible();
  await page.getByRole("button", { name: "Tabela", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("map")).toHaveCount(0);
  await expect(page.getByRole("table")).toBeVisible();

  const filter = page.getByLabel("Filtrar por nome");
  await filter.focus();
  await page.keyboard.type("campinas");
  await page.getByRole("button", { name: "Escolher Campinas - SP como sua cidade" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId(`pct-${CAMPINAS}`)).toHaveText("99,3%");

  const other = page.getByRole("combobox", { name: "Comparar com" });
  await other.focus();
  await page.keyboard.type("sumare");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("diff")).toHaveText("+2,1 p.p.");
});

test("tabela ordena por percentual", async ({ page }, info) => {
  test.skip(info.project.name === "mobile");
  await page.goto("/");
  await page.getByRole("button", { name: "Tabela", exact: true }).click();
  const header = page.getByRole("columnheader", { name: /Água da rede/ });
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "descending");
  const first = await page.locator("tbody tr").first().locator("td").nth(1).innerText();
  expect(first).toBe("100,0%");
});

test("pagina sobre lista a metodologia de todos os indicadores", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sobre os dados" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sobre os dados" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Domicílios com esgotamento adequado" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Gestão fiscal da prefeitura (IFGF)" })).toBeVisible();
  await expect(page.getByText("Não é um site do governo.").first()).toBeAttached();
});

test("mapa carrega e celular recolhe o painel", async ({ page }, info) => {
  await page.goto(`/?a=${CAMPINAS}`);
  await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
  if (info.project.name !== "mobile") return;
  const toggle = page.getByRole("button", { name: "Recolher" });
  await toggle.click();
  await expect(page.getByRole("button", { name: "Abrir painel" })).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#painel-conteudo")).toBeHidden();
});
