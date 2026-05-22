using System;
using System.Diagnostics;
using System.Text;
using MoonSharp.Interpreter;

namespace RobloxExecutor
{
    /// <summary>
    /// Main script executor for Roblox Lua scripts
    /// </summary>
    public class ScriptExecutor
    {
        private Process? _robloxProcess;
        private Script? _luaScript;
        private readonly LuaInterpreter _interpreter;

        public ScriptExecutor()
        {
            _interpreter = new LuaInterpreter();
            UserData.RegisterType<RobloxAPI>();
        }

        /// <summary>
        /// Attempts to find and attach to the Roblox game process
        /// </summary>
        public bool AttachToRoblox()
        {
            try
            {
                var processes = Process.GetProcessesByName("RobloxPlayerBeta");
                if (processes.Length == 0)
                    processes = Process.GetProcessesByName("Roblox");

                if (processes.Length > 0)
                {
                    _robloxProcess = processes[0];
                    InitializeLuaEnvironment();
                    return true;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error attaching to Roblox: {ex.Message}");
            }

            return false;
        }

        /// <summary>
        /// Initialize the Lua environment with Roblox-like functions
        /// </summary>
        private void InitializeLuaEnvironment()
        {
            _luaScript = new Script();

            // Register global functions similar to Roblox
            _luaScript.Globals["print"] = (Action<string>)(msg => 
            {
                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine($"[Lua Output] {msg}");
                Console.ResetColor();
            });

            _luaScript.Globals["warn"] = (Action<string>)(msg =>
            {
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine($"[Lua Warning] {msg}");
                Console.ResetColor();
            });

            _luaScript.Globals["game"] = new RobloxAPI();
            _luaScript.Globals["workspace"] = new RobloxAPI();
        }

        /// <summary>
        /// Execute a Lua script asynchronously
        /// </summary>
        public async Task ExecuteScript(string scriptContent)
        {
            await Task.Run(() => ExecuteScriptSync(scriptContent));
        }

        /// <summary>
        /// Execute a Lua script synchronously
        /// </summary>
        public void ExecuteScriptSync(string scriptContent)
        {
            if (_luaScript == null)
            {
                Console.WriteLine("✗ Lua environment not initialized. Attach to Roblox first.");
                return;
            }

            try
            {
                Console.WriteLine("\n[Executing Script...]");
                var result = _luaScript.DoString(scriptContent);
                
                if (result != null)
                {
                    Console.ForegroundColor = ConsoleColor.Cyan;
                    Console.WriteLine($"[Result] {result}");
                    Console.ResetColor();
                }
                
                Console.WriteLine("✓ Script executed successfully!\n");
            }
            catch (SyntaxErrorException ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"✗ Syntax Error: {ex.Message}");
                Console.ResetColor();
            }
            catch (ScriptRuntimeException ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"✗ Runtime Error: {ex.Message}");
                Console.ResetColor();
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"✗ Error: {ex.Message}");
                Console.ResetColor();
            }
        }

        /// <summary>
        /// Display information about the attached Roblox process
        /// </summary>
        public void DisplayProcessInfo()
        {
            if (_robloxProcess == null)
            {
                Console.WriteLine("✗ No Roblox process attached.");
                return;
            }

            try
            {
                Console.WriteLine("\n[Roblox Process Info]");
                Console.WriteLine($"Process Name: {_robloxProcess.ProcessName}");
                Console.WriteLine($"Process ID: {_robloxProcess.Id}");
                Console.WriteLine($"Memory Usage: {_robloxProcess.WorkingSet64 / 1024 / 1024} MB");
                Console.WriteLine($"Started: {_robloxProcess.StartTime}");
                Console.WriteLine($"Status: {(_robloxProcess.Responding ? "Responding" : "Not Responding")}");
                
                if (_robloxProcess.MainModule != null)
                {
                    Console.WriteLine($"Main Module: {_robloxProcess.MainModule.FileName}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error retrieving process info: {ex.Message}");
            }
        }

        /// <summary>
        /// Check if executor is ready
        /// </summary>
        public bool IsReady => _robloxProcess != null && _luaScript != null && !_robloxProcess.HasExited;
    }
}
