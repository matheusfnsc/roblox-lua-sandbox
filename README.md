# Roblox Lua Sandbox

Sandbox local em TypeScript/Node.js para validar e simular scripts Lua/Luau usados em experiencias Roblox proprias.

Este projeto nao injeta codigo, nao contorna anti-cheat e nao controla o cliente Roblox. A deteccao do processo Roblox e apenas informativa; a execucao acontece em uma VM Lua local e isolada.

## O que melhorou

- Aplicativo desktop com Electron, editor Lua, exemplos, historico e painel de saida.
- VM Lua real com `fengari`, sem interpretacao por regex.
- Ambiente novo a cada execucao, evitando vazamento de estado entre scripts.
- Remocao de globais perigosas como `io`, `os`, `debug`, `require`, `loadfile` e `dofile`.
- Timeout, limite de instrucoes, limite de linhas e limite de caracteres de saida.
- API Roblox simulada: `game`, `workspace`, `Players`, `RunService`, `Instance`, `Vector3`, `CFrame`, `Enum` e `task`.
- Historico com hash, tamanho, duracao, status, retorno e saida.
- CLI mantido como modo alternativo em `npm run cli`.
- Configuracao do VS Code corrigida para Node/npm.
- Testes automatizados cobrindo Lua real, erros de sintaxe, API simulada e loops infinitos.

## Comandos

```bash
npm install
npm start      # abre a janela desktop
npm run cli    # modo terminal antigo
npm run build
npm test
npm run check
```

## Interface Desktop

- Sidebar para abrir/salvar arquivos, carregar exemplos e acompanhar historico.
- Editor central para escrever Lua.
- Painel de saida com prints, warnings, retornos, erros e metricas.
- Status do Roblox apenas informativo; a execucao continua local no sandbox.

## Exemplos

```lua
local players = game:GetService("Players"):GetPlayers()
print("Total de players: " .. #players)

for i, player in ipairs(players) do
    print(i .. ". " .. player.Name .. " / " .. player.UserId)
end
```

```lua
local part = Instance.new("Part")
part.Name = "GeneratedPart"
part.Position = Vector3.new(10, 5, 2)
print(part.Position.X .. ", " .. part.Position.Y .. ", " .. part.Position.Z)
```

## Estrutura

```text
src/
  electron-main.ts    Janela Electron e IPC
  preload.ts          API segura exposta ao renderer
  main.ts             CLI
  ScriptExecutor.ts   Orquestracao, historico e exibicao
  LuaInterpreter.ts   VM Lua, validacao e limites
  RobloxSandbox.ts    API Roblox simulada
  ProcessManager.ts   Deteccao informativa do processo Roblox
  ScriptHistory.ts    Historico de execucoes
  Logger.ts           Logs
  UIFormatter.ts      Layout do terminal
  config.ts           Limites e configuracao
app/
  index.html          Interface desktop
  styles.css          Design da janela
  renderer.js         Interacoes da UI
tests/
  LuaInterpreter.test.ts
examples/
  simple.lua
  get_players.lua
  workspace.lua
legacy-csharp/
  prototipo C#/MoonSharp arquivado, fora do fluxo principal
```

## Configuracao

Edite `src/config.ts` para ajustar:

```ts
SCRIPT_TIMEOUT_MS: 5000,
INSTRUCTION_BUDGET: 350000,
MAX_OUTPUT_LINES: 500,
MAX_OUTPUT_LENGTH: 20000,
MAX_HISTORY_RECORDS: 100
```

## Limites conhecidos

- O motor e Lua 5.3 via `fengari`, nao um runtime Luau completo.
- APIs Roblox sao simuladas e servem para validar fluxo/logica localmente.
- Eventos como `task.spawn` e `Signal:Connect` sao registrados no sandbox, mas nao agendam execucao real.
