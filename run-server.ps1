$envVars = @{}
Get-Content "C:\Users\calve\Documents\Programacion\NothingSense\wao\.env" | ForEach-Object {
  if ($_ -match '^([^=#]+)=(.*)$') { $envVars[$matches[1].Trim()] = $matches[2].Trim() }
}
foreach ($k in $envVars.Keys) { Set-Item -Path "env:$k" -Value $envVars[$k] }
$proc = Start-Process -FilePath "node" -ArgumentList "dist/server.js" -WorkingDirectory "C:\Users\calve\Documents\Programacion\NothingSense\wao" -PassThru -RedirectStandardOutput "C:\Users\calve\AppData\Local\Temp\opencode\server-main.out" -RedirectStandardError "C:\Users\calve\AppData\Local\Temp\opencode\server-main.err"
$proc.Id | Out-File "C:\Users\calve\AppData\Local\Temp\opencode\server.pid"
Wait-Process -Id $proc.Id
