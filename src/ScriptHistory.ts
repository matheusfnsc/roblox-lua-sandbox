import { createHash } from 'crypto';
import { CONFIG } from './config';

export interface ExecutionRecord {
    id: string;
    scriptPreview: string;
    scriptHash: string;
    scriptSize: number;
    timestamp: Date;
    duration: number;
    success: boolean;
    output: string[];
    returnValues: string[];
    error?: string;
}

export interface ExecutionStats {
    total: number;
    successful: number;
    failed: number;
    successRate: number;
    averageDuration: number;
    lastRunAt?: Date;
}

export class ScriptHistory {
    private records: ExecutionRecord[] = [];
    private cache: Map<string, ExecutionRecord> = new Map();
    private sequence = 0;

    addRecord(
        script: string,
        duration: number,
        success: boolean,
        output: string[] = [],
        returnValues: string[] = [],
        error?: string
    ): string {
        const id = `${Date.now()}-${++this.sequence}`;
        const record: ExecutionRecord = {
            id,
            scriptPreview: this.createPreview(script),
            scriptHash: createHash('sha256').update(script).digest('hex').slice(0, 12),
            scriptSize: script.length,
            timestamp: new Date(),
            duration,
            success,
            output: output.slice(0, 20),
            returnValues: returnValues.slice(0, 10),
            error: error?.substring(0, 500)
        };

        this.records.push(record);
        this.cache.set(id, record);

        while (this.records.length > CONFIG.MAX_HISTORY_RECORDS) {
            const removed = this.records.shift();
            if (removed) {
                this.cache.delete(removed.id);
            }
        }

        return id;
    }

    getRecords(limit?: number): ExecutionRecord[] {
        const records = [...this.records];
        return limit ? records.slice(-limit) : records;
    }

    getRecord(id: string): ExecutionRecord | undefined {
        return this.cache.get(id);
    }

    getSuccessRate(): number {
        if (this.records.length === 0) {
            return 0;
        }

        const successful = this.records.filter(record => record.success).length;
        return Math.round((successful / this.records.length) * 100);
    }

    getStats(): ExecutionStats {
        const total = this.records.length;
        const successful = this.records.filter(record => record.success).length;
        const avgDuration = total > 0
            ? this.records.reduce((sum, record) => sum + record.duration, 0) / total
            : 0;

        return {
            total,
            successful,
            failed: total - successful,
            successRate: this.getSuccessRate(),
            averageDuration: Math.round(avgDuration * 100) / 100,
            lastRunAt: this.records.length > 0 ? this.records[this.records.length - 1].timestamp : undefined
        };
    }

    clear(): void {
        this.records = [];
        this.cache.clear();
    }

    private createPreview(script: string): string {
        return script
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 160);
    }
}
