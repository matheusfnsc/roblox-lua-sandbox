const api = window.robloxSandbox;

const snippets = {
    players: `local players = game:GetService("Players"):GetPlayers()
print("Total de players: " .. #players)
for i, player in ipairs(players) do
    print(i .. ". " .. player.Name .. " / " .. player.UserId)
end`
};

const editor = document.querySelector('#editor');
const outputList = document.querySelector('#outputList');
const historyList = document.querySelector('#historyList');
const examplesList = document.querySelector('#examplesList');
const metricsBar = document.querySelector('#metricsBar');
const validationLabel = document.querySelector('#validationLabel');
const fileLabel = document.querySelector('#fileLabel');
const robloxStatus = document.querySelector('#robloxStatus');
const robloxText = document.querySelector('#robloxText');
const environmentLabel = document.querySelector('#environmentLabel');

let currentFile = 'scratch.lua';

document.querySelector('#runButton').addEventListener('click', runScript);
document.querySelector('#validateButton').addEventListener('click', validateScript);
document.querySelector('#clearOutputButton').addEventListener('click', clearOutput);
document.querySelector('#clearHistoryButton').addEventListener('click', clearHistory);
document.querySelector('#openButton').addEventListener('click', openFile);
document.querySelector('#saveButton').addEventListener('click', saveFile);
document.querySelector('#refreshButton').addEventListener('click', refreshRoblox);

editor.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
        event.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = `${editor.value.substring(0, start)}    ${editor.value.substring(end)}`;
        editor.selectionStart = start + 4;
        editor.selectionEnd = start + 4;
    }

    if (event.key === 'Enter' && event.ctrlKey) {
        event.preventDefault();
        runScript();
    }
});

init();

async function init() {
    editor.value = snippets.players;
    fileLabel.textContent = currentFile;
    renderEmptyOutput();

    const state = await api.getState();
    environmentLabel.textContent = `${state.appName} v${state.version}`;
    renderRobloxStatus(state.roblox);
    renderHistory(state.history);
    await loadExamples();
}

async function runScript() {
    setBusy(true);
    validationLabel.textContent = 'Executando...';

    try {
        const response = await api.executeScript(editor.value);
        renderResult(response.result);
        renderHistory(response.history);
        validationLabel.textContent = response.result.success ? 'Execucao concluida' : 'Execucao falhou';
    } catch (error) {
        renderError(error);
        validationLabel.textContent = 'Erro no aplicativo';
    } finally {
        setBusy(false);
    }
}

async function validateScript() {
    setBusy(true);
    validationLabel.textContent = 'Validando...';

    try {
        const result = await api.validateScript(editor.value);
        clearOutput();
        if (result.valid) {
            validationLabel.textContent = 'Sintaxe valida';
            appendOutput('return', 'Sintaxe valida');
        } else {
            validationLabel.textContent = 'Sintaxe invalida';
            appendOutput('error', result.error || 'Erro de sintaxe');
        }
    } catch (error) {
        renderError(error);
    } finally {
        setBusy(false);
    }
}

async function openFile() {
    const result = await api.openFile();
    if (result.canceled) {
        return;
    }

    editor.value = result.content;
    currentFile = result.filePath;
    fileLabel.textContent = basename(result.filePath);
    validationLabel.textContent = 'Arquivo carregado';
}

async function saveFile() {
    const result = await api.saveFile(editor.value);
    if (result.canceled) {
        return;
    }

    currentFile = result.filePath;
    fileLabel.textContent = basename(result.filePath);
    validationLabel.textContent = 'Arquivo salvo';
}

async function clearHistory() {
    const records = await api.clearHistory();
    renderHistory(records);
}

async function refreshRoblox() {
    robloxText.textContent = 'Verificando Roblox';
    robloxStatus.className = 'status-dot';
    renderRobloxStatus(await api.detectRoblox());
}

async function loadExamples() {
    examplesList.innerHTML = '';

    const snippetButton = document.createElement('button');
    snippetButton.className = 'list-button';
    snippetButton.textContent = 'snippet: players.lua';
    snippetButton.addEventListener('click', () => {
        editor.value = snippets.players;
        fileLabel.textContent = 'players.lua';
    });
    examplesList.appendChild(snippetButton);

    for (const fileName of await api.listExamples()) {
        const button = document.createElement('button');
        button.className = 'list-button';
        button.textContent = fileName;
        button.addEventListener('click', async () => {
            const example = await api.loadExample(fileName);
            editor.value = example.content;
            fileLabel.textContent = example.fileName;
            validationLabel.textContent = 'Exemplo carregado';
        });
        examplesList.appendChild(button);
    }
}

function renderResult(result) {
    clearOutput();

    if (result.output.length === 0 && result.returnValues.length === 0 && !result.error) {
        renderEmptyOutput();
    }

    for (const event of result.output) {
        appendOutput(event.level === 'api' ? 'return' : event.level, event.message);
    }

    for (const value of result.returnValues) {
        appendOutput('return', `return ${value}`);
    }

    if (result.error) {
        appendOutput('error', result.error);
    }

    metricsBar.innerHTML = `
        <span>Status: ${result.status}</span>
        <span>Tempo: ${result.durationMs.toFixed(2)}ms</span>
        <span>Instrucoes: ${result.instructions}</span>
    `;
}

function renderHistory(records) {
    historyList.innerHTML = '';

    if (!records || records.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'Sem execucoes ainda';
        historyList.appendChild(empty);
        return;
    }

    for (const record of records) {
        const item = document.createElement('div');
        item.className = 'history-item';
        const status = record.success ? 'OK' : 'FAIL';
        const time = new Date(record.timestamp).toLocaleTimeString();
        item.innerHTML = `
            <strong>${status} ${record.scriptHash}</strong>
            <span>${record.duration.toFixed(1)}ms - ${record.scriptSize} bytes - ${time}</span>
        `;
        historyList.appendChild(item);
    }
}

function renderRobloxStatus(state) {
    robloxStatus.className = `status-dot ${state.detected ? 'online' : 'offline'}`;
    robloxText.textContent = state.detected
        ? `Roblox detectado: ${state.process.name} (${state.process.pid})`
        : 'Roblox nao detectado';
}

function renderError(error) {
    clearOutput();
    appendOutput('error', error instanceof Error ? error.message : String(error));
}

function clearOutput() {
    outputList.innerHTML = '';
    metricsBar.innerHTML = '<span>Status: idle</span><span>Tempo: 0ms</span><span>Instrucoes: 0</span>';
}

function renderEmptyOutput() {
    outputList.innerHTML = '<div class="empty-state">A saida do script aparece aqui.</div>';
}

function appendOutput(type, message) {
    const entry = document.createElement('div');
    entry.className = `output-entry ${type}`;
    entry.textContent = message;
    outputList.appendChild(entry);
    outputList.scrollTop = outputList.scrollHeight;
}

function setBusy(isBusy) {
    document.querySelector('#runButton').disabled = isBusy;
    document.querySelector('#validateButton').disabled = isBusy;
}

function basename(filePath) {
    return filePath.split(/[\\/]/).pop() || filePath;
}
