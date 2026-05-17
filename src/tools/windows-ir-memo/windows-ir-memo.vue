<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'sysinfo',
    title: 'System Info',
    entries: [
      { command: 'systeminfo', description: 'OS version, patches, uptime, domain (CMD).' },
      { command: 'Get-ComputerInfo', description: 'Rich system inventory (PowerShell).' },
      { command: 'query user  /  quser', description: 'Logged-on interactive/RDP users.' },
      { command: 'whoami /all', description: 'Current token: user, groups, privileges.' },
      { command: 'Get-HotFix | Sort InstalledOn -Desc', description: 'Installed patches by date.' },
      { command: 'wmic qfe list brief', description: 'Patch level (legacy WMIC).' },
    ],
  },
  {
    id: 'processes',
    title: 'Running Processes',
    entries: [
      { command: 'Get-Process | Sort CPU -Desc | Select -First 20', description: 'Top processes by CPU.' },
      { command: 'Get-CimInstance Win32_Process | Select Name,ProcessId,CommandLine', description: 'Processes WITH full command lines (key for IR).' },
      { command: 'Get-Process | Select Name,Id,Path,Company', description: 'Process image paths and signer.' },
      { command: 'tasklist /v /fo list', description: 'Verbose process list (CMD).' },
      { command: 'wmic process where "name=\'powershell.exe\'" get CommandLine', description: 'Command line of a specific process.' },
      { command: 'Get-Process | ? { $_.Path -like "$env:TEMP*" }', description: 'Processes running from Temp (suspicious).' },
    ],
  },
  {
    id: 'network',
    title: 'Network Connections',
    entries: [
      { command: 'netstat -anob', description: 'All connections with owning process (admin, CMD).' },
      { command: 'Get-NetTCPConnection -State Established | Select LocalAddress,RemoteAddress,OwningProcess', description: 'Established TCP connections + PID.' },
      { command: 'Get-NetTCPConnection | Group OwningProcess', description: 'Connections grouped by process.' },
      { command: 'Get-DnsClientCache', description: 'Local DNS cache (recent resolved domains).' },
      { command: 'ipconfig /displaydns', description: 'DNS cache (CMD).' },
      { command: 'arp -a', description: 'ARP table — recently contacted hosts.' },
      { command: 'route print', description: 'Routing table (rogue routes).' },
    ],
  },
  {
    id: 'tasks',
    title: 'Scheduled Tasks',
    entries: [
      { command: 'Get-ScheduledTask | ? State -ne "Disabled"', description: 'All enabled scheduled tasks.' },
      { command: 'Get-ScheduledTask | Get-ScheduledTaskInfo', description: 'Last/next run times.' },
      { command: 'schtasks /query /fo LIST /v', description: 'Verbose task dump incl. actions (CMD).' },
      { command: 'Get-ScheduledTask | % { $_.Actions } | Select Execute,Arguments', description: 'What each task actually runs (persistence hunting).' },
    ],
  },
  {
    id: 'services',
    title: 'Services',
    entries: [
      { command: 'Get-Service | ? Status -eq Running', description: 'Running services.' },
      { command: 'Get-CimInstance Win32_Service | Select Name,State,PathName,StartName', description: 'Service binaries and run-as accounts.' },
      { command: 'Get-CimInstance Win32_Service | ? { $_.PathName -notlike \'*\\Windows\\*\' }', description: 'Non-system service binaries (suspicious).' },
      { command: 'sc.exe qc <service>', description: 'Service config incl. binary path (CMD).' },
    ],
  },
  {
    id: 'persistence',
    title: 'Registry Keys (Persistence)',
    entries: [
      { command: 'Get-ItemProperty "HKLM:\\...\\CurrentVersion\\Run"', description: 'Machine Run autostart entries.' },
      { command: 'Get-ItemProperty "HKCU:\\...\\CurrentVersion\\Run"', description: 'User Run autostart entries.' },
      { command: 'Get-ChildItem "HKLM:\\...\\Winlogon"', description: 'Winlogon Shell/Userinit hijacks.' },
      { command: 'reg query "HKLM\\SYSTEM\\CurrentControlSet\\Services" /s /f ImagePath', description: 'Service ImagePaths (CMD).' },
      { command: 'Get-CimInstance Win32_StartupCommand', description: 'Consolidated startup commands.' },
      { command: 'Get-ChildItem "HKLM:\\...\\Image File Execution Options"', description: 'IFEO debugger hijacks.' },
    ],
  },
  {
    id: 'users',
    title: 'User Accounts',
    entries: [
      { command: 'Get-LocalUser', description: 'Local user accounts and enabled state.' },
      { command: 'Get-LocalGroupMember Administrators', description: 'Local administrators (privilege check).' },
      { command: 'net user', description: 'Local users (CMD).' },
      { command: 'net localgroup administrators', description: 'Local admins (CMD).' },
      { command: 'Get-LocalUser | ? { $_.LastLogon -gt (Get-Date).AddDays(-2) }', description: 'Recently used accounts.' },
    ],
  },
  {
    id: 'eventlog',
    title: 'Event Log Queries',
    entries: [
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\';Id=4625} -MaxEvents 50', description: 'Recent failed logons.' },
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\';Id=4624;StartTime=(Get-Date).AddHours(-6)}', description: 'Successful logons in the last 6h.' },
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\';Id=4688} | Select -Exp Message', description: 'Process-creation events (audit must be on).' },
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'System\';Id=7045}', description: 'New service installations.' },
      { command: 'wevtutil qe Security /q:"*[System[(EventID=1102)]]" /f:text', description: 'Audit-log-cleared events (CMD).' },
      { command: 'Get-WinEvent -ListLog * | ? RecordCount -gt 0', description: 'Which logs actually contain data.' },
    ],
  },
  {
    id: 'filesystem',
    title: 'File System',
    entries: [
      { command: 'Get-ChildItem C:\\ -Recurse -ErrorAction SilentlyContinue | ? LastWriteTime -gt (Get-Date).AddDays(-1)', description: 'Files modified in the last day.' },
      { command: 'Get-ChildItem $env:TEMP,$env:APPDATA -Recurse -Include *.exe,*.dll,*.ps1', description: 'Executables dropped in user-writable paths.' },
      { command: 'Get-FileHash suspicious.exe -Algorithm SHA256', description: 'Hash a file for IOC lookup.' },
      { command: 'Get-Item file.exe | Select VersionInfo', description: 'File metadata / signer.' },
      { command: 'Get-ChildItem -Recurse -Stream *', description: 'Find Alternate Data Streams.' },
    ],
  },
  {
    id: 'artifacts',
    title: 'Memory / Artifacts',
    entries: [
      { command: 'Get-MpThreatDetection', description: 'Defender threat detections.' },
      { command: 'Get-MpThreat', description: 'Defender threat history.' },
      { command: 'Get-CimInstance Win32_LogonSession', description: 'Active logon sessions.' },
      { command: 'powershell "Get-Content (Get-PSReadlineOption).HistorySavePath"', description: 'PowerShell console history (attacker commands).' },
      { command: 'Get-WinEvent Microsoft-Windows-PowerShell/Operational | ? Id -eq 4104', description: 'PowerShell script-block logging (deobfuscated code).' },
    ],
  },
  {
    id: 'lateral',
    title: 'Lateral Movement Indicators',
    entries: [
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\';Id=4624} | ? { $_.Message -match "Logon Type:\\s+3" }', description: 'Network logons (type 3) — SMB/lateral.' },
      { command: 'Get-SmbSession', description: 'Inbound SMB sessions.' },
      { command: 'Get-SmbOpenFile', description: 'Files opened over SMB.' },
      { command: 'Get-WinEvent -LogName \'Microsoft-Windows-WinRM/Operational\'', description: 'WinRM / remote PowerShell activity.' },
      { command: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\';Id=4648}', description: 'Explicit-credential logons (runas/pass-the-hash).' },
    ],
  },
  {
    id: 'ioc',
    title: 'Common IOC Collection',
    entries: [
      { command: 'Get-CimInstance Win32_Process | Export-Csv procs.csv -NoTypeInformation', description: 'Snapshot processes for offline analysis.' },
      { command: 'Get-NetTCPConnection | Export-Csv netconn.csv -NoTypeInformation', description: 'Snapshot network connections.' },
      { command: 'Get-ScheduledTask | Export-Clixml tasks.xml', description: 'Snapshot scheduled tasks.' },
      { command: 'wevtutil epl Security C:\\IR\\Security.evtx', description: 'Export the Security log for preservation.' },
      { command: 'Get-ChildItem -Path C:\\ -Include *.exe -Recurse | Get-FileHash | Export-Csv hashes.csv', description: 'Bulk-hash binaries for threat-intel matching.' },
      { command: 'Compress-Archive C:\\IR\\* C:\\IR_$(hostname).zip', description: 'Package collected artifacts.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search Windows IR / DFIR commands…" />
</template>
