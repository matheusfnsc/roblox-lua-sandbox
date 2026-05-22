const fengari = require('fengari');

const { lua, lauxlib, to_luastring, to_jsstring } = fengari;

export type SandboxOutputLevel = 'print' | 'warn' | 'api';

export interface SandboxOutputEvent {
    level: SandboxOutputLevel;
    message: string;
}

export interface RobloxSandboxOptions {
    maxOutputLines: number;
    maxOutputLength: number;
    onOutput: (event: SandboxOutputEvent) => void;
}

type LuaNativeHandler = (args: unknown[], L: unknown) => LuaPushable[];

interface LuaFunctionValue {
    kind: 'function';
    handler: LuaNativeHandler;
}

interface LuaTableValue {
    kind: 'table';
    fields: Record<string, LuaPushable>;
    displayName?: string;
}

interface LuaArrayValue {
    kind: 'array';
    items: LuaPushable[];
}

type LuaPushable =
    | string
    | number
    | boolean
    | null
    | undefined
    | LuaFunctionValue
    | LuaTableValue
    | LuaArrayValue;

export class RobloxSandbox {
    private outputLines = 0;
    private outputLength = 0;

    constructor(private readonly options: RobloxSandboxOptions) {}

    install(L: unknown): void {
        this.setGlobal(L, 'print', this.fn((_, state) => {
            this.emit('print', this.formatLuaArguments(state));
            return [];
        }));

        this.setGlobal(L, 'warn', this.fn((_, state) => {
            this.emit('warn', this.formatLuaArguments(state));
            return [];
        }));

        this.setGlobal(L, 'wait', this.fn(args => [this.asNumber(this.firstValue(args), 0)]));
        this.setGlobal(L, 'task', this.createTaskLibrary());
        this.setGlobal(L, 'game', this.createGame());
        this.setGlobal(L, 'workspace', this.createWorkspace());
        this.setGlobal(L, 'script', this.createInstance('LocalScript', 'SandboxScript'));
        this.setGlobal(L, 'Vector3', this.createVector3Library());
        this.setGlobal(L, 'CFrame', this.createCFrameLibrary());
        this.setGlobal(L, 'Instance', this.createInstanceLibrary());
        this.setGlobal(L, 'Enum', this.createEnumLibrary());
    }

    private createGame(): LuaTableValue {
        return this.table({
            Name: 'SandboxDataModel',
            ClassName: 'DataModel',
            PlaceId: 1000001,
            JobId: 'local-sandbox',
            GetService: this.fn(args => {
                const serviceName = this.asString(this.firstString(args), '');
                const service = this.getService(serviceName);
                this.emit('api', `game:GetService("${serviceName}")`);
                return [service];
            }),
            FindFirstChild: this.fn(args => {
                const name = this.asString(this.firstString(args), '');
                return [this.getService(name) ?? null];
            }),
            GetChildren: this.fn(() => [
                this.array([
                    this.getService('Players'),
                    this.getService('Workspace'),
                    this.getService('RunService'),
                    this.getService('Lighting'),
                    this.getService('ReplicatedStorage')
                ])
            ])
        }, 'Game');
    }

    private getService(serviceName: string): LuaPushable {
        const normalized = serviceName.toLowerCase();
        const services: Record<string, LuaPushable> = {
            players: this.createPlayersService(),
            workspace: this.createWorkspace(),
            runservice: this.createRunService(),
            lighting: this.table({ Name: 'Lighting', ClassName: 'Lighting' }, 'Lighting'),
            replicatedstorage: this.table({
                Name: 'ReplicatedStorage',
                ClassName: 'ReplicatedStorage',
                GetChildren: this.fn(() => [this.array([])]),
                FindFirstChild: this.fn(() => [null])
            }, 'ReplicatedStorage')
        };

        return services[normalized] ?? this.table({
            Name: serviceName,
            ClassName: `${serviceName}Service`,
            GetChildren: this.fn(() => [this.array([])]),
            FindFirstChild: this.fn(() => [null])
        }, serviceName || 'Service');
    }

    private createPlayersService(): LuaTableValue {
        const localPlayer = this.createPlayer('LocalPlayer', 1);
        const players = [
            localPlayer,
            this.createPlayer('Builder', 2),
            this.createPlayer('Scripter', 3)
        ];

        return this.table({
            Name: 'Players',
            ClassName: 'Players',
            LocalPlayer: localPlayer,
            NumPlayers: players.length,
            GetPlayers: this.fn(() => [this.array(players)]),
            GetPlayerByUserId: this.fn(args => {
                const userId = this.asNumber(this.firstNumber(args), 0);
                return [players.find(player => player.fields.UserId === userId) ?? this.createPlayer(`Player_${userId}`, userId)];
            }),
            FindFirstChild: this.fn(args => {
                const name = this.asString(this.firstString(args), '');
                return [players.find(player => player.fields.Name === name) ?? null];
            })
        }, 'Players');
    }

    private createPlayer(name: string, userId: number): LuaTableValue {
        return this.table({
            Name: name,
            ClassName: 'Player',
            UserId: userId,
            DisplayName: name,
            Team: 'Neutral',
            Character: this.createInstance('Model', `${name}Character`),
            IsA: this.fn(args => [this.asString(this.firstString(args), '') === 'Player']),
            GetFullName: this.fn(() => [`Players.${name}`])
        }, name);
    }

    private createWorkspace(): LuaTableValue {
        const children = [
            this.createPart('SpawnLocation', 0, 3, 0),
            this.createPart('Baseplate', 0, 0, 0),
            this.createInstance('Model', 'DemoModel')
        ];

        return this.table({
            Name: 'Workspace',
            ClassName: 'Workspace',
            Gravity: 196.2,
            CurrentCamera: this.createInstance('Camera', 'Camera'),
            GetChildren: this.fn(() => [this.array(children)]),
            FindFirstChild: this.fn(args => {
                const name = this.asString(this.firstString(args), '');
                return [children.find(child => child.fields.Name === name) ?? null];
            }),
            FindPartByName: this.fn(args => {
                const name = this.asString(this.firstString(args), '');
                return [children.find(child => child.fields.Name === name) ?? null];
            })
        }, 'Workspace');
    }

    private createRunService(): LuaTableValue {
        return this.table({
            Name: 'RunService',
            ClassName: 'RunService',
            IsClient: this.fn(() => [true]),
            IsServer: this.fn(() => [false]),
            IsStudio: this.fn(() => [true]),
            Heartbeat: this.createSignal('Heartbeat'),
            RenderStepped: this.createSignal('RenderStepped')
        }, 'RunService');
    }

    private createSignal(name: string): LuaTableValue {
        return this.table({
            Connect: this.fn(() => {
                this.emit('api', `${name}:Connect(callback) registered in sandbox`);
                return [this.table({
                    Connected: true,
                    Disconnect: this.fn(() => [true])
                }, 'RBXScriptConnection')];
            }),
            Wait: this.fn(() => [0.016])
        }, `RBXScriptSignal:${name}`);
    }

    private createTaskLibrary(): LuaTableValue {
        return this.table({
            wait: this.fn(args => [this.asNumber(this.firstNumber(args), 0)]),
            delay: this.fn(() => {
                this.emit('api', 'task.delay registered but not scheduled in sandbox');
                return [true];
            }),
            defer: this.fn(() => {
                this.emit('api', 'task.defer registered but not scheduled in sandbox');
                return [true];
            }),
            spawn: this.fn(() => {
                this.emit('api', 'task.spawn registered but not scheduled in sandbox');
                return [true];
            })
        }, 'task');
    }

    private createVector3Library(): LuaTableValue {
        return this.table({
            new: this.fn(args => {
                const numbers = args.filter(value => typeof value === 'number') as number[];
                return [this.createVector3(numbers[0] ?? 0, numbers[1] ?? 0, numbers[2] ?? 0)];
            }),
            zero: this.createVector3(0, 0, 0)
        }, 'Vector3');
    }

    private createVector3(x: number, y: number, z: number): LuaTableValue {
        const magnitude = Math.sqrt((x * x) + (y * y) + (z * z));
        return this.table({
            X: x,
            Y: y,
            Z: z,
            Magnitude: Math.round(magnitude * 1000) / 1000
        }, `${x}, ${y}, ${z}`);
    }

    private createCFrameLibrary(): LuaTableValue {
        return this.table({
            new: this.fn(args => {
                const numbers = args.filter(value => typeof value === 'number') as number[];
                return [this.table({
                    X: numbers[0] ?? 0,
                    Y: numbers[1] ?? 0,
                    Z: numbers[2] ?? 0,
                    Position: this.createVector3(numbers[0] ?? 0, numbers[1] ?? 0, numbers[2] ?? 0)
                }, 'CFrame')];
            })
        }, 'CFrame');
    }

    private createInstanceLibrary(): LuaTableValue {
        return this.table({
            new: this.fn(args => {
                const className = this.asString(this.firstString(args), 'Instance');
                return [this.createInstance(className, className)];
            })
        }, 'Instance');
    }

    private createInstance(className: string, name: string): LuaTableValue {
        return this.table({
            Name: name,
            ClassName: className,
            Parent: null,
            GetChildren: this.fn(() => [this.array([])]),
            FindFirstChild: this.fn(() => [null]),
            IsA: this.fn(args => [this.asString(this.firstString(args), '') === className]),
            Destroy: this.fn(() => [true]),
            Clone: this.fn(() => [this.createInstance(className, `${name}Clone`)])
        }, name);
    }

    private createPart(name: string, x: number, y: number, z: number): LuaTableValue {
        return this.table({
            Name: name,
            ClassName: 'Part',
            Position: this.createVector3(x, y, z),
            Size: this.createVector3(4, 1, 4),
            Anchored: true,
            CanCollide: true,
            IsA: this.fn(args => [['Part', 'BasePart', 'Instance'].includes(this.asString(this.firstString(args), ''))]),
            GetFullName: this.fn(() => [`Workspace.${name}`])
        }, name);
    }

    private createEnumLibrary(): LuaTableValue {
        return this.table({
            Material: this.table({
                Plastic: 'Plastic',
                Neon: 'Neon',
                Wood: 'Wood',
                Metal: 'Metal'
            }, 'Enum.Material'),
            KeyCode: this.table({
                Space: 'Space',
                E: 'E',
                F: 'F'
            }, 'Enum.KeyCode')
        }, 'Enum');
    }

    private setGlobal(L: unknown, name: string, value: LuaPushable): void {
        this.pushValue(L, value);
        lua.lua_setglobal(L, to_luastring(name));
    }

    private pushValue(L: unknown, value: LuaPushable): void {
        if (value === null || value === undefined) {
            lua.lua_pushnil(L);
            return;
        }

        if (typeof value === 'string') {
            lua.lua_pushliteral(L, value);
            return;
        }

        if (typeof value === 'number') {
            lua.lua_pushnumber(L, value);
            return;
        }

        if (typeof value === 'boolean') {
            lua.lua_pushboolean(L, value ? 1 : 0);
            return;
        }

        if (value.kind === 'function') {
            this.pushNativeFunction(L, value.handler);
            return;
        }

        if (value.kind === 'array') {
            lua.lua_createtable(L, value.items.length, 0);
            value.items.forEach((item, index) => {
                this.pushValue(L, item);
                lua.lua_rawseti(L, -2, index + 1);
            });
            return;
        }

        lua.lua_createtable(L, 0, Object.keys(value.fields).length);
        for (const [key, fieldValue] of Object.entries(value.fields)) {
            this.pushValue(L, fieldValue);
            lua.lua_setfield(L, -2, to_luastring(key));
        }

        if (value.displayName) {
            this.setToStringMetatable(L, value.displayName);
        }
    }

    private pushNativeFunction(L: unknown, handler: LuaNativeHandler): void {
        lua.lua_pushjsfunction(L, (state: unknown) => {
            try {
                const args = this.readArguments(state);
                const results = handler(args, state);
                for (const result of results) {
                    this.pushValue(state, result);
                }
                return results.length;
            } catch (error) {
                return this.raiseLuaError(state, error);
            }
        });
    }

    private setToStringMetatable(L: unknown, displayName: string): void {
        lua.lua_createtable(L, 0, 1);
        this.pushNativeFunction(L, () => [displayName]);
        lua.lua_setfield(L, -2, to_luastring('__tostring'));
        lua.lua_setmetatable(L, -2);
    }

    private readArguments(L: unknown): unknown[] {
        const top = lua.lua_gettop(L);
        const args: unknown[] = [];

        for (let index = 1; index <= top; index++) {
            args.push(this.readValue(L, index));
        }

        return args;
    }

    private readValue(L: unknown, index: number): unknown {
        const type = lua.lua_type(L, index);

        switch (type) {
            case lua.LUA_TNIL:
                return null;
            case lua.LUA_TBOOLEAN:
                return Boolean(lua.lua_toboolean(L, index));
            case lua.LUA_TNUMBER:
                return lua.lua_tonumber(L, index);
            case lua.LUA_TSTRING:
                return lua.lua_tojsstring(L, index);
            case lua.LUA_TFUNCTION:
                return '[function]';
            case lua.LUA_TTABLE:
                return '[table]';
            default:
                return `[${to_jsstring(lua.lua_typename(L, type))}]`;
        }
    }

    private formatLuaArguments(L: unknown): string {
        const top = lua.lua_gettop(L);
        const values: string[] = [];

        for (let index = 1; index <= top; index++) {
            const luaString = lauxlib.luaL_tolstring(L, index);
            values.push(to_jsstring(luaString));
            lua.lua_pop(L, 1);
        }

        return values.join('\t');
    }

    private emit(level: SandboxOutputLevel, message: string): void {
        if (this.outputLines >= this.options.maxOutputLines) {
            throw new Error(`Output limit reached (${this.options.maxOutputLines} lines)`);
        }

        const nextLength = this.outputLength + message.length;
        if (nextLength > this.options.maxOutputLength) {
            throw new Error(`Output limit reached (${this.options.maxOutputLength} characters)`);
        }

        this.outputLines++;
        this.outputLength = nextLength;
        this.options.onOutput({ level, message });
    }

    private raiseLuaError(L: unknown, error: unknown): number {
        const message = error instanceof Error ? error.message : String(error);
        return lauxlib.luaL_error(L, to_luastring(message));
    }

    private fn(handler: LuaNativeHandler): LuaFunctionValue {
        return { kind: 'function', handler };
    }

    private table(fields: Record<string, LuaPushable>, displayName?: string): LuaTableValue {
        return { kind: 'table', fields, displayName };
    }

    private array(items: LuaPushable[]): LuaArrayValue {
        return { kind: 'array', items };
    }

    private firstValue(args: unknown[]): unknown {
        return args.find(value => value !== '[table]');
    }

    private firstString(args: unknown[]): unknown {
        return args.find(value => typeof value === 'string' && value !== '[table]');
    }

    private firstNumber(args: unknown[]): unknown {
        return args.find(value => typeof value === 'number');
    }

    private asString(value: unknown, fallback: string): string {
        return typeof value === 'string' ? value : fallback;
    }

    private asNumber(value: unknown, fallback: number): number {
        return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    }
}
