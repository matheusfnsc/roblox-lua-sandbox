-- Acessar servicos simulados do jogo
local playersService = game:GetService("Players")
print("Players Service accessed!")

-- Simulacao de busca de players
local players = playersService:GetPlayers()
print("Found " .. #players .. " players")

-- Iterar sobre players
for i, player in ipairs(players) do
    print("Player " .. i .. ": " .. player.Name .. " (" .. player.UserId .. ")")
end
