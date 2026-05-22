# Quick Start

## Instalar

```bash
npm install
```

## Rodar a janela desktop

```bash
npm start
```

A janela abre com editor, exemplos, historico e saida do script.

## Rodar no terminal

```bash
npm run cli
```

## Validar tudo

```bash
npm run check
```

Esse comando limpa/compila o TypeScript e roda os testes automatizados.

## Exemplo rapido

Carregue `get_players.lua` na lista de exemplos para listar players simulados:

```lua
local players = game:GetService("Players"):GetPlayers()
print("Total de players: " .. #players)
```

## Observacao importante

Este projeto e um sandbox local para scripts de experiencias proprias. Ele nao executa scripts dentro do cliente Roblox, nao injeta DLL, nao altera memoria e nao implementa bypass.
