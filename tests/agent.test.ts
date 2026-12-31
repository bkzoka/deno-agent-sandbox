import { SandboxedAgent, type Tool } from "../src/agent.ts";
import { staticChecker, type Permission } from "../src/permissions.ts";
import { httpGet, listDir, readEnv, readFile, writeFile } from "../src/tools.ts";

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`falhou: ${message}`);
}

Deno.test("executa ferramenta quando a permissão está concedida", async () => {
  const echo: Tool<string, string> = {
    name: "echo",
    description: "devolve a entrada",
    permission: "read",
    run: (value) => value,
  };
  const agent = new SandboxedAgent("t", staticChecker(["read"])).use(echo);
  const result = await agent.run("echo", "olá");
  assert(result.ok, "deveria permitir");
  if (result.ok) assert(result.output === "olá", "output deveria ser ecoado");
});

Deno.test("checker antigo de um argumento continua compatível", async () => {
  const echo: Tool<string, string> = {
    name: "echo",
    description: "devolve a entrada",
    permission: "read",
    run: (value) => value,
  };
  const legacyChecker = (permission: Permission) => Promise.resolve(permission === "read");
  const result = await new SandboxedAgent("t", legacyChecker).use(echo).run("echo", "ok");
  assert(result.ok, "checker de um argumento ainda deve funcionar");
});

Deno.test("bloqueia ferramenta sem permissão", async () => {
  const echo: Tool<string, string> = {
    name: "echo",
    description: "",
    permission: "net",
    run: (value) => value,
  };
  const agent = new SandboxedAgent("t", staticChecker([])).use(echo);
  const result = await agent.run("echo", "oi");
  assert(!result.ok, "deveria bloquear");
  if (!result.ok) {
    assert(result.blocked, "marcado como bloqueado");
    assert(result.error.includes("net"), "erro cita a permissão");
  }
});

Deno.test("checagem recebe host HTTPS restrito da ferramenta de rede", async () => {
  let observedPermission: string | undefined;
  let observedResource: string | undefined;
  const checker = async (permission: Permission, resource?: string) => {
    observedPermission = permission;
    observedResource = resource;
    return false;
  };
  const result = await new SandboxedAgent("t", checker).use(httpGet).run(
    "http_get",
    "https://example.com/path",
  );
  assert(!result.ok && result.blocked, "a ferramenta foi negada sem fazer fetch");
  assert(observedPermission === "net", "permissão de rede verificada");
  assert(observedResource === "example.com:443", "host e porta padrão são escopados");
});

Deno.test("ferramentas passam seus recursos de arquivo e ambiente ao checker", async () => {
  const seen: string[] = [];
  const checker = async (permission: string, resource?: string) => {
    seen.push(`${permission}:${resource}`);
    return false;
  };
  const agent = new SandboxedAgent("t", checker)
    .use(readFile)
    .use(listDir)
    .use(writeFile)
    .use(readEnv);
  await agent.run("read_file", "./sandbox-data/example.txt");
  await agent.run("list_dir", "./sandbox-data");
  await agent.run("write_file", { path: "./sandbox-data/nope.txt", content: "x" });
  await agent.run("env_get", "HOME");
  assert(seen.join("|") === [
    "read:./sandbox-data/example.txt",
    "read:./sandbox-data",
    "write:./sandbox-data/nope.txt",
    "env:HOME",
  ].join("|"), "passou caminho/variável específico ao checker");
});

Deno.test("URLs inseguras e entradas inválidas falham sem escapar", async () => {
  const agent = new SandboxedAgent("t", staticChecker(["net", "read", "env"]))
    .use(httpGet)
    .use(readFile)
    .use(readEnv);
  for (const [tool, input] of [
    ["http_get", "http://example.com"],
    ["http_get", "https://user:pass@example.com"],
    ["http_get", "not a URL"],
    ["read_file", ""],
    ["read_file", "bad\0path"],
    ["env_get", "BAD=NAME"],
  ] as const) {
    const result = await agent.run(tool, input);
    assert(!result.ok && !result.blocked, `${tool} ${JSON.stringify(input)} retorna erro controlado`);
  }
});

Deno.test("ferramenta desconhecida não é considerada bloqueio de permissão", async () => {
  const agent = new SandboxedAgent("t", staticChecker(["net"]));
  const result = await agent.run("nope", {});
  assert(!result.ok, "deveria falhar");
  if (!result.ok) {
    assert(!result.blocked, "não é bloqueio de permissão");
    assert(result.error.includes("desconhecida"), "erro explica");
  }
});

Deno.test("erro interno da ferramenta não vira bloqueio", async () => {
  const boom: Tool<void, void> = {
    name: "boom",
    description: "",
    permission: "read",
    run() {
      throw new Error("explodiu");
    },
  };
  const agent = new SandboxedAgent("t", staticChecker(["read"])).use(boom);
  const result = await agent.run("boom", undefined);
  assert(!result.ok, "deveria falhar");
  if (!result.ok) {
    assert(!result.blocked, "não é bloqueio");
    assert(result.error === "explodiu", "propaga a mensagem");
  }
});

Deno.test("lista ferramentas com permissão exigida", () => {
  const t1: Tool = { name: "a", description: "", permission: "net", run() {} };
  const t2: Tool = { name: "b", description: "", permission: "read", run() {} };
  const agent = new SandboxedAgent("t", staticChecker([])).use(t1).use(t2);
  const list = agent.list();
  assert(list.length === 2, "duas ferramentas");
  assert(list.some((t) => t.name === "b" && t.permission === "read"), "b exige read");
});
