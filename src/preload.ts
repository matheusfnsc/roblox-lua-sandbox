import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('robloxSandbox', {
    getState: () => ipcRenderer.invoke('app:get-state'),
    executeScript: (script: string) => ipcRenderer.invoke('script:execute', script),
    validateScript: (script: string) => ipcRenderer.invoke('script:validate', script),
    listHistory: () => ipcRenderer.invoke('history:list'),
    clearHistory: () => ipcRenderer.invoke('history:clear'),
    detectRoblox: () => ipcRenderer.invoke('roblox:detect'),
    listExamples: () => ipcRenderer.invoke('examples:list'),
    loadExample: (fileName: string) => ipcRenderer.invoke('examples:load', fileName),
    openFile: () => ipcRenderer.invoke('file:open'),
    saveFile: (script: string) => ipcRenderer.invoke('file:save', script)
});
