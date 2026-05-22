import find from 'find-process';
import { CONFIG } from './config';
import { logger } from './Logger';

export interface ProcessInfo {
    pid: number;
    ppid: number;
    name: string;
    status: boolean;
}

export class ProcessManager {
    private robloxProcess: ProcessInfo | null = null;
    private lastCheckTime = 0;

    async findRobloxProcess(): Promise<ProcessInfo | null> {
        const now = Date.now();

        if (this.robloxProcess && now - this.lastCheckTime < CONFIG.PROCESS_CHECK_INTERVAL_MS) {
            return this.robloxProcess;
        }

        this.lastCheckTime = now;

        try {
            logger.debug('Buscando processos Roblox...');

            const results = await Promise.all(
                CONFIG.PROCESS_NAMES.map(async processName => ({
                    processName,
                    matches: await find('name', processName).catch(() => [])
                }))
            );

            for (const result of results) {
                if (result.matches.length > 0) {
                    const proc = result.matches[0];
                    this.robloxProcess = {
                        pid: proc.pid,
                        ppid: proc.ppid,
                        name: proc.name,
                        status: true
                    };
                    logger.debug(`Processo encontrado por ${result.processName}: ${proc.name} (PID: ${proc.pid})`);
                    return this.robloxProcess;
                }
            }
        } catch (error) {
            logger.debug(`Erro ao buscar processo: ${error}`);
        }

        this.robloxProcess = null;
        return null;
    }

    getProcessInfo(): ProcessInfo | null {
        return this.robloxProcess;
    }

    isRobloxRunning(): boolean {
        return this.robloxProcess !== null && this.robloxProcess.status;
    }

    getRobloxPID(): number | null {
        return this.robloxProcess?.pid ?? null;
    }

    async refreshProcessCheck(): Promise<boolean> {
        this.lastCheckTime = 0;
        return (await this.findRobloxProcess()) !== null;
    }
}
