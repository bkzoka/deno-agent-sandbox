# 🧪 deno-agent-sandbox

> Sandboxed AI agents in Deno — permissions are baked into the compiled binary, so each agent only gets the network and filesystem access it needs.

Junção do `ai-agents-factory` (agentes com ferramentas) com o `deno-github-actions` (sandbox via `deno compile`). Cada ferramenta declara a permissão que precisa; o agente só executa se aquela permissão estiver gravada no binário. **Não há prompt nem escalonamento em runtime.**

## Como funciona

```ts
import { createSandboxAgent } from "./mod.ts";
import { staticChecker } from "./mod.ts";

// agente de demonstração (http_get, read_file, list_dir, write_file, env_get)
// com apenas a permissão 'net' concedida
const agent = createSandboxAgent(staticChecker(["net"]));

const ok = await agent.run("http_get", "https://example.com"); // { ok: true, ... }
const blocked = await agent.run("read_file", "./segredo.txt"); // { ok: false, blocked: true, ... }
```

- `Tool` declara `permission: "net" | "read" | "write" | "run" | "env"`.
- `SandboxedAgent.run()` consulta o checker antes de executar e devolve um resultado estruturado (`ok`, `blocked`, `error`) — nunca estoura exceção por falta de permissão.
- `denoPermissionChecker` usa `Deno.permissions.query` (estado real do binário); `staticChecker` serve para testes.
- `createSandboxAgent(checker)` monta o agente de demonstração com as 5 ferramentas registradas; usar `new SandboxedAgent(...).use(tool)` sem registrar a ferramenta faz `run()` devolver `ferramenta desconhecida`, e não um bloqueio de permissão.

## As 3 variantes compiladas

| Binário | Flag de compilação | Rede | Arquivos | Env |
|---|---|---|---|---|
| `net-agent` | `--allow-net` | ✅ | ❌ | ❌ |
| `read-agent` | `--allow-read` | ❌ | ✅ | ❌ |
| `locked-agent` | *(nenhuma)* | ❌ | ❌ | ❌ |

## Rodando

```bash
deno task demo       # executa direto na fonte (sem permissões por padrão)
deno task compile    # gera dist/net-agent, dist/read-agent, dist/locked-agent
deno task sandbox    # comprova o isolamento dos 3 binários
deno task test       # testes do núcleo (sem rede)
```

Saída típica do `locked-agent`:
```
tool=http_get   permission=net   status=BLOQUEADO detail=permissão 'net' não concedida
tool=read_file  permission=read  status=BLOQUEADO detail=permissão 'read' não concedida
tool=list_dir   permission=read  status=BLOQUEADO detail=permissão 'read' não concedida
tool=write_file permission=write status=BLOQUEADO detail=permissão 'write' não concedida
tool=env_get    permission=env   status=BLOQUEADO detail=permissão 'env' não concedida
```

## CI

A cada push o GitHub Actions roda `deno check`, os testes, compila as 3 variantes e executa `scripts/verify_sandbox.sh`, que falha se alguma permissão vazar. O script verifica rede, leitura, listagem de diretório, escrita e ambiente nos 3 binários.

## Estrutura
- `src/agent.ts` — núcleo do agente e checagem de permissão
- `src/permissions.ts` — checker real (Deno) e estático (testes)
- `src/tools.ts` — ferramentas de exemplo (http, read, write, list, env)
- `bin/agent.ts` — CLI que sonda as ferramentas
- `tests/` — testes com `Deno.test`
- `scripts/verify_sandbox.sh` — verificação dos binários

## Licença

MIT — veja [LICENSE](LICENSE).

---
Desenvolvido por [bkzoka](https://github.com/bkzoka) ☁️
