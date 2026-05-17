<script setup lang="ts">
import { computed, ref } from 'vue';
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

type Distro = 'all' | 'arch' | 'debian' | 'rhel' | 'kali';
type Shell = 'bash' | 'fish';

interface Row { command: string; description: string; example?: string; d?: Distro[]; sh?: Shell }
interface Group { id: string; title: string; rows: Row[] }

const distro = ref<Distro>('all');
const shell = ref<Shell>('bash');
const distroOpts = [
  { label: 'All / General', value: 'all' },
  { label: 'Arch / Pacman', value: 'arch' },
  { label: 'Ubuntu / Debian', value: 'debian' },
  { label: 'RHEL / Fedora', value: 'rhel' },
  { label: 'Kali', value: 'kali' },
];
const shellOpts = [{ label: 'Bash', value: 'bash' }, { label: 'Fish', value: 'fish' }];

const distroLabel: Record<Distro, string> = { all: 'general', arch: 'arch', debian: 'debian', rhel: 'rhel', kali: 'kali' };

const groups: Group[] = [
  {
    id: 'pkg',
    title: 'Package Management',
    rows: [
      // Arch
      { command: 'pacman -S <pkg>', description: 'Install a package.', d: ['arch'] },
      { command: 'pacman -Rns <pkg>', description: 'Remove a package with deps and config.', d: ['arch'] },
      { command: 'pacman -Syu', description: 'Sync repos and upgrade the whole system.', d: ['arch'] },
      { command: 'pacman -Ss <term>', description: 'Search remote repositories.', d: ['arch'] },
      { command: 'pacman -Qe', description: 'List explicitly installed packages.', d: ['arch'] },
      { command: 'pacman -Sc', description: 'Clean the package cache.', d: ['arch'] },
      { command: 'yay -S <aur-pkg>', description: 'Install from the AUR (yay helper).', d: ['arch'] },
      // Debian / Ubuntu / Kali
      { command: 'apt install <pkg>', description: 'Install a package.', d: ['debian', 'kali'] },
      { command: 'apt remove --purge <pkg>', description: 'Remove a package and its config.', d: ['debian', 'kali'] },
      { command: 'apt update && apt upgrade', description: 'Refresh indexes and upgrade packages.', d: ['debian', 'kali'] },
      { command: 'apt search <term>', description: 'Search available packages.', d: ['debian', 'kali'] },
      { command: 'apt list --installed', description: 'List installed packages.', d: ['debian', 'kali'] },
      { command: 'apt autoremove && apt clean', description: 'Remove orphans and clean the cache.', d: ['debian', 'kali'] },
      { command: 'dpkg -i pkg.deb', description: 'Install a local .deb (fix deps: apt -f install).', d: ['debian', 'kali'] },
      { command: 'apt full-upgrade', description: 'Kali: dist-style upgrade (recommended on rolling Kali).', d: ['kali'] },
      // RHEL / Fedora
      { command: 'dnf install <pkg>', description: 'Install a package.', d: ['rhel'] },
      { command: 'dnf remove <pkg>', description: 'Remove a package.', d: ['rhel'] },
      { command: 'dnf upgrade --refresh', description: 'Upgrade all packages.', d: ['rhel'] },
      { command: 'dnf search <term>', description: 'Search packages.', d: ['rhel'] },
      { command: 'dnf list installed', description: 'List installed packages.', d: ['rhel'] },
      { command: 'rpm -ivh pkg.rpm', description: 'Install a local .rpm.', d: ['rhel'] },
      { command: 'dnf clean all', description: 'Clean DNF caches.', d: ['rhel'] },
    ],
  },
  {
    id: 'repos',
    title: 'Package Sources / Repos',
    rows: [
      { command: '/etc/pacman.conf  +  /etc/pacman.d/mirrorlist', description: 'Pacman config and mirror list. Enable [multilib] here.', d: ['arch'] },
      { command: 'reflector --latest 20 --sort rate --save /etc/pacman.d/mirrorlist', description: 'Rank and save the fastest mirrors.', d: ['arch'] },
      { command: 'add-apt-repository ppa:user/ppa', description: 'Add a PPA (Ubuntu).', d: ['debian', 'kali'] },
      { command: '/etc/apt/sources.list  +  /etc/apt/sources.list.d/', description: 'APT repository definitions.', d: ['debian', 'kali'] },
      { command: 'apt-key / signed-by=...gpg', description: 'Repo signing keys (use signed-by, apt-key is deprecated).', d: ['debian', 'kali'] },
      { command: 'dnf config-manager --add-repo <url>', description: 'Add a DNF repo.', d: ['rhel'] },
      { command: 'dnf install epel-release', description: 'Enable EPEL on RHEL/CentOS.', d: ['rhel'] },
      { command: '/etc/yum.repos.d/*.repo', description: 'DNF/YUM repository files.', d: ['rhel'] },
    ],
  },
  {
    id: 'fs',
    title: 'File System',
    rows: [
      { command: 'ls -lah', description: 'Long listing, human sizes, including dotfiles.' },
      { command: 'cd -', description: 'Jump back to the previous directory.' },
      { command: 'cp -a src dst', description: 'Archive copy (preserve perms, links, timestamps).' },
      { command: 'mv -i a b', description: 'Move/rename, prompting before overwrite.' },
      { command: 'rm -rf dir/', description: 'Recursively force-delete (dangerous — double-check).' },
      { command: 'mkdir -p a/b/c', description: 'Create nested directories.' },
      { command: 'ln -s target link', description: 'Create a symbolic link.' },
      { command: 'find / -name "*.conf" -type f 2>/dev/null', description: 'Find files by name, silencing errors.' },
      { command: 'find . -mtime -1 -type f', description: 'Files modified in the last 24h.' },
      { command: 'chmod 750 file  /  chmod -R u+rwX dir', description: 'Set permissions (numeric / symbolic recursive).' },
      { command: 'chown -R user:group dir', description: 'Recursively change ownership.' },
      { command: 'stat file', description: 'Show inode, perms and timestamps.' },
    ],
  },
  {
    id: 'proc',
    title: 'Process Management',
    rows: [
      { command: 'ps aux --sort=-%cpu | head', description: 'Top processes by CPU.' },
      { command: 'top  /  htop', description: 'Interactive process monitors.' },
      { command: 'kill -9 <pid>', description: 'Force-kill a process.' },
      { command: 'pkill -f "pattern"', description: 'Kill processes by command-line pattern.' },
      { command: 'pgrep -a sshd', description: 'Find PIDs (and args) by name.' },
      { command: 'command &  /  bg  /  fg', description: 'Run in background / resume background / foreground.' },
      { command: 'nohup cmd &>out.log &', description: 'Run detached, surviving logout.' },
      { command: 'nice -n 10 cmd  /  renice -n 5 -p <pid>', description: 'Start/adjust process priority.' },
      { command: 'jobs -l', description: 'List shell jobs with PIDs.' },
    ],
  },
  {
    id: 'net',
    title: 'Networking',
    rows: [
      { command: 'ip a  /  ip -br a', description: 'Show interfaces/addresses (brief form).' },
      { command: 'ip r  /  ip route get 1.1.1.1', description: 'Routing table / route to a destination.' },
      { command: 'ss -tulpn', description: 'Listening TCP/UDP sockets with processes (modern netstat).' },
      { command: 'netstat -tunap', description: 'Legacy socket listing (net-tools).' },
      { command: 'ping -c4 host', description: 'Send 4 ICMP echoes.' },
      { command: 'traceroute host  /  mtr host', description: 'Path discovery / live path stats.' },
      { command: 'curl -fsSL URL  /  wget -qO- URL', description: 'Fetch a URL to stdout.' },
      { command: 'dig +short A example.com', description: 'Quick DNS lookup.' },
      { command: 'nmap -sV -T4 host', description: 'Service/version scan (Kali ships nmap by default).', d: ['kali', 'all'] },
      { command: 'nc -zv host 22', description: 'Test if a TCP port is open.' },
    ],
  },
  {
    id: 'sysinfo',
    title: 'System Info',
    rows: [
      { command: 'uname -a', description: 'Kernel and architecture.' },
      { command: 'lsb_release -a  /  cat /etc/os-release', description: 'Distribution and version.' },
      { command: 'free -h', description: 'Memory usage.' },
      { command: 'df -h  /  du -sh *', description: 'Disk free / per-directory usage.' },
      { command: 'lscpu  /  nproc', description: 'CPU details / core count.' },
      { command: 'uptime  /  w', description: 'Load average and who is logged in.' },
      { command: 'journalctl -p err -b', description: 'Errors since last boot (systemd journal).' },
      { command: 'dmesg --level=err,warn', description: 'Kernel ring buffer errors/warnings.' },
      { command: 'lspci  /  lsusb  /  lsblk', description: 'PCI / USB / block device inventory.' },
    ],
  },
  {
    id: 'users',
    title: 'User Management',
    rows: [
      { command: 'useradd -m -s /bin/bash user  (Debian: adduser user)', description: 'Create a user with a home directory.' },
      { command: 'passwd user', description: 'Set/change a password.' },
      { command: 'usermod -aG sudo user  (RHEL: -aG wheel)', description: 'Add a user to a privileged group.' },
      { command: 'userdel -r user', description: 'Delete a user and their home.' },
      { command: 'id user  /  groups user', description: 'Show UID/GID and group membership.' },
      { command: 'sudo -l', description: 'List your sudo privileges.' },
      { command: 'visudo', description: 'Safely edit /etc/sudoers (syntax-checked).' },
      { command: 'chage -l user', description: 'View password aging policy.' },
    ],
  },
  {
    id: 'systemd',
    title: 'Systemd / Services',
    rows: [
      { command: 'systemctl status <svc>', description: 'Service state and recent logs.' },
      { command: 'systemctl start|stop|restart <svc>', description: 'Control a service now.' },
      { command: 'systemctl enable --now <svc>', description: 'Enable at boot and start immediately.' },
      { command: 'systemctl disable --now <svc>', description: 'Stop and disable at boot.' },
      { command: 'systemctl list-units --type=service --state=running', description: 'List running services.' },
      { command: 'systemctl daemon-reload', description: 'Reload unit files after editing them.' },
      { command: 'journalctl -u <svc> -f', description: 'Follow a service’s logs.' },
      { command: 'systemctl list-timers', description: 'List active timer units (cron alternative).' },
    ],
  },
  {
    id: 'edit',
    title: 'File Editing',
    rows: [
      { command: 'nano -l file', description: 'Simple editor with line numbers (Debian/Ubuntu default).' },
      { command: 'Ctrl+O, Ctrl+X', description: 'nano: save (write out), then exit.' },
      { command: 'vim file', description: 'Vim (Arch/RHEL minimal installs ship vi).' },
      { command: ':wq  /  :q!', description: 'vim: write & quit / quit discarding changes.' },
      { command: 'sudoedit file  (EDITOR=vim)', description: 'Safely edit a root-owned file as yourself.' },
      { command: 'sed -i "s/old/new/g" file', description: 'In-place stream edit.' },
    ],
  },
  {
    id: 'archive',
    title: 'Archives',
    rows: [
      { command: 'tar czf a.tgz dir/', description: 'Create a gzip tarball.' },
      { command: 'tar xzf a.tgz -C /dst', description: 'Extract a gzip tarball to a directory.' },
      { command: 'tar tf a.tgz', description: 'List archive contents without extracting.' },
      { command: 'tar cJf a.tar.xz dir/', description: 'Create an xz-compressed tarball.' },
      { command: 'zip -r a.zip dir/  /  unzip a.zip', description: 'Create/extract a zip.' },
      { command: 'gzip -k f  /  gunzip f.gz', description: 'Compress (keep original) / decompress.' },
      { command: 'bzip2 -k f  /  bunzip2 f.bz2', description: 'bzip2 compress / decompress.' },
    ],
  },
  {
    id: 'ssh',
    title: 'SSH',
    rows: [
      { command: 'ssh user@host -p 22', description: 'Connect to a remote host.' },
      { command: 'ssh-keygen -t ed25519', description: 'Generate a key pair.' },
      { command: 'ssh-copy-id user@host', description: 'Install your public key remotely.' },
      { command: 'scp -r dir user@host:/path', description: 'Copy files over SSH.' },
      { command: 'ssh -L 8080:localhost:80 user@host', description: 'Local port forward (tunnel).' },
      { command: 'ssh -J bastion user@internal', description: 'Jump through a bastion host.' },
      { command: 'ssh-add ~/.ssh/id_ed25519', description: 'Load a key into the agent.' },
    ],
  },
  {
    id: 'disk',
    title: 'Disk Management',
    rows: [
      { command: 'lsblk -f', description: 'Block devices with filesystems and mountpoints.' },
      { command: 'fdisk -l  /  parted -l', description: 'List partitions.' },
      { command: 'mount /dev/sdb1 /mnt', description: 'Mount a filesystem.' },
      { command: 'umount /mnt', description: 'Unmount.' },
      { command: 'mkfs.ext4 /dev/sdb1', description: 'Create an ext4 filesystem.' },
      { command: 'blkid', description: 'Show UUIDs/types (for /etc/fstab).' },
      { command: 'df -hT  /  du -sh * | sort -h', description: 'Usage by filesystem / largest dirs.' },
      { command: 'smartctl -a /dev/sda', description: 'Drive SMART health.' },
    ],
  },
  {
    id: 'shell',
    title: 'Shell Tips',
    rows: [
      { command: 'export VAR=value', description: 'Set an environment variable.', sh: 'bash' },
      { command: 'alias ll="ls -lah"', description: 'Define an alias (put in ~/.bashrc).', sh: 'bash' },
      { command: 'history | grep cmd  /  !!', description: 'Search history / repeat last command.', sh: 'bash' },
      { command: 'for f in *.txt; do echo "$f"; done', description: 'Bash for-loop.', sh: 'bash' },
      { command: 'cmd1 && cmd2 || cmd3', description: 'Conditional chaining.', sh: 'bash' },
      { command: 'set -x VAR value', description: 'Set an environment variable (fish).', sh: 'fish' },
      { command: 'alias ll "ls -lah"  +  funcsave ll', description: 'Define and persist an alias (fish).', sh: 'fish' },
      { command: 'for f in *.txt; echo $f; end', description: 'Fish for-loop (no $ on loop var assignment).', sh: 'fish' },
      { command: 'history search cmd', description: 'Search history (fish).', sh: 'fish' },
      { command: 'funced myfunc  /  funcsave myfunc', description: 'Edit and persist a function (fish).', sh: 'fish' },
    ],
  },
];

const sections = computed<CheatSection[]>(() =>
  groups
    .map(g => ({
      id: g.id,
      title: g.title,
      entries: g.rows
        .filter((r) => {
          if (r.sh && r.sh !== shell.value) {
            return false;
          }
          if (!r.d) {
            return true; // common / always visible
          }
          if (distro.value === 'all') {
            return true; // general view shows every distro variant
          }
          return r.d.includes(distro.value) || r.d.includes('all');
        })
        .map(r => ({
          command: r.command,
          description: r.description,
          example: r.example,
          tag: r.d && r.d.length === 1 ? distroLabel[r.d[0]] : undefined,
        })),
    }))
    .filter(s => s.entries.length > 0),
);
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search Linux commands across the selected distro & shell…">
    <template #filters>
      <c-buttons-select v-model:value="distro" :options="distroOpts" label="Distro" />
      <c-buttons-select v-model:value="shell" :options="shellOpts" label="Shell" />
    </template>
  </CheatsheetMemo>
</template>
