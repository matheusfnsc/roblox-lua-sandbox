import assert from 'node:assert/strict';
import test from 'node:test';
import { LuaInterpreter } from '../src/LuaInterpreter';

test('executes real Lua and captures print output', () => {
    const interpreter = new LuaInterpreter();
    const result = interpreter.execute('print("hello")\nreturn 2 + 3');

    assert.equal(result.success, true);
    assert.equal(result.output[0].message, 'hello');
    assert.deepEqual(result.returnValues, ['5']);
});

test('reports Lua syntax errors without running the script', () => {
    const interpreter = new LuaInterpreter();
    const result = interpreter.execute('if true then print("missing end")');

    assert.equal(result.success, false);
    assert.equal(result.status, 'syntax_error');
    assert.match(result.error ?? '', /end/i);
});

test('simulates common Roblox services', () => {
    const interpreter = new LuaInterpreter();
    const result = interpreter.execute(`
local players = game:GetService("Players"):GetPlayers()
print(#players)
print(players[1].Name)
`);

    assert.equal(result.success, true);
    assert.equal(result.output.some(event => event.message === '3'), true);
    assert.equal(result.output.some(event => event.message === 'LocalPlayer'), true);
});

test('stops runaway scripts with an instruction budget', () => {
    const interpreter = new LuaInterpreter();
    const result = interpreter.execute('while true do end', {
        instructionBudget: 5000,
        hookInterval: 1000,
        timeoutMs: 1000
    });

    assert.equal(result.success, false);
    assert.equal(result.status, 'runtime_error');
    assert.match(result.error ?? '', /limite de instrucoes|timeout/i);
});
