# 🧪 deno-agent-sandbox

> Exemplo de agente em Deno com permissões de compilação mínimas e checagem de escopo por ferramenta.

Junção do `ai-agents-factory` (agentes com ferramentas) com `deno compile`. Cada ferramenta declara a permissão necessária; quando aplicável, também fornece o recurso solicitado (host, caminho ou variável de ambiente). O checker consulta o estado real do binário antes da chamada.

## Como funciona

```ts
import { createSandboxAgent, denoPermissionChecker } from "./mod.ts";

const agent = createSandboxAgent(denoPermissionChecker);
const ok = await agent.run("http_get", "https://example.com");
// Em um binário compilado com --allow-net=example.com:443, só esse host/porta passa.
const blocked = await agent.run("read_file", "./README.md");
```

- `Tool` declara `permission: "net" | "read" | "write" | "run" | "env"` e pode declarar `resource(input)` para restringir host, caminho, comando ou variável.
- `denoPermissionChecker` consulta `Deno.permissions.query` com o recurso específico; erro de descritor/entrada nega o acesso.
- `PermissionChecker` continua aceitando checkers antigos que recebem só a permissão. `staticChecker` também ignora o recurso de propósito para testes; não use como controle de segurança em produção.
- `http_get` aceita apenas URL HTTPS sem credenciais e não segue redirects. `read_file`, `list_dir`, `write_file` e `env_get` validam as entradas e reportam erro controlado.
- `createSandboxAgent(checker)` monta ferramentas de demonstração; uma ferramenta não registrada resulta em `ferramenta desconhecida`, não em bloqueio de permissão.

## Variantes compiladas

| Binário | Permissões gravadas | Escopo demonstrado |
|---|---|---|
| `net-agent` | `--allow-net=example.com:443` | Apenas `https://example.com:443`; outro host é negado |
| `read-agent` | `--allow-read=./sandbox-data` | Apenas o diretório `sandbox-data/`, incluindo `example.txt` |
| `locked-agent` | Nenhuma | Rede, arquivos e ambiente negados |

O `net-agent` testa `example.com` e uma URL em outro host. O `read-agent` lê o arquivo de exemplo e tenta ler/listar fora do diretório permitido. As compilações não concedem escrita nem acesso ao ambiente.

## Rodando

```bash
deno task demo       # executa a fonte sem permissões concedidas por padrão
deno task compile    # gera dist/net-agent, dist/read-agent, dist/locked-agent
deno task sandbox    # verifica os escopos efetivos dos 3 binários
deno task test       # testes unitários, sem rede
```

> Rode os binários a partir da raiz do projeto: `./sandbox-data` é um caminho relativo, resolvido em relação ao diretório de trabalho do processo. Em implantação, prefira compilar com caminhos absolutos, cuidadosamente escolhidos para o ambiente de execução.

Saída típica do `locked-agent`:

```
tool=http_get   permission=net   status=BLOQUEADO detail=permissão 'net' não concedida para o recurso 'example.com:443'
tool=read_file  permission=read  status=BLOQUEADO detail=permissão 'read' não concedida para o recurso './sandbox-data/example.txt'
```

## Limites de segurança importantes

- Permissões de Deno são limites de capacidade do processo, não isolamento entre ferramentas. Código de ferramenta não confiável executa no mesmo processo e pode tentar usar diretamente qualquer API concedida ao binário. Não carregue ferramentas/plugins arbitrários; revise e confie no código e nas dependências.
- Evite symlinks não confiáveis em `sandbox-data` e em diretórios pais. Restrições de caminho não substituem uma política contra symlinks, alterações concorrentes ou outros riscos do sistema de arquivos.
- O `PermissionChecker` da aplicação é uma defesa adicional e pode ser ignorado por código que não passe por `SandboxedAgent`. A garantia principal vem das permissões mínimas de Deno no binário.
- Não compile com permissões amplas (`--allow-all`, `-A`, `--allow-net` sem escopo ou leitura/escrita sem caminhos) para executar ferramentas não confiáveis. O demo deliberadamente não concede essas permissões.

## CI

A cada push o GitHub Actions roda `deno check`, os testes, compila as 3 variantes e executa `scripts/verify_sandbox.sh`, que falha se os escopos de rede e leitura saírem dos limites esperados.

## Estrutura

- `src/agent.ts` — núcleo do agente e checagem de escopo
- `src/permissions.ts` — checker real (Deno) e estático (testes)
- `src/tools.ts` — ferramentas de exemplo com validação de entrada
- `bin/agent.ts` — CLI que sonda as ferramentas e os limites
- `sandbox-data/` — arquivo de leitura liberada na variante `read-agent`
- `tests/` — testes com `Deno.test`
- `scripts/verify_sandbox.sh` — verificação dos binários

## Licença

MIT — veja [LICENSE](LICENSE).

---
Desenvolvido por [bkzoka](https://github.com/bkzoka) ☁️
