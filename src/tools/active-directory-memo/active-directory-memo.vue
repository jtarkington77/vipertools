<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'psmodule',
    title: 'PowerShell AD Module',
    entries: [
      { command: 'Import-Module ActiveDirectory', description: 'Load the AD module (RSAT / on a DC).' },
      { command: 'Get-ADUser -Identity jdoe -Properties *', description: 'Get a user with all attributes.' },
      { command: 'Get-ADUser -Filter "Enabled -eq \'True\'" -Properties LastLogonDate', description: 'Filtered user query with extra properties.' },
      { command: 'New-ADUser -Name "Jane Doe" -SamAccountName jdoe -Enabled $true -AccountPassword (Read-Host -AsSecureString)', description: 'Create a new enabled user.' },
      { command: 'Set-ADUser jdoe -Department "IT"', description: 'Modify a user attribute.' },
      { command: 'Disable-ADAccount jdoe', description: 'Disable an account.' },
      { command: 'Unlock-ADAccount jdoe', description: 'Unlock a locked-out account.' },
      { command: 'Get-ADComputer -Filter * -Properties OperatingSystem', description: 'List computers and their OS.' },
      { command: 'Get-ADGroupMember "Domain Admins" -Recursive', description: 'Enumerate group membership recursively.' },
    ],
  },
  {
    id: 'ldap',
    title: 'LDAP Queries',
    entries: [
      { command: '(&(objectClass=user)(objectCategory=person))', description: 'All user objects.' },
      { command: '(&(objectCategory=person)(objectClass=user)(!userAccountControl:1.2.840.113556.1.4.803:=2))', description: 'All enabled users (UAC bit filter).' },
      { command: '(userAccountControl:1.2.840.113556.1.4.803:=8388608)', description: 'Accounts with password-never-expires set.' },
      { command: '(servicePrincipalName=*)', description: 'Accounts with an SPN (Kerberoasting targets).' },
      { command: '(&(objectClass=group)(cn=Domain Admins))', description: 'Find a specific group.' },
      { command: 'ldapsearch -x -H ldap://dc -D "user@dom" -W -b "dc=dom,dc=local" "(cn=jdoe)"', description: 'Query AD over LDAP from Linux.' },
      { command: 'Get-ADObject -LDAPFilter "(servicePrincipalName=*)" -Properties servicePrincipalName', description: 'SPN enumeration via PowerShell.' },
    ],
  },
  {
    id: 'gpo',
    title: 'Group Policy',
    entries: [
      { command: 'Get-GPO -All', description: 'List all GPOs in the domain.' },
      { command: 'Get-GPOReport -All -ReportType Html -Path gpo.html', description: 'Export an HTML report of every GPO.' },
      { command: 'New-GPO -Name "Lockdown" | New-GPLink -Target "OU=Workstations,DC=dom,DC=local"', description: 'Create and link a GPO to an OU.' },
      { command: 'gpresult /h gpresult.html', description: 'Resultant Set of Policy for the current host (CMD).' },
      { command: 'gpupdate /force', description: 'Force a Group Policy refresh (CMD).' },
      { command: 'Get-GPInheritance -Target "OU=Sales,DC=dom,DC=local"', description: 'Show GPO inheritance/blocking on an OU.' },
    ],
  },
  {
    id: 'domain',
    title: 'Domain Info',
    entries: [
      { command: 'Get-ADDomain', description: 'Domain details (SID, modes, FSMO masters).' },
      { command: 'Get-ADForest', description: 'Forest details (domains, schema master, UPN suffixes).' },
      { command: 'Get-ADDomainController -Filter *', description: 'List all domain controllers.' },
      { command: 'netdom query fsmo', description: 'Show FSMO role holders (CMD).' },
      { command: 'nltest /dsgetdc:dom.local', description: 'Locate a DC for the domain (CMD).' },
      { command: 'Get-ADDefaultDomainPasswordPolicy', description: 'View the default password policy.' },
      { command: 'w32tm /query /status', description: 'Check time sync (critical for Kerberos).' },
    ],
  },
  {
    id: 'users',
    title: 'User & Group Management',
    entries: [
      { command: 'Search-ADAccount -LockedOut', description: 'Find all locked-out accounts.' },
      { command: 'Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00', description: 'Accounts inactive for 90+ days.' },
      { command: 'Set-ADAccountPassword jdoe -Reset -NewPassword (Read-Host -AsSecureString)', description: 'Reset a user password.' },
      { command: 'Add-ADGroupMember "IT Admins" -Members jdoe', description: 'Add a user to a group.' },
      { command: 'Remove-ADGroupMember "IT Admins" -Members jdoe -Confirm:$false', description: 'Remove a user from a group.' },
      { command: 'net user jdoe /domain', description: 'CMD equivalent for quick user info.' },
      { command: 'net group "Domain Admins" /domain', description: 'CMD equivalent to list group members.' },
    ],
  },
  {
    id: 'computers',
    title: 'Computer Management',
    entries: [
      { command: 'Get-ADComputer -Filter "OperatingSystem -like \'*Server*\'"', description: 'List all servers.' },
      { command: 'Test-ComputerSecureChannel -Repair', description: 'Repair a broken machine-account trust.' },
      { command: 'Reset-ComputerMachinePassword', description: 'Reset the computer account password.' },
      { command: 'Remove-ADComputer -Identity OLD-PC -Confirm:$false', description: 'Delete a stale computer object.' },
      { command: 'Get-ADComputer -Filter * -Properties LastLogonDate | Where LastLogonDate -lt (Get-Date).AddDays(-90)', description: 'Find stale computer accounts.' },
    ],
  },
  {
    id: 'trust',
    title: 'Trust Relationships',
    entries: [
      { command: 'Get-ADTrust -Filter *', description: 'List all domain/forest trusts.' },
      { command: 'netdom trust dom.local /domain:other.local /verify', description: 'Verify a trust (CMD).' },
      { command: 'nltest /domain_trusts', description: 'Enumerate trusted domains (CMD).' },
      { command: 'Get-ADTrust -Identity other.local | Select Direction,TrustType', description: 'Inspect trust direction/type.' },
    ],
  },
  {
    id: 'recon',
    title: 'Common AD Recon Commands',
    entries: [
      { command: 'whoami /all', description: 'Current user, groups, privileges and SIDs.' },
      { command: 'net group "Domain Admins" /domain', description: 'Who is a Domain Admin.' },
      { command: 'Get-ADUser -Filter * -Properties ServicePrincipalName | ? {$_.ServicePrincipalName}', description: 'Kerberoastable accounts.' },
      { command: 'Get-ADUser -Filter {DoesNotRequirePreAuth -eq $true}', description: 'AS-REP roastable accounts.' },
      { command: 'Get-ADUser -Filter * -Properties AdminCount | ? AdminCount -eq 1', description: 'Protected/privileged accounts.' },
      { command: 'setspn -T dom.local -Q */*', description: 'Enumerate all SPNs in the domain (CMD).' },
      { command: 'Get-ADObject -Filter \'objectClass -eq "trustedDomain"\'', description: 'Discover trust objects.' },
      { command: '([adsisearcher]"(&(objectCategory=user))").FindAll()', description: 'ADSI fallback when the AD module is unavailable.' },
    ],
  },
  {
    id: 'troubleshoot',
    title: 'Troubleshooting',
    entries: [
      { command: 'dcdiag /v', description: 'Comprehensive DC health diagnostics (CMD).' },
      { command: 'repadmin /replsummary', description: 'AD replication summary across DCs.' },
      { command: 'repadmin /showrepl', description: 'Detailed replication status for a DC.' },
      { command: 'klist', description: 'Show cached Kerberos tickets (purge with `klist purge`).' },
      { command: 'nltest /sc_query:dom.local', description: 'Check the secure channel to a DC.' },
      { command: 'Get-EventLog -LogName Directory Service -Newest 50', description: 'Recent AD service events.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search AD PowerShell, LDAP, recon…" />
</template>
