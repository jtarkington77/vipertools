<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'display',
    title: 'Display Filters (Basics)',
    entries: [
      { command: 'ip.addr == 10.0.0.5', description: 'Traffic to OR from a host.' },
      { command: 'ip.src == 10.0.0.5 && ip.dst == 8.8.8.8', description: 'Traffic from a specific source to a specific destination.' },
      { command: 'tcp.port == 443', description: 'Any TCP traffic on port 443 (src or dst).' },
      { command: '!(arp || icmp || dns)', description: 'Exclude noisy protocols to focus on the interesting traffic.' },
      { command: 'frame contains "password"', description: 'Frames whose bytes contain a literal string.' },
      { command: 'frame.len > 1400', description: 'Large frames (possible bulk transfer / tunneling).' },
      { command: 'tcp.stream eq 3', description: 'Isolate a single TCP conversation by stream index.' },
    ],
  },
  {
    id: 'capture',
    title: 'Capture Filters (BPF)',
    entries: [
      { command: 'host 10.0.0.5', description: 'Capture only traffic involving a host (BPF syntax).' },
      { command: 'net 10.0.0.0/24', description: 'Capture a whole subnet.' },
      { command: 'port 53', description: 'Capture only port 53 (DNS).' },
      { command: 'tcp port 80 or tcp port 443', description: 'Capture web traffic only.' },
      { command: 'not arp and not broadcast', description: 'Drop ARP/broadcast noise at capture time.' },
      { command: 'tcp[tcpflags] & (tcp-syn) != 0', description: 'Capture only packets with the SYN flag set.' },
    ],
  },
  {
    id: 'protocol',
    title: 'Protocol Filters',
    entries: [
      { command: 'http', description: 'Show only HTTP packets.' },
      { command: 'dns', description: 'Show only DNS packets.' },
      { command: 'tls or ssl', description: 'Show only TLS/SSL packets.' },
      { command: 'smb2', description: 'Show SMB2 traffic (Windows file sharing / lateral movement).' },
      { command: 'kerberos', description: 'Show Kerberos traffic (AS-REP / TGS for hunting).' },
      { command: 'ldap', description: 'Show LDAP queries (AD enumeration).' },
      { command: 'icmp', description: 'Show ICMP (ping, unreachable, possible tunneling).' },
    ],
  },
  {
    id: 'ipport',
    title: 'IP / Port Filters',
    entries: [
      { command: 'ip.addr == 192.168.0.0/16', description: 'Match an entire CIDR range.' },
      { command: 'tcp.port in {80 443 8080}', description: 'Match a set of ports.' },
      { command: 'tcp.dstport >= 1024', description: 'Match a port range with comparison operators.' },
      { command: 'eth.addr == 00:11:22:33:44:55', description: 'Filter by MAC address.' },
      { command: 'ipv6.addr == fe80::1', description: 'Filter IPv6 traffic.' },
    ],
  },
  {
    id: 'http',
    title: 'HTTP Filters',
    entries: [
      { command: 'http.request.method == "POST"', description: 'Only HTTP POST requests (form / credential submission).' },
      { command: 'http.response.code == 401', description: 'HTTP 401 Unauthorized responses.' },
      { command: 'http.host contains "example.com"', description: 'Requests to a specific host.' },
      { command: 'http.request.uri contains "admin"', description: 'Requests to interesting URIs.' },
      { command: 'http.user_agent contains "curl"', description: 'Filter by User-Agent (tooling detection).' },
      { command: 'http.authorization', description: 'Requests carrying an Authorization header.' },
    ],
  },
  {
    id: 'dns',
    title: 'DNS Filters',
    entries: [
      { command: 'dns.flags.response == 0', description: 'DNS queries only (no responses).' },
      { command: 'dns.qry.name contains "xyz"', description: 'Queries for a specific domain substring.' },
      { command: 'dns.qry.type == 16', description: 'TXT record queries (often C2 / exfil).' },
      { command: 'dns.count.answers == 0', description: 'Queries that returned no answer (NXDOMAIN hunting).' },
      { command: 'frame.len > 512 && dns', description: 'Unusually large DNS (possible tunneling).' },
    ],
  },
  {
    id: 'tcpflags',
    title: 'TCP Flags & State',
    entries: [
      { command: 'tcp.flags.syn == 1 && tcp.flags.ack == 0', description: 'SYN packets — connection attempts / port scans.' },
      { command: 'tcp.flags.reset == 1', description: 'RST packets — refused/closed connections.' },
      { command: 'tcp.analysis.retransmission', description: 'Retransmissions — packet loss / network issues.' },
      { command: 'tcp.analysis.zero_window', description: 'Zero-window — receiver overwhelmed.' },
      { command: 'tcp.flags == 0x029', description: 'Xmas-style flag combination (FIN+PSH+URG).' },
      { command: 'tcp.analysis.flags', description: 'All packets Wireshark flagged with TCP analysis warnings.' },
    ],
  },
  {
    id: 'investigation',
    title: 'Common Investigation Recipes',
    entries: [
      { command: 'http.request || (tcp.port == 80 && tcp.flags.push == 1)', description: 'Find all HTTP requests, including non-standard ports.' },
      { command: 'dns.flags.response == 0', description: 'List every DNS query made (recon / beaconing).' },
      { command: 'tcp.flags.syn == 1 && tcp.flags.ack == 0 && tcp.analysis.retransmission', description: 'Failed TCP connections (host down / filtered).' },
      { command: 'tcp.len > 1000', description: 'Large transfers — possible data exfiltration.' },
      { command: 'ip.addr == <suspect> && !(ssdp || mdns)', description: 'All traffic for a suspect host, minus local noise.' },
      { command: 'http.authbasic || ftp.request.command == "PASS" || telnet', description: 'Cleartext credential capture patterns.' },
      { command: 'tcp.flags.syn==1 && tcp.flags.ack==0 && tcp.window_size <= 1024', description: 'Likely Nmap-style stealth scan signature.' },
      { command: 'tshark -r capture.pcap -Y "http.request" -T fields -e http.host', description: 'Extract all requested hosts from a pcap (CLI).' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search Wireshark display & capture filters…" />
</template>
