import type { Tool } from "./agent.ts";

function httpsUrl(input: unknown): URL {
  if (typeof input !== "string" || input.trim() === "") {
    throw new TypeError("URL deve ser uma string não vazia");
  }
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new TypeError("URL inválida");
  }
  if (url.protocol !== "https:") {
    throw new TypeError("somente URLs HTTPS são permitidas");
  }
  if (url.username || url.password) {
    throw new TypeError("URL com credenciais não é permitida");
  }
  return url;
}

function checkedPath(path: unknown): string {
  if (typeof path !== "string" || path.length === 0 || path.includes("\0")) {
    throw new TypeError("caminho inválido");
  }
  return path;
}

function checkedEnvName(name: unknown): string {
  if (typeof name !== "string" || name.length === 0 || /[=\0]/.test(name)) {
    throw new TypeError("nome de variável de ambiente inválido");
  }
  return name;
}

export const httpGet: Tool<string, { status: number; body: string }> = {
  name: "http_get",
  description: "Faz um GET HTTPS sem seguir redirecionamentos.",
  permission: "net",
  resource(input) {
    const url = httpsUrl(input);
    return `${url.hostname}:${url.port || "443"}`;
  },
  async run(input) {
    const url = httpsUrl(input);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    const body = (await response.text()).slice(0, 120).replace(/\s+/g, " ").trim();
    return { status: response.status, body };
  },
};

export const readFile: Tool<string, string> = {
  name: "read_file",
  description: "Lê um arquivo de texto do disco.",
  permission: "read",
  resource: checkedPath,
  async run(path) {
    return await Deno.readTextFile(checkedPath(path));
  },
};

export const listDir: Tool<string, string[]> = {
  name: "list_dir",
  description: "Lista as entradas de um diretório.",
  permission: "read",
  resource: checkedPath,
  async run(path) {
    const entries: string[] = [];
    for await (const entry of Deno.readDir(checkedPath(path))) entries.push(entry.name);
    return entries.sort();
  },
};

export const writeFile: Tool<{ path: string; content: string }, string> = {
  name: "write_file",
  description: "Escreve conteúdo em um arquivo.",
  permission: "write",
  resource(input) {
    if (!input || typeof input !== "object") throw new TypeError("entrada inválida");
    return checkedPath((input as { path?: unknown }).path);
  },
  async run(input) {
    if (!input || typeof input !== "object") throw new TypeError("entrada inválida");
    const { path, content } = input;
    const safePath = checkedPath(path);
    if (typeof content !== "string") throw new TypeError("conteúdo deve ser uma string");
    await Deno.writeTextFile(safePath, content);
    return `escritos ${content.length} bytes em ${safePath}`;
  },
};

export const readEnv: Tool<string, string | null> = {
  name: "env_get",
  description: "Lê uma variável de ambiente.",
  permission: "env",
  resource: checkedEnvName,
  run(name) {
    return Deno.env.get(checkedEnvName(name)) ?? null;
  },
};
