import { SandboxedAgent, type Tool } from "../src/agent.ts";
import { staticChecker } from "../src/permissions.ts";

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
