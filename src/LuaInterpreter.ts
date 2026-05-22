import { CONFIG } from './config';
import { RobloxSandbox, SandboxOutputEvent } from './RobloxSandbox';

const fengari = require('fengari');

const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;

export interface LuaValidationResult {
    valid: boolean;
    error?: string;
}

export interface LuaExecutionOptions {
    timeoutMs?: number;
    instructionBudget?: number;
    hookInterval?: number;
    maxOutputLines?: number;
    maxOutputLength?: number;
    scriptName?: string;
}

export interface LuaExecutionResult {
    success: boolean;
    status: 'success' | 'syntax_error' | 'runtime_error' | 'rejected';
    output: SandboxOutputEvent[];
    returnValues: string[];
    durationMs: number;
    executionCount: number;
    instructions: number;
    error?: string;
}

export class LuaInterpreter {
    private executionCount = 0;
    private lastOutput: SandboxOutputEvent[] = [];

    validateSyntax(scriptContent: string): LuaValidationResult {
        if (!scriptContent.trim()) {
            return { valid: false, error: 'Script vazio' };
        }

        if (scriptContent.length > CONFIG.MAX_SCRIPT_LENGTH) {
            return {
                valid: false,
                error: `Script excede o limite de ${CONFIG.MAX_SCRIPT_LENGTH} caracteres`
            };
        }

        const L = lauxlib.luaL_newstate();
        if (!L) {
            return { valid: false, error: 'Nao foi possivel criar o estado Lua' };
        }

        try {
            const status = lauxlib.luaL_loadstring(L, to_luastring(scriptContent));
            if (status !== lua.LUA_OK) {
                return { valid: false, error: this.readStackMessage(L) };
            }

            return { valid: true };
        } finally {
            lua.lua_close(L);
        }
    }

    execute(scriptContent: string, options: LuaExecutionOptions = {}): LuaExecutionResult {
        this.executionCount++;
        this.lastOutput = [];

        const start = performance.now();
        const baseResult = {
            output: this.lastOutput,
            returnValues: [],
            executionCount: this.executionCount,
            instructions: 0
        };

        const validation = this.validateSyntax(scriptContent);
        if (!validation.valid) {
            return {
                ...baseResult,
                success: false,
                status: scriptContent.trim() ? 'syntax_error' : 'rejected',
                durationMs: performance.now() - start,
                error: validation.error
            };
        }

        const L = lauxlib.luaL_newstate();
        if (!L) {
            return {
                ...baseResult,
                success: false,
                status: 'runtime_error',
                durationMs: performance.now() - start,
                error: 'Nao foi possivel criar o estado Lua'
            };
        }

        const timeoutMs = options.timeoutMs ?? CONFIG.SCRIPT_TIMEOUT_MS;
        const instructionBudget = options.instructionBudget ?? CONFIG.INSTRUCTION_BUDGET;
        const hookInterval = options.hookInterval ?? CONFIG.HOOK_INTERVAL;
        let instructions = 0;

        try {
            this.initializeState(L, options);
            this.installExecutionHook(L, start, timeoutMs, instructionBudget, hookInterval, () => {
                instructions += hookInterval;
                return instructions;
            });

            const loadStatus = lauxlib.luaL_loadstring(L, to_luastring(scriptContent));
            if (loadStatus !== lua.LUA_OK) {
                return {
                    ...baseResult,
                    success: false,
                    status: 'syntax_error',
                    durationMs: performance.now() - start,
                    instructions,
                    error: this.readStackMessage(L)
                };
            }

            const callStatus = lua.lua_pcall(L, 0, lua.LUA_MULTRET, 0);
            if (callStatus !== lua.LUA_OK) {
                return {
                    ...baseResult,
                    success: false,
                    status: 'runtime_error',
                    durationMs: performance.now() - start,
                    instructions,
                    error: this.readStackMessage(L)
                };
            }

            const returnValues = this.readReturnValues(L);
            return {
                ...baseResult,
                success: true,
                status: 'success',
                returnValues,
                durationMs: performance.now() - start,
                instructions
            };
        } catch (error) {
            return {
                ...baseResult,
                success: false,
                status: 'runtime_error',
                durationMs: performance.now() - start,
                instructions,
                error: error instanceof Error ? error.message : String(error)
            };
        } finally {
            lua.lua_sethook(L, null, 0, 0);
            lua.lua_close(L);
        }
    }

    getLastOutput(): SandboxOutputEvent[] {
        return [...this.lastOutput];
    }

    getExecutionCount(): number {
        return this.executionCount;
    }

    private initializeState(L: unknown, options: LuaExecutionOptions): void {
        lualib.luaL_openlibs(L);
        this.removeUnsafeGlobals(L);

        const sandbox = new RobloxSandbox({
            maxOutputLines: options.maxOutputLines ?? CONFIG.MAX_OUTPUT_LINES,
            maxOutputLength: options.maxOutputLength ?? CONFIG.MAX_OUTPUT_LENGTH,
            onOutput: event => this.lastOutput.push(event)
        });

        sandbox.install(L);
    }

    private removeUnsafeGlobals(L: unknown): void {
        const unsafeGlobals = [
            'debug',
            'dofile',
            'io',
            'load',
            'loadfile',
            'os',
            'package',
            'require'
        ];

        for (const globalName of unsafeGlobals) {
            lua.lua_pushnil(L);
            lua.lua_setglobal(L, to_luastring(globalName));
        }
    }

    private installExecutionHook(
        L: unknown,
        start: number,
        timeoutMs: number,
        instructionBudget: number,
        hookInterval: number,
        incrementInstructions: () => number
    ): void {
        lua.lua_sethook(L, (state: unknown) => {
            const instructions = incrementInstructions();
            const elapsed = performance.now() - start;

            if (instructions > instructionBudget) {
                this.raiseLuaError(state, `Execucao interrompida: limite de instrucoes excedido (${instructionBudget})`);
            }

            if (elapsed > timeoutMs) {
                this.raiseLuaError(state, `Execucao interrompida: timeout de ${timeoutMs}ms excedido`);
            }
        }, lua.LUA_MASKCOUNT, hookInterval);
    }

    private readReturnValues(L: unknown): string[] {
        const top = lua.lua_gettop(L);
        const values: string[] = [];

        for (let index = 1; index <= top; index++) {
            values.push(this.toDisplayString(L, index));
        }

        return values;
    }

    private readStackMessage(L: unknown): string {
        const top = lua.lua_gettop(L);
        if (top < 1) {
            return 'Erro Lua desconhecido';
        }

        return this.toDisplayString(L, -1);
    }

    private toDisplayString(L: unknown, index: number): string {
        const luaString = lauxlib.luaL_tolstring(L, index);
        const value = to_jsstring(luaString);
        lua.lua_pop(L, 1);
        return value;
    }

    private raiseLuaError(L: unknown, message: string): never {
        lua.lua_pushliteral(L, message);
        lua.lua_error(L);
        throw new Error(message);
    }
}
