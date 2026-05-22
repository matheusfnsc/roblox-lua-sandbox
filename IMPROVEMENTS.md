# Melhorias Implementadas

## Backend

- Execucao real de Lua 5.3 usando `fengari`.
- Estado isolado por execucao.
- Sandbox com globais perigosas removidas.
- API Roblox simulada em modulo separado.
- Protecao contra loops infinitos por hook de instrucoes.
- Limites configuraveis em `src/config.ts`.
- Retorno estruturado de sucesso, erro, saida, retornos e tempo.

## Desktop

- Janela Electron com layout de ferramenta real.
- Editor Lua com suporte a tabulacao.
- Abertura e salvamento de arquivos `.lua`.
- Lista de exemplos integrada.
- Historico visual das execucoes.
- Painel de saida separado com metricas.
- IPC isolado via preload, sem acesso direto do renderer ao Node.

## CLI

- Menu mais direto.
- Validacao de sintaxe sem executar.
- Snippets mais representativos.
- Historico com tabela compacta.
- Info do ambiente explicando que a execucao e local.

## Projeto

- `package.json` renomeado para `roblox-lua-sandbox`.
- Scripts `build`, `test`, `check`, `clean` e `dev`.
- VS Code configurado para Node/npm.
- `package-lock.json` mantido no projeto.
- Testes automatizados adicionados.

## Seguranca e escopo

O projeto foi mantido como sandbox legitimo. Nao ha injecao, bypass, alteracao de memoria, controle do cliente Roblox ou execucao dentro de jogos de terceiros.
