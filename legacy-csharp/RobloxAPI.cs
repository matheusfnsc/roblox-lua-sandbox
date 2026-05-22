using System;

namespace RobloxExecutor
{
    /// <summary>
    /// Mock Roblox API for script execution simulation
    /// In a real implementation, this would communicate with actual Roblox game state
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class RobloxAPI
    {
        private Dictionary<string, object> _gameServices = new();
        private Dictionary<string, object> _instances = new();

        public RobloxAPI()
        {
            InitializeServices();
        }

        private void InitializeServices()
        {
            _gameServices["Players"] = new PlayersService();
            _gameServices["Workspace"] = new WorkspaceService();
            _gameServices["RunService"] = new RunService();
        }

        /// <summary>
        /// Simulate game:GetService() method
        /// </summary>
        public object GetService(string serviceName)
        {
            if (_gameServices.TryGetValue(serviceName, out var service))
            {
                return service;
            }
            
            Console.WriteLine($"[Roblox API] Service '{serviceName}' not found");
            return null;
        }

        /// <summary>
        /// Simulate game:FindFirstChild() method
        /// </summary>
        public object FindFirstChild(string name)
        {
            Console.WriteLine($"[Roblox API] Searching for child: {name}");
            return null;
        }
    }

    /// <summary>
    /// Simulated Players service
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class PlayersService
    {
        public object GetPlayers()
        {
            return new List<string> { "Player1", "Player2" };
        }

        public object GetPlayerByUserId(int userId)
        {
            return new Player { Name = $"Player_{userId}", UserId = userId };
        }
    }

    /// <summary>
    /// Simulated Player object
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class Player
    {
        public string Name { get; set; }
        public int UserId { get; set; }
        public int Level { get; set; } = 1;

        public override string ToString() => $"Player: {Name} (ID: {UserId})";
    }

    /// <summary>
    /// Simulated Workspace service
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class WorkspaceService
    {
        private List<string> _parts = new() { "Part1", "Part2", "Model1" };

        public object FindPartByName(string name)
        {
            if (_parts.Contains(name))
            {
                return new Part { Name = name };
            }
            return null;
        }

        public object GetChildren()
        {
            return _parts;
        }
    }

    /// <summary>
    /// Simulated Part object
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class Part
    {
        public string Name { get; set; }
        public double X { get; set; }
        public double Y { get; set; }
        public double Z { get; set; }

        public override string ToString() => $"Part: {Name} at ({X}, {Y}, {Z})";
    }

    /// <summary>
    /// Simulated RunService for game events
    /// </summary>
    [MoonSharp.Interpreter.MoonSharpUserData]
    public class RunService
    {
        public void BindToHeartbeat(string name, Action callback)
        {
            Console.WriteLine($"[RunService] Bound function '{name}' to Heartbeat");
            callback?.Invoke();
        }
    }
}
