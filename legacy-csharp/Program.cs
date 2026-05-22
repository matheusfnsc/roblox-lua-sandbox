using RobloxExecutor;

class Program
{
    static async Task Main(string[] args)
    {
        Console.WriteLine("╔════════════════════════════════╗");
        Console.WriteLine("║   Roblox Script Executor v1.0  ║");
        Console.WriteLine("╚════════════════════════════════╝\n");

        var executor = new ScriptExecutor();
        
        // Try to find and attach to Roblox process
        if (executor.AttachToRoblox())
        {
            Console.WriteLine("✓ Roblox process found and attached!\n");
            await RunInteractiveMode(executor);
        }
        else
        {
            Console.WriteLine("✗ Roblox process not found. Please start Roblox and try again.");
        }
    }

    static async Task RunInteractiveMode(ScriptExecutor executor)
    {
        while (true)
        {
            Console.WriteLine("\n[Menu]");
            Console.WriteLine("1. Execute Lua script from file");
            Console.WriteLine("2. Execute Lua script from console");
            Console.WriteLine("3. Execute Lua snippet");
            Console.WriteLine("4. Show Roblox process info");
            Console.WriteLine("5. Exit");
            Console.Write("\nChoice: ");

            var choice = Console.ReadLine();

            switch (choice)
            {
                case "1":
                    await ExecuteFromFile(executor);
                    break;
                case "2":
                    await ExecuteFromConsole(executor);
                    break;
                case "3":
                    ExecuteSnippet(executor);
                    break;
                case "4":
                    executor.DisplayProcessInfo();
                    break;
                case "5":
                    Console.WriteLine("\nExiting...");
                    return;
                default:
                    Console.WriteLine("Invalid choice.");
                    break;
            }
        }
    }

    static async Task ExecuteFromFile(ScriptExecutor executor)
    {
        Console.Write("\nEnter script file path: ");
        var filePath = Console.ReadLine();

        if (string.IsNullOrEmpty(filePath) || !File.Exists(filePath))
        {
            Console.WriteLine("✗ File not found.");
            return;
        }

        var scriptContent = File.ReadAllText(filePath);
        await executor.ExecuteScript(scriptContent);
    }

    static async Task ExecuteFromConsole(ScriptExecutor executor)
    {
        Console.WriteLine("\nEnter Lua script (type 'END' on a new line to finish):");
        var lines = new List<string>();
        string? line;

        while ((line = Console.ReadLine()) != "END")
        {
            if (line != null)
                lines.Add(line);
        }

        var scriptContent = string.Join("\n", lines);
        await executor.ExecuteScript(scriptContent);
    }

    static void ExecuteSnippet(ScriptExecutor executor)
    {
        Console.WriteLine("\n[Quick Snippets]");
        Console.WriteLine("1. Print test");
        Console.WriteLine("2. Get player info");
        Console.WriteLine("3. Custom snippet");
        Console.Write("\nChoice: ");

        var choice = Console.ReadLine();

        string? snippet = choice switch
        {
            "1" => "print('Hello from Roblox Executor!')",
            "2" => "local player = game:GetService('Players'):GetPlayers()[1]\nif player then print(player.Name) end",
            "3" => Console.ReadLine() ?? "",
            _ => null
        };

        if (snippet != null)
        {
            executor.ExecuteScriptSync(snippet);
        }
    }
}
