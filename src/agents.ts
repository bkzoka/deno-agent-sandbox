import { SandboxedAgent } from "./agent.ts";
import type { PermissionChecker } from "./permissions.ts";
import { httpGet, listDir, readEnv, readFile, writeFile } from "./tools.ts";

/** Agente de demonstração com ferramentas de rede, arquivo e ambiente. */
export function createSandboxAgent(check: PermissionChecker): SandboxedAgent {
  return new SandboxedAgent("sandbox-demo", check)
    .use(httpGet)
    .use(readFile)
    .use(listDir)
    .use(writeFile)
    .use(readEnv);
}
