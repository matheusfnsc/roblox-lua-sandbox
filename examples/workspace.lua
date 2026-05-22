-- Acessar workspace
local workspace = game:GetService("Workspace")
print("Workspace accessed!")

-- Buscar partes
local children = workspace:GetChildren()
print("Found " .. #children .. " parts in workspace")

-- Iterar sobre partes
for i, part in ipairs(children) do
    print("Part " .. i .. ": " .. part.Name .. " [" .. part.ClassName .. "]")
end
