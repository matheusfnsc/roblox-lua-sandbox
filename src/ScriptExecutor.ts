import { CONFIG } from './config';
import { LuaExecutionResult, LuaInterpreter, LuaValidationResult } from './LuaInterpreter';
import { logger } from './Logger';
import { ProcessManager } from './ProcessManager';
import { ScriptHistory } from './ScriptHistory';
import { UIFormatter } from './UIFormatter';

export class ScriptExecutor {
    private readonly luaInterpreter: LuaInterpreter;
    private readonly processManager: ProcessManager;
    private readonly scriptHistory: ScriptHistory;
    private isReady = false;

    constructor() {
        this.luaInterpreter = new LuaInterpreter();
        this.processManager = new ProcessManager();
        this.scriptHistory = new ScriptHistory();
    }

    async attachToRoblox(): Promise<boolean> {
        return this.detectRobloxProcess();
    }

    async detectRobloxProcess(): Promise<boolean> {
        try {
            const process = await this.processManager.findRobloxProcess();
            this.isReady = process !== null;
            return this.isReady;
        } catch (error) {
            logger.debug(`Erro ao detectar Roblox: ${error}`);
            this.isReady = false;
            return false;
        }
    }

    validateScript(scriptContent: string): LuaValidationResult {
        return this.luaInterpreter.validateSyntax(scriptContent);
    }

    async executeScript(scriptContent: string): Promise<LuaExecutionResult> {
        return this.executeScriptSync(scriptContent);
    }

    executeScriptSync(scriptContent: string): LuaExecutionResult {
        const startTime = performance.now();

        UIFormatter.section('EXECUCAO LUA');
        logger.info(`Tamanho: ${scriptContent.length} caracteres`);
        logger.info(`Sandbox: timeout ${CONFIG.SCRIPT_TIMEOUT_MS}ms, limite ${CONFIG.INSTRUCTION_BUDGET} instrucoes`);
        logger.info('Validando sintaxe...');

        const validation = this.validateScript(scriptContent);
        if (!validation.valid) {
            const duration = performance.now() - startTime;
            this.scriptHistory.addRecord(scriptContent, duration, false, [], [], validation.error);
            logger.error(`Sintaxe invalida: ${validation.error}`);
            UIFormatter.endSection();

            return {
                success: false,
                status: scriptContent.trim() ? 'syntax_error' : 'rejected',
                output: [],
                returnValues: [],
                durationMs: duration,
                executionCount: this.luaInterpreter.getExecutionCount(),
                instructions: 0,
                error: validation.error
            };
        }

        logger.success('Sintaxe valida');
        logger.info('Executando no sandbox...');

        const result = this.luaInterpreter.execute(scriptContent);
        const duration = performance.now() - startTime;
        const outputLines = result.output.map(event => `[${event.level}] ${event.message}`);

        this.scriptHistory.addRecord(
            scriptContent,
            duration,
            result.success,
            outputLines,
            result.returnValues,
            result.error
        );

        this.displayExecutionResult(result);
        UIFormatter.endSection();

        return result;
    }

    displayProcessInfo(): void {
        UIFormatter.section('AMBIENTE');

        const info = this.processManager.getProcessInfo();
        if (info) {
            logger.info(`Roblox detectado: ${info.name}`);
            logger.info(`PID: ${info.pid}`);
            logger.info(`Status: ${info.status ? 'ativo' : 'inativo'}`);
        } else {
            logger.warn('Roblox nao detectado. O sandbox continua funcionando localmente.');
        }

        logger.info(`Backend: ${CONFIG.APP_NAME} v${CONFIG.VERSION}`);
        logger.info(`Modo: sandbox local com API Roblox simulada`);
        logger.info(`Cliente Roblox: somente deteccao de processo; sem injecao ou controle do cliente`);
        logger.info(`Executor pronto: ${this.isReady ? 'sim' : 'modo sandbox'}`);

        UIFormatter.endSection();
    }

    showHistory(): void {
        UIFormatter.section('HISTORICO');

        const stats = this.scriptHistory.getStats();
        const records = this.scriptHistory.getRecords(10).reverse();

        logger.info(`Total: ${stats.total}`);
        logger.success(`Sucesso: ${stats.successful}`);
        logger.warn(`Falhas: ${stats.failed}`);
        logger.info(`Taxa de sucesso: ${stats.successRate}%`);
        logger.info(`Tempo medio: ${stats.averageDuration}ms`);

        if (records.length > 0) {
            UIFormatter.space(1);
            UIFormatter.table([
                ['#', 'Status', 'Duracao', 'Bytes', 'Hash', 'Hora'],
                ...records.map((record, index) => [
                    String(index + 1),
                    record.success ? 'OK' : 'FAIL',
                    `${record.duration.toFixed(1)}ms`,
                    String(record.scriptSize),
                    record.scriptHash,
                    record.timestamp.toLocaleTimeString()
                ])
            ]);
        } else {
            logger.warn('Nenhuma execucao registrada ainda');
        }

        UIFormatter.endSection();
    }

    clearHistory(): void {
        this.scriptHistory.clear();
    }

    getReadyStatus(): boolean {
        return this.isReady;
    }

    private displayExecutionResult(result: LuaExecutionResult): void {
        if (result.output.length > 0) {
            UIFormatter.space(1);
            logger.info('Saida:');
            for (const event of result.output) {
                if (event.level === 'warn') {
                    logger.warn(event.message);
                } else if (event.level === 'api') {
                    logger.debug(event.message);
                } else {
                    logger.info(event.message);
                }
            }
        }

        if (result.returnValues.length > 0) {
            UIFormatter.space(1);
            logger.info(`Retorno: ${result.returnValues.join(', ')}`);
        }

        UIFormatter.space(1);
        if (result.success) {
            logger.success(`Executado em ${result.durationMs.toFixed(2)}ms (${result.instructions} instrucoes amostradas)`);
        } else {
            logger.error(`Falhou em ${result.durationMs.toFixed(2)}ms: ${result.error}`);
        }
    }
}
