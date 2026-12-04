[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [string]$TaskName = "AsikaStation-DatabaseBackup"
)

$ErrorActionPreference = "Stop"
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$nodePath = (Get-Command node -ErrorAction Stop).Source
$scriptPath = Join-Path $repositoryRoot "scripts\backup-db.mjs"
$currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$firstRunUtc = [DateTime]::UtcNow.Date.AddDays(1).AddHours(23)
$startBoundary = $firstRunUtc.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")

$xml = @"
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>Daily Asika Station database backup at 23:00 Africa/Bamako (UTC).</Description>
  </RegistrationInfo>
  <Triggers>
    <CalendarTrigger>
      <StartBoundary>$startBoundary</StartBoundary>
      <Enabled>true</Enabled>
      <ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay>
    </CalendarTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>$currentUser</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>LeastPrivilege</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <StartWhenAvailable>true</StartWhenAvailable>
    <WakeToRun>true</WakeToRun>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <RestartOnFailure><Interval>PT5M</Interval><Count>2</Count></RestartOnFailure>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>$nodePath</Command>
      <Arguments>`"$scriptPath`" --type scheduled</Arguments>
      <WorkingDirectory>$repositoryRoot</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
"@

if ($PSCmdlet.ShouldProcess($TaskName, "Register daily UTC 23:00 backup task")) {
  $existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($existingTask) {
    throw "Task '$TaskName' already exists. Review it manually; this script will not replace it."
  }
  Register-ScheduledTask -TaskName $TaskName -Xml $xml | Out-Null
  Write-Output "Registered $TaskName. The current Windows user must be signed in and the computer must be online."
}
