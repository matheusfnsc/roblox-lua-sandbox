using MoonSharp.Interpreter;

namespace RobloxExecutor
{
    /// <summary>
    /// Lua scripting interpreter with MoonSharp
    /// </summary>
    public class LuaInterpreter
    {
        private Script _script;

        public LuaInterpreter()
        {
            _script = new Script(CoreModules.Preset_SoftSandbox);
            ConfigureScript();
        }

        /// <summary>
        /// Configure the Lua script with custom settings
        /// </summary>
        private void ConfigureScript()
        {
            // Enable debugging
            _script.Options.DebugPrint = Console.WriteLine;
            
            // Set timeout to prevent infinite loops
            _script.Options.InstructionCounterLimit = 100000;
        }

        /// <summary>
        /// Execute a Lua string
        /// </summary>
        public DynValue Execute(string luaCode)
        {
            return _script.DoString(luaCode);
        }

        /// <summary>
        /// Call a Lua function
        /// </summary>
        public DynValue CallFunction(string functionName, params DynValue[] args)
        {
            return _script.Call(_script.Globals.Get(functionName), args);
        }

        /// <summary>
        /// Get a global variable
        /// </summary>
        public DynValue GetGlobal(string name)
        {
            return _script.Globals.Get(name);
        }

        /// <summary>
        /// Set a global variable
        /// </summary>
        public void SetGlobal(string name, object value)
        {
            _script.Globals[name] = value;
        }

        /// <summary>
        /// Get the underlying MoonSharp script object
        /// </summary>
        public Script GetScript() => _script;
    }
}
