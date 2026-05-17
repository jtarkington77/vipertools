<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'scan-types',
    title: 'Scan Types',
    entries: [
      { command: '-sS', description: 'TCP SYN ("half-open") scan — fast and stealthy, the default for privileged users.', example: 'nmap -sS 10.0.0.5' },
      { command: '-sT', description: 'TCP connect scan — full 3-way handshake, used when raw sockets are unavailable.' },
      { command: '-sU', description: 'UDP scan — slow but finds DNS, SNMP, DHCP and other UDP services.', example: 'nmap -sU --top-ports 50 10.0.0.5' },
      { command: '-sA', description: 'TCP ACK scan — maps firewall rulesets (filtered vs unfiltered).' },
      { command: '-sN / -sF / -sX', description: 'Null, FIN and Xmas scans — stealthy probes that can bypass simple filters.' },
      { command: '-sW', description: 'TCP Window scan — like ACK but infers open ports from window size.' },
      { command: '-sn', description: 'Ping scan only — host discovery without port scanning.', example: 'nmap -sn 10.0.0.0/24' },
      { command: '-sV', description: 'Service/version detection on open ports.' },
      { command: '-sC', description: 'Run the default safe NSE script set (equivalent to --script=default).' },
    ],
  },
  {
    id: 'host-discovery',
    title: 'Host Discovery',
    entries: [
      { command: '-PE', description: 'ICMP echo request ping.' },
      { command: '-PP', description: 'ICMP timestamp ping (useful when echo is blocked).' },
      { command: '-PM', description: 'ICMP address-mask ping.' },
      { command: '-PS<ports>', description: 'TCP SYN ping to the given ports.', example: 'nmap -PS22,80,443 10.0.0.5' },
      { command: '-PA<ports>', description: 'TCP ACK ping to the given ports.' },
      { command: '-PU<ports>', description: 'UDP ping to the given ports.' },
      { command: '-PR', description: 'ARP ping — fastest/most reliable on a local LAN.' },
      { command: '-Pn', description: 'Skip host discovery — treat all hosts as online (scan through ping blocks).' },
      { command: '-n / -R', description: 'Never do DNS resolution / always resolve DNS.' },
    ],
  },
  {
    id: 'port-spec',
    title: 'Port Specification',
    entries: [
      { command: '-p 80', description: 'Scan a single port.' },
      { command: '-p 1-65535  /  -p-', description: 'Scan all 65535 TCP ports.', example: 'nmap -p- 10.0.0.5' },
      { command: '-p U:53,T:80,443', description: 'Mix UDP and TCP ports in one scan.' },
      { command: '--top-ports 100', description: 'Scan the N most common ports.' },
      { command: '-F', description: 'Fast mode — scan the top 100 ports.' },
      { command: '-r', description: 'Scan ports sequentially instead of randomized order.' },
    ],
  },
  {
    id: 'service-os',
    title: 'Service / Version & OS Detection',
    entries: [
      { command: '-sV --version-intensity 9', description: 'Maximum-intensity version detection.' },
      { command: '-sV --version-light', description: 'Lighter, faster version detection (intensity 2).' },
      { command: '-O', description: 'Enable OS fingerprinting.' },
      { command: '-O --osscan-guess', description: 'Aggressively guess the OS when no exact match is found.' },
      { command: '-A', description: 'Aggressive: OS detection, version, default scripts and traceroute.', example: 'nmap -A 10.0.0.5' },
    ],
  },
  {
    id: 'timing',
    title: 'Timing & Performance',
    entries: [
      { command: '-T0 … -T5', description: 'Timing template: 0 paranoid (IDS-evasion) → 5 insane (very fast/loud).', example: 'nmap -T4 10.0.0.5' },
      { command: '--min-rate <pps>', description: 'Send packets no slower than the given rate.', example: 'nmap --min-rate 1000 -p- 10.0.0.5' },
      { command: '--max-rate <pps>', description: 'Cap the packet rate (be gentle / avoid detection).' },
      { command: '--host-timeout 30m', description: 'Give up on a host after the timeout.' },
      { command: '--max-retries 2', description: 'Limit probe retransmissions for speed.' },
    ],
  },
  {
    id: 'output',
    title: 'Output Formats',
    entries: [
      { command: '-oN file.nmap', description: 'Normal human-readable output.' },
      { command: '-oG file.gnmap', description: 'Greppable output (good for awk/grep pipelines).' },
      { command: '-oX file.xml', description: 'XML output (feed into other tools / Metasploit db_import).' },
      { command: '-oA basename', description: 'Output in normal, greppable and XML at once.', example: 'nmap -A -oA scan_results 10.0.0.5' },
      { command: '-v / -vv / -d', description: 'Increase verbosity / debugging.' },
      { command: '--reason', description: 'Show why a port is in a given state.' },
      { command: '--open', description: 'Only show open (or possibly open) ports.' },
    ],
  },
  {
    id: 'evasion',
    title: 'Firewall / IDS Evasion',
    entries: [
      { command: '-f / --mtu 16', description: 'Fragment packets / set a custom MTU to slip past filters.' },
      { command: '-D RND:10', description: 'Decoy scan — spoof 10 random decoy source addresses.', example: 'nmap -D RND:10 10.0.0.5' },
      { command: '-S <ip>', description: 'Spoof the source IP address.' },
      { command: '-g <port> / --source-port', description: 'Use a fixed source port (e.g. 53/88) to bypass weak rules.' },
      { command: '--data-length 50', description: 'Append random data to packets to change signatures.' },
      { command: '--spoof-mac 0', description: 'Spoof the MAC address (0 = random vendor).' },
      { command: '--badsum', description: 'Send packets with a bad checksum to detect crude filtering.' },
    ],
  },
  {
    id: 'nse',
    title: 'NSE Scripts',
    entries: [
      { command: '--script=default  (-sC)', description: 'Run the default safe script category.' },
      { command: '--script=vuln', description: 'Run all vulnerability-detection scripts.', example: 'nmap -sV --script=vuln 10.0.0.5' },
      { command: '--script=safe', description: 'Run only scripts marked safe (non-intrusive).' },
      { command: '--script "http-*"', description: 'Run all scripts matching a wildcard.' },
      { command: '--script=smb-os-discovery', description: 'Identify OS/host details over SMB.' },
      { command: '--script=ssl-enum-ciphers -p 443', description: 'Enumerate supported TLS ciphers/protocols.' },
      { command: '--script-args <args>', description: 'Pass arguments to scripts.', example: 'nmap --script http-brute --script-args userdb=users.txt' },
      { command: '--script-help "<name>"', description: 'Show documentation for a script.' },
      { command: 'nmap --script-updatedb', description: 'Rebuild the NSE script database.' },
    ],
  },
  {
    id: 'recipes',
    title: 'Common Scan Recipes',
    entries: [
      { command: 'nmap -T4 -F <target>', description: 'Quick scan — top 100 ports, fast timing.' },
      { command: 'nmap -p- -T4 -v <target>', description: 'Full TCP port scan (all 65535 ports).' },
      { command: 'nmap -sV -sC -p- -T4 <target>', description: 'Full port + service + default scripts (thorough enumeration).' },
      { command: 'nmap -sV --script=vuln <target>', description: 'Vulnerability scan with version detection.' },
      { command: 'nmap -sS -T2 -f -D RND:5 <target>', description: 'Stealth scan — slow, fragmented, with decoys.' },
      { command: 'nmap -sU --top-ports 200 -T4 <target>', description: 'Top-200 UDP service scan.' },
      { command: 'nmap -O --osscan-guess <target>', description: 'OS detection with aggressive guessing.' },
      { command: 'nmap -A -T4 -oA full_scan <target>', description: 'Aggressive all-in-one scan, saved in all formats.' },
      { command: 'nmap -sn 10.0.0.0/24', description: 'Network sweep — which hosts are alive.' },
      { command: 'nmap -p 445 --script smb-vuln-ms17-010 <target>', description: 'Check for EternalBlue (MS17-010).' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search Nmap flags, scripts, recipes…" />
</template>
