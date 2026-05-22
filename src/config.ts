export const CONFIG = {
    APP_NAME: 'Roblox Lua Sandbox',
    VERSION: '3.0.0',

    PROCESS_NAMES: ['RobloxPlayerBeta', 'Roblox', 'RobloxApp', 'RobloxStudio'],
    PROCESS_CHECK_INTERVAL_MS: 5000,

    SCRIPT_TIMEOUT_MS: 5000,
    INSTRUCTION_BUDGET: 350000,
    HOOK_INTERVAL: 1000,
    MAX_SCRIPT_LENGTH: 200000,

    MAX_OUTPUT_LINES: 500,
    MAX_OUTPUT_LENGTH: 20000,
    MAX_HISTORY_RECORDS: 100,

    COLOR_OUTPUT: true,
    SHOW_DEBUG_LOGS: false,
    SIMULATE_ROBLOX_API: true
} as const;

export const COLORS = {
    RESET: '\x1b[0m',
    BRIGHT: '\x1b[1m',
    DIM: '\x1b[2m',
    GREEN: '\x1b[32m',
    YELLOW: '\x1b[33m',
    RED: '\x1b[31m',
    BLUE: '\x1b[34m',
    MAGENTA: '\x1b[35m',
    CYAN: '\x1b[36m',
    WHITE: '\x1b[37m'
} as const;
