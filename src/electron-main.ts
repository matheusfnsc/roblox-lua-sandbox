import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { readFile, readdir, writeFile } from 'fs/promises';
import * as path from 'path';
import { CONFIG } from './config';
import { LuaInterpreter } from './LuaInterpreter';
import { ProcessManager } from './ProcessManager';
import { ScriptHistory } from './ScriptHistory';

const interpreter = new LuaInterpreter();
const history = new ScriptHistory();
const processManager = new ProcessManager();

let mainWindow: BrowserWindow | null = null;

function rootPath(...segments: string[]): string {
    return path.join(__dirname, '..', ...segments);
}

function createWindow(): void {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 980,
        minHeight: 640,
        backgroundColor: '#101318',
        title: `${CONFIG.APP_NAME} v${CONFIG.VERSION}`,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    mainWindow.loadFile(rootPath('app', 'index.html'));
}

app.whenReady().then(() => {
    registerIpcHandlers();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

function registerIpcHandlers(): void {
    ipcMain.handle('app:get-state', async () => ({
        appName: CONFIG.APP_NAME,
        version: CONFIG.VERSION,
        roblox: await detectRoblox(),
        history: history.getRecords(20).reverse()
    }));

    ipcMain.handle('script:execute', (_event, script: string) => {
        const result = interpreter.execute(script);
        const recordId = history.addRecord(
            script,
            result.durationMs,
            result.success,
            result.output.map(output => `[${output.level}] ${output.message}`),
            result.returnValues,
            result.error
        );

        return {
            recordId,
            result,
            history: history.getRecords(20).reverse()
        };
    });

    ipcMain.handle('script:validate', (_event, script: string) => interpreter.validateSyntax(script));

    ipcMain.handle('history:list', () => history.getRecords(20).reverse());

    ipcMain.handle('history:clear', () => {
        history.clear();
        return [];
    });

    ipcMain.handle('roblox:detect', detectRoblox);

    ipcMain.handle('examples:list', async () => {
        const examplesDir = rootPath('examples');
        const entries = await readdir(examplesDir, { withFileTypes: true });
        return entries
            .filter(entry => entry.isFile() && entry.name.endsWith('.lua'))
            .map(entry => entry.name)
            .sort();
    });

    ipcMain.handle('examples:load', async (_event, fileName: string) => {
        const safeName = path.basename(fileName);
        const filePath = rootPath('examples', safeName);
        return {
            fileName: safeName,
            content: await readFile(filePath, 'utf-8')
        };
    });

    ipcMain.handle('file:open', async () => {
        if (!mainWindow) {
            return { canceled: true };
        }

        const result = await dialog.showOpenDialog(mainWindow, {
            title: 'Abrir script Lua',
            filters: [
                { name: 'Lua scripts', extensions: ['lua', 'luau', 'txt'] },
                { name: 'Todos os arquivos', extensions: ['*'] }
            ],
            properties: ['openFile']
        });

        if (result.canceled || result.filePaths.length === 0) {
            return { canceled: true };
        }

        const filePath = result.filePaths[0];
        return {
            canceled: false,
            filePath,
            content: await readFile(filePath, 'utf-8')
        };
    });

    ipcMain.handle('file:save', async (_event, script: string) => {
        if (!mainWindow) {
            return { canceled: true };
        }

        const result = await dialog.showSaveDialog(mainWindow, {
            title: 'Salvar script Lua',
            defaultPath: 'script.lua',
            filters: [
                { name: 'Lua scripts', extensions: ['lua'] },
                { name: 'Todos os arquivos', extensions: ['*'] }
            ]
        });

        if (result.canceled || !result.filePath) {
            return { canceled: true };
        }

        await writeFile(result.filePath, script, 'utf-8');
        return {
            canceled: false,
            filePath: result.filePath
        };
    });
}

async function detectRoblox() {
    const processInfo = await processManager.findRobloxProcess();
    return {
        detected: processInfo !== null,
        process: processInfo,
        mode: 'local-sandbox'
    };
}
