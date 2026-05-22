import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { CONFIG } from './config';
import { logger } from './Logger';
import { ScriptExecutor } from './ScriptExecutor';
import { UIFormatter } from './UIFormatter';

const executor = new ScriptExecutor();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${UIFormatter.colors.CYAN}> ${UIFormatter.colors.RESET}`
});

let inputClosed = false;
rl.on('close', () => {
    inputClosed = true;
});

class InputClosedError extends Error {
    constructor() {
        super('Entrada encerrada');
    }
}

function question(prompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
        if (inputClosed) {
            reject(new InputClosedError());
            return;
        }

        const handleClose = () => reject(new InputClosedError());

        try {
            rl.once('close', handleClose);
            rl.question(prompt, answer => {
                rl.off('close', handleClose);
                resolve(answer);
            });
        } catch (error) {
            rl.off('close', handleClose);
            reject(new InputClosedError());
        }
    });
}

async function main(): Promise<void> {
    UIFormatter.header(`${CONFIG.APP_NAME} v${CONFIG.VERSION}`);
    logger.info('Inicializando backend...');

    const detected = await executor.detectRobloxProcess();
    if (detected) {
        logger.success('Roblox detectado. Execucao continua isolada no sandbox local.');
    } else {
        logger.warn('Roblox nao detectado. Modo sandbox local ativado.');
    }

    await runInteractiveMode();
}

async function runInteractiveMode(): Promise<void> {
    let running = true;

    while (running) {
        UIFormatter.section('MENU PRINCIPAL');
        UIFormatter.menuItem('1', 'Executar script Lua de arquivo', 'carrega um .lua local');
        UIFormatter.menuItem('2', 'Digitar script no console', 'entrada multilinha');
        UIFormatter.menuItem('3', 'Quick snippets', 'exemplos prontos');
        UIFormatter.menuItem('4', 'Validar sintaxe', 'checa sem executar');
        UIFormatter.menuItem('5', 'Info do ambiente', 'processo e sandbox');
        UIFormatter.menuItem('6', 'Historico', 'ultimas execucoes');
        UIFormatter.menuItem('7', 'Sair', 'fecha a aplicacao');
        UIFormatter.endSection();

        let choice: string;
        try {
            choice = await question('Escolha uma opcao: ');
        } catch (error) {
            if (error instanceof InputClosedError) {
                logger.info('Entrada encerrada. Fechando aplicacao.');
                break;
            }
            throw error;
        }

        try {
            switch (choice.trim()) {
                case '1':
                    await executeFromFile();
                    break;
                case '2':
                    await executeFromConsole();
                    break;
                case '3':
                    await executeQuickSnippet();
                    break;
                case '4':
                    await validateFromConsole();
                    break;
                case '5':
                    await executor.detectRobloxProcess();
                    executor.displayProcessInfo();
                    break;
                case '6':
                    executor.showHistory();
                    break;
                case '7':
                    logger.success('Ate logo.');
                    running = false;
                    break;
                default:
                    logger.warn('Opcao invalida. Digite 1-7.');
            }
        } catch (error) {
            logger.error(`Erro: ${error instanceof Error ? error.message : String(error)}`);
        }

        if (running) {
            UIFormatter.space(1);
        }
    }

    if (!inputClosed) {
        rl.close();
    }
}

async function executeFromFile(): Promise<void> {
    UIFormatter.section('CARREGAR SCRIPT');
    const filePath = await question('Caminho do arquivo: ');
    const resolvedPath = normalizeFilePath(filePath);

    if (!resolvedPath) {
        logger.warn('Operacao cancelada');
        UIFormatter.endSection();
        return;
    }

    if (!existsSync(resolvedPath)) {
        logger.error(`Arquivo nao encontrado: ${resolvedPath}`);
        UIFormatter.endSection();
        return;
    }

    const scriptContent = readFileSync(resolvedPath, 'utf-8');
    logger.info(`Arquivo: ${resolvedPath}`);
    logger.info(`Bytes: ${Buffer.byteLength(scriptContent, 'utf-8')}`);
    UIFormatter.endSection();

    await executor.executeScript(scriptContent);
}

async function executeFromConsole(): Promise<void> {
    const scriptContent = await readMultilineScript('EDITOR DE SCRIPT');

    if (scriptContent.trim()) {
        await executor.executeScript(scriptContent);
    } else {
        logger.warn('Script vazio');
    }
}

async function validateFromConsole(): Promise<void> {
    const scriptContent = await readMultilineScript('VALIDAR SCRIPT');
    const result = executor.validateScript(scriptContent);

    if (result.valid) {
        logger.success('Sintaxe valida');
    } else {
        logger.error(`Sintaxe invalida: ${result.error}`);
    }
}

async function readMultilineScript(title: string): Promise<string> {
    UIFormatter.section(title);
    logger.info('Digite o script Lua. Use END sozinho em uma linha para finalizar.');
    UIFormatter.space(1);

    const lines: string[] = [];

    while (true) {
        let line: string;
        try {
            line = await question('lua> ');
        } catch (error) {
            if (error instanceof InputClosedError) {
                break;
            }
            throw error;
        }
        if (line.trim() === 'END') {
            break;
        }
        lines.push(line);
    }

    UIFormatter.endSection();
    return lines.join('\n');
}

async function executeQuickSnippet(): Promise<void> {
    UIFormatter.section('QUICK SNIPPETS');
    UIFormatter.menuItem('1', 'Hello World');
    UIFormatter.menuItem('2', 'Listar Players');
    UIFormatter.menuItem('3', 'Info do Workspace');
    UIFormatter.menuItem('4', 'Criar Part simulada');
    UIFormatter.menuItem('5', 'Teste de limite de loop');
    UIFormatter.menuItem('6', 'Voltar');
    UIFormatter.endSection();

    const choice = await question('Escolha: ');
    const snippet = snippets[choice.trim()];

    if (!snippet) {
        return;
    }

    await executor.executeScript(snippet);
}

function normalizeFilePath(filePath: string): string | null {
    const cleaned = filePath.trim().replace(/^["']|["']$/g, '');
    if (!cleaned) {
        return null;
    }

    return path.resolve(cleaned);
}

const snippets: Record<string, string> = {
    '1': `print("Hello from Roblox Lua Sandbox")
warn("Aviso de exemplo")`,
    '2': `local players = game:GetService("Players"):GetPlayers()
print("Total de players: " .. #players)
for i, player in ipairs(players) do
    print(i .. ". " .. player.Name .. " / " .. player.UserId)
end`,
    '3': `local workspace = game:GetService("Workspace")
local children = workspace:GetChildren()
print("Objetos no workspace: " .. #children)
for i, item in ipairs(children) do
    print(i .. ". " .. item.Name .. " [" .. item.ClassName .. "]")
end`,
    '4': `local part = Instance.new("Part")
part.Name = "GeneratedPart"
part.Position = Vector3.new(10, 5, 2)
print(part.Name)
print(part.Position.X .. ", " .. part.Position.Y .. ", " .. part.Position.Z)`,
    '5': `while true do
end`
};

main().catch(error => {
    logger.error(`Erro fatal: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
});
