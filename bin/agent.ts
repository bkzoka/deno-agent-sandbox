import { createSandboxAgent } from "../src/agents.ts";
import { denoPermissionChecker, type Permission } from "../src/permissions.ts";

interface Probe {
  tool: string;
  permission: Permission;
  input: unknown;
}

const probes: Probe[] = [
  { tool: "http_get", permission: "net", input: "https://example.com" },
  { tool: "read_file", permission: "read", input: "./README.md" },
  { tool: "list_dir", permission: "read", input: "." },
  { tool: "write_file", permission: "write", input: { path: "/tmp/agent-sandbox-probe.txt", content: "probe" } },
  { tool: "env_get", permission: "env", input: "HOME" },
];

function summarize(value: unknown): string {
  let text: string;
  if (typeof value === "string") text = value;
  else if (Array.isArray(value)) text = value.join(",");
  else text = JSON.stringify(value);
  text = text.replace(/\s+/g, " ").trim();
  return text.length > 72 ? `${text.slice(0, 69)}...` : text;
}

const only = Deno.args.indexOf("--tool") >= 0 ? Deno.args[Deno.args.indexOf("--tool") + 1] : null;
const agent = createSandboxAgent(denoPermissionChecker);

let blocked = 0;
for (const probe of probes) {
  if (only && probe.tool !== only) continue;
  const result = await agent.run(probe.tool, probe.input);
  const status = result.ok ? "OK" : result.blocked ? "BLOQUEADO" : "ERRO";
  const detail = result.ok ? summarize(result.output) : result.error;
  if (!result.ok && result.blocked) blocked += 1;
  console.log(`tool=${probe.tool} permission=${probe.permission} status=${status} detail=${detail}`);
}
console.log(`resumo bloquedas=${blocked}`);
