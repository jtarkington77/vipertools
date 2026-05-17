<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'basic',
    title: 'Basic Connection',
    entries: [
      { command: 'ssh user@host', description: 'Connect to a host as a user (default port 22).' },
      { command: 'ssh -p 2222 user@host', description: 'Connect on a non-standard port.' },
      { command: 'ssh -i ~/.ssh/id_ed25519 user@host', description: 'Use a specific identity (private key).' },
      { command: 'ssh user@host "uptime && df -h"', description: 'Run a command on the remote host and exit.' },
      { command: 'ssh -t user@host "sudo -i"', description: 'Force a pseudo-TTY (needed for interactive sudo).' },
      { command: 'ssh -v user@host', description: 'Verbose output for debugging (-vv / -vvv for more).' },
      { command: 'ssh -J jump@bastion user@internal', description: 'Connect via a jump host (ProxyJump).' },
    ],
  },
  {
    id: 'keys',
    title: 'Key Management',
    entries: [
      { command: 'ssh-keygen -t ed25519 -C "you@host"', description: 'Generate a modern Ed25519 key pair.' },
      { command: 'ssh-keygen -t rsa -b 4096 -C "you@host"', description: 'Generate a 4096-bit RSA key pair.' },
      { command: 'ssh-copy-id user@host', description: 'Install your public key into the remote authorized_keys.' },
      { command: 'ssh-copy-id -i key.pub -p 2222 user@host', description: 'Copy a specific key over a custom port.' },
      { command: 'ssh-keygen -p -f ~/.ssh/id_ed25519', description: 'Add or change the passphrase on a private key.' },
      { command: 'ssh-keygen -y -f id_ed25519 > id_ed25519.pub', description: 'Regenerate the public key from a private key.' },
      { command: 'ssh-keygen -lf id_ed25519.pub', description: 'Show a key fingerprint (-E md5 for legacy format).' },
      { command: 'ssh-add ~/.ssh/id_ed25519', description: 'Add a key to the running ssh-agent.' },
      { command: 'ssh-add -l', description: 'List keys currently held by the agent.' },
    ],
  },
  {
    id: 'config',
    title: 'SSH Config (~/.ssh/config)',
    entries: [
      { command: 'Host myserver', description: 'Define an alias block; connect with `ssh myserver`.' },
      { command: '  HostName 203.0.113.10', description: 'The real address/DNS name for the alias.' },
      { command: '  User deploy', description: 'Default username for this host.' },
      { command: '  Port 2222', description: 'Default port for this host.' },
      { command: '  IdentityFile ~/.ssh/id_ed25519', description: 'Key to use for this host.' },
      { command: '  ProxyJump bastion', description: 'Reach this host through a bastion automatically.' },
      { command: '  ForwardAgent yes', description: 'Forward the ssh-agent (use sparingly — trust required).' },
      { command: '  ServerAliveInterval 60', description: 'Keepalive to stop idle disconnects.' },
    ],
  },
  {
    id: 'tunnel',
    title: 'Tunneling / Port Forwarding',
    entries: [
      { command: 'ssh -L 8080:localhost:80 user@host', description: 'Local forward: localhost:8080 → host:80.' },
      { command: 'ssh -L 5432:db.internal:5432 user@bastion', description: 'Local forward to a third host via the SSH server.' },
      { command: 'ssh -R 9000:localhost:3000 user@host', description: 'Remote forward: host:9000 → your localhost:3000.' },
      { command: 'ssh -D 1080 user@host', description: 'Dynamic SOCKS5 proxy on local port 1080.' },
      { command: 'ssh -fN -L 8080:localhost:80 user@host', description: 'Background tunnel with no remote command (-f -N).' },
      { command: 'ssh -O exit -S /path/ctl user@host', description: 'Tear down a multiplexed master connection.' },
    ],
  },
  {
    id: 'proxyjump',
    title: 'ProxyJump / Bastion Host',
    entries: [
      { command: 'ssh -J bastion user@target', description: 'Basic ProxyJump — transparently hop through one bastion to reach the target.', example: 'ssh -J jump.example.com web01.internal' },
      { command: 'ssh -J bastion1,bastion2 user@target', description: 'Multi-hop ProxyJump — chain through several bastions in order.', example: 'ssh -J edge.dmz,jump.internal db01.internal' },
      { command: 'Host target\n  HostName 10.0.0.10\n  User deploy\n  ProxyJump bastion', description: 'SSH config ProxyJump entry — make every connection to the alias hop automatically.', example: 'ssh target' },
      { command: 'ssh -D 1080 -J bastion user@target', description: 'Dynamic SOCKS5 tunnel established through the bastion (proxy browsers/tools via 127.0.0.1:1080).' },
      { command: 'scp -o ProxyJump=bastion file user@target:/path/', description: 'SCP a file to an internal host through the bastion.' },
      { command: 'rsync -avz -e "ssh -J bastion" src/ user@target:/dst/', description: 'rsync through a bastion using a custom SSH transport.' },
      { command: 'ssh -o ProxyJump=user@bastion:2222 user@target', description: 'ProxyJump with an explicit bastion user and non-standard port.' },
      { command: 'Match Host *.internal\n  ProxyJump bastion\n  ForwardAgent no', description: 'Scope ProxyJump to a host pattern and keep agent forwarding off through the bastion.' },
      { command: '# Bastion hardening checklist', description: 'Bastion host hardening: PermitRootLogin no; PasswordAuthentication no (keys only); AllowTcpForwarding yes but PermitTunnel no; AllowUsers/AllowGroups allow-list; ForceCommand /usr/sbin/nologin for jump-only accounts; MFA (e.g. pam_google_authenticator); short ClientAliveInterval; full session logging/auditd; minimal packages; dedicated VLAN/security group; fail2ban on sshd.' },
    ],
  },
  {
    id: 'scp',
    title: 'SCP / SFTP',
    entries: [
      { command: 'scp file user@host:/path/', description: 'Copy a local file to a remote path.' },
      { command: 'scp user@host:/path/file .', description: 'Copy a remote file locally.' },
      { command: 'scp -r dir/ user@host:/path/', description: 'Recursively copy a directory.' },
      { command: 'scp -P 2222 file user@host:/tmp', description: 'SCP over a custom port (capital -P).' },
      { command: 'rsync -avz -e ssh src/ user@host:/dst/', description: 'Efficient sync over SSH (resumable, delta transfer).' },
      { command: 'sftp user@host', description: 'Start an interactive SFTP session (get/put/ls).' },
    ],
  },
  {
    id: 'hardening',
    title: 'SSH Hardening (sshd_config)',
    entries: [
      { command: 'PermitRootLogin no', description: 'Disable direct root login.' },
      { command: 'PasswordAuthentication no', description: 'Force key-based auth only.' },
      { command: 'PubkeyAuthentication yes', description: 'Ensure public-key auth is enabled.' },
      { command: 'AllowUsers deploy admin', description: 'Whitelist which users may log in.' },
      { command: 'Port 2222', description: 'Move off port 22 to cut log noise (not real security alone).' },
      { command: 'MaxAuthTries 3', description: 'Limit auth attempts per connection.' },
      { command: 'X11Forwarding no', description: 'Disable X11 forwarding unless required.' },
      { command: 'ClientAliveInterval 300', description: 'Drop idle sessions after inactivity.' },
      { command: 'sudo sshd -t', description: 'Validate sshd_config syntax before restarting.' },
    ],
  },
  {
    id: 'troubleshoot',
    title: 'Troubleshooting',
    entries: [
      { command: 'ssh -vvv user@host', description: 'Maximum verbosity to diagnose auth/connection issues.' },
      { command: 'ssh-keygen -R host', description: 'Remove a stale host key after a server rebuild.' },
      { command: 'chmod 600 ~/.ssh/id_ed25519', description: 'Fix "permissions too open" — private keys must be 600.' },
      { command: 'chmod 700 ~/.ssh', description: 'The .ssh directory must be 700.' },
      { command: 'ssh -o StrictHostKeyChecking=accept-new user@host', description: 'Auto-accept new host keys (first connect automation).' },
      { command: 'ssh -o IdentitiesOnly=yes -i key user@host', description: 'Only offer the specified key (avoid "too many auth failures").' },
    ],
  },
  {
    id: 'oneliners',
    title: 'Common One-Liners',
    entries: [
      { command: 'cat ~/.ssh/id_ed25519.pub | ssh user@host "cat >> ~/.ssh/authorized_keys"', description: 'Manually install a public key.' },
      { command: 'ssh user@host "tar czf - /data" > backup.tgz', description: 'Stream a remote tarball to a local file.' },
      { command: 'tar czf - dir/ | ssh user@host "tar xzf - -C /dst"', description: 'Pipe a local directory straight into the remote host.' },
      { command: 'ssh user@host "cat /var/log/syslog" | grep error', description: 'Grep a remote log without copying it.' },
      { command: 'while true; do ssh user@host uptime; sleep 5; done', description: 'Crude availability monitor.' },
      { command: 'ssh -o ConnectTimeout=5 user@host true && echo UP', description: 'Scripted reachability check.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search SSH commands, config, tunnels…" />
</template>
