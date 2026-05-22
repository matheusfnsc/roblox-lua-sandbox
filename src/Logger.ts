import { COLORS, CONFIG } from './config';

export type LogLevel = 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR' | 'DEBUG';

export interface LogRecord {
    timestamp: Date;
    level: LogLevel;
    message: string;
}

export class Logger {
    private logHistory: LogRecord[] = [];
    private readonly maxHistorySize = 200;

    private shouldUseColor(): boolean {
        return CONFIG.COLOR_OUTPUT && Boolean(process.stdout.isTTY);
    }

    private getColorCode(level: LogLevel): string {
        const colors: Record<LogLevel, string> = {
            INFO: COLORS.CYAN,
            SUCCESS: COLORS.GREEN,
            WARN: COLORS.YELLOW,
            ERROR: COLORS.RED,
            DEBUG: COLORS.MAGENTA
        };

        return this.shouldUseColor() ? colors[level] : '';
    }

    private getPrefix(level: LogLevel): string {
        const prefixes: Record<LogLevel, string> = {
            INFO: 'info',
            SUCCESS: 'ok',
            WARN: 'warn',
            ERROR: 'error',
            DEBUG: 'debug'
        };

        return prefixes[level];
    }

    log(message: string, level: LogLevel = 'INFO'): void {
        if (level === 'DEBUG' && !CONFIG.SHOW_DEBUG_LOGS) {
            return;
        }

        const timestamp = new Date();
        const color = this.getColorCode(level);
        const reset = this.shouldUseColor() ? COLORS.RESET : '';
        const prefix = this.getPrefix(level).padEnd(5);
        const timeStr = timestamp.toLocaleTimeString();

        console.log(`${color}[${timeStr}] ${prefix} ${message}${reset}`);

        this.logHistory.push({ timestamp, level, message });
        if (this.logHistory.length > this.maxHistorySize) {
            this.logHistory.shift();
        }
    }

    info(message: string): void { this.log(message, 'INFO'); }
    success(message: string): void { this.log(message, 'SUCCESS'); }
    warn(message: string): void { this.log(message, 'WARN'); }
    error(message: string): void { this.log(message, 'ERROR'); }
    debug(message: string): void { this.log(message, 'DEBUG'); }

    getHistory(): LogRecord[] {
        return [...this.logHistory];
    }

    clearHistory(): void {
        this.logHistory = [];
    }
}

export const logger = new Logger();
