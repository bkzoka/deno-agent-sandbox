import type { Permission, PermissionChecker } from "./permissions.ts";

export interface Tool<I = unknown, O = unknown> {
  name: string;
  description: string;
  permission: Permission;
  run(input: I): Promise<O> | O;
}

export type ToolResult =
  | { ok: true; tool: string; output: unknown }
  | { ok: false; tool: string; blocked: boolean; error: string };

/**
 * Agente cujas ferramentas só executam se a permissão exigida estiver
 * concedida no binário. Permissões são gravadas em tempo de compilação
 * (deno compile --allow-*), então não há como escalar em runtime.
 */
export class SandboxedAgent {
  readonly name: string;
  #check: PermissionChecker;
  #tools = new Map<string, Tool>();

  constructor(name: string, check: PermissionChecker) {
    this.name = name;
    this.#check = check;
  }

  use<I, O>(tool: Tool<I, O>): this {
    this.#tools.set(tool.name, tool as unknown as Tool);
    return this;
  }

  list(): { name: string; permission: Permission; description: string }[] {
    return [...this.#tools.values()].map((tool) => ({
      name: tool.name,
      permission: tool.permission,
      description: tool.description,
    }));
  }

  async run<I = unknown>(name: string, input: I): Promise<ToolResult> {
    const tool = this.#tools.get(name);
    if (!tool) {
      return {
        ok: false,
        tool: name,
        blocked: false,
        error: `ferramenta desconhecida: ${name}`,
      };
    }
    if (!(await this.#check(tool.permission))) {
      return {
        ok: false,
        tool: name,
        blocked: true,
        error: `permissão '${tool.permission}' não concedida`,
      };
    }
    try {
      return { ok: true, tool: name, output: await tool.run(input) };
    } catch (error) {
      return {
        ok: false,
        tool: name,
        blocked: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
