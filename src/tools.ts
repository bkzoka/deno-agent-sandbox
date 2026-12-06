import type { Tool } from "./agent.ts";

export const httpGet: Tool<string, { status: number; body: string }> = {
  name: "http_get",
  description: "Faz um GET HTTP e retorna status e início do corpo.",
  permission: "net",
  async run(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = (await response.text()).slice(0, 120).replace(/\s+/g, " ").trim();
    return { status: response.status, body };
  },
};

export const readFile: Tool<string, string> = {
  name: "read_file",
  description: "Lê um arquivo de texto do disco.",
  permission: "read",
  async run(path) {
    return await Deno.readTextFile(path);
  },
};

export const listDir: Tool<string, string[]> = {
  name: "list_dir",
  description: "Lista as entradas de um diretório.",
  permission: "read",
  async run(path) {
    const entries: string[] = [];
    for await (const entry of Deno.readDir(path)) entries.push(entry.name);
    return entries.sort();
  },
};

export const writeFile: Tool<{ path: string; content: string }, string> = {
  name: "write_file",
  description: "Escreve conteúdo em um arquivo.",
  permission: "write",
  async run({ path, content }) {
    await Deno.writeTextFile(path, content);
    return `escritos ${content.length} bytes em ${path}`;
  },
};

export const readEnv: Tool<string, string | null> = {
  name: "env_get",
  description: "Lê uma variável de ambiente.",
  permission: "env",
  run(name) {
    return Deno.env.get(name) ?? null;
  },
};
