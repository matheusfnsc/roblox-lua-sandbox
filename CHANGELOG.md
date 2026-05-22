# Changelog

## 3.1.0

- Adicionado aplicativo desktop com Electron.
- Criada UI em `app/` com editor, exemplos, historico, status e painel de saida.
- Adicionado `src/electron-main.ts` com IPC para executar, validar, abrir e salvar scripts.
- Adicionado `src/preload.ts` para expor uma API segura ao renderer.
- `npm start` agora abre a janela; o CLI ficou em `npm run cli`.
- VS Code agora tem launch para Desktop App e CLI.

## 3.0.0

- Substituido o executor baseado em regex por VM Lua real com `fengari`.
- Adicionado `RobloxSandbox.ts` com API Roblox simulada.
- Adicionados limites de timeout, instrucoes e saida.
- Historico agora registra hash, tamanho, saida, retorno e duracao.
- CLI reorganizado com validacao de sintaxe e snippets melhores.
- VS Code atualizado para fluxo Node/npm.
- Adicionados testes com `node:test`.
- Documentacao reescrita para deixar claro o uso como sandbox local.

## 2.0.0

- CLI com menu interativo.
- Historico em memoria.
- Logger e formatacao de terminal.
- Deteccao informativa de processo Roblox.

## 1.0.0

- Prototipo inicial.
