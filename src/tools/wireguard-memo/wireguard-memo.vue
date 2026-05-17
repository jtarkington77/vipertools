<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'install',
    title: 'Installation',
    entries: [
      { command: 'apt install wireguard', description: 'Debian/Ubuntu install.' },
      { command: 'dnf install wireguard-tools', description: 'RHEL/Fedora install.' },
      { command: 'pacman -S wireguard-tools', description: 'Arch install.' },
      { command: 'apk add wireguard-tools', description: 'Alpine install.' },
      { command: 'modprobe wireguard && lsmod | grep wireguard', description: 'Load and verify the kernel module.' },
      { command: 'wg --version', description: 'Confirm the wireguard-tools version.' },
    ],
  },
  {
    id: 'keys',
    title: 'Key Generation',
    entries: [
      { command: 'wg genkey | tee privatekey | wg pubkey > publickey', description: 'Generate a private key and derive the public key.' },
      { command: 'wg genkey > privatekey', description: 'Generate just a private key.' },
      { command: 'wg pubkey < privatekey', description: 'Derive a public key from a private key.' },
      { command: 'wg genpsk > psk', description: 'Generate a pre-shared key (extra symmetric layer).' },
      { command: 'umask 077; wg genkey ...', description: 'Always create key files with restrictive permissions.' },
    ],
  },
  {
    id: 'config',
    title: 'Configuration File Reference (/etc/wireguard/wg0.conf)',
    entries: [
      { command: '[Interface]', description: 'Local node section header.' },
      { command: 'PrivateKey = <base64>', description: 'This node’s private key.' },
      { command: 'Address = 10.10.0.1/24', description: 'The tunnel IP/mask for this node.' },
      { command: 'ListenPort = 51820', description: 'UDP port to listen on (servers/always-on peers).' },
      { command: 'DNS = 1.1.1.1', description: 'DNS pushed to the client (wg-quick clients).' },
      { command: '[Peer]', description: 'Remote peer section header (repeatable).' },
      { command: 'PublicKey = <base64>', description: 'The peer’s public key.' },
      { command: 'PresharedKey = <base64>', description: 'Optional shared symmetric key for the peer.' },
      { command: 'AllowedIPs = 10.10.0.2/32', description: 'IPs routed to this peer (cryptokey routing).' },
      { command: 'Endpoint = vpn.example.com:51820', description: 'Where to reach the peer.' },
      { command: 'PersistentKeepalive = 25', description: 'Keepalive (seconds) to traverse NAT.' },
    ],
  },
  {
    id: 'interface',
    title: 'Interface Management',
    entries: [
      { command: 'wg-quick up wg0', description: 'Bring the tunnel up from /etc/wireguard/wg0.conf.' },
      { command: 'wg-quick down wg0', description: 'Tear the tunnel down.' },
      { command: 'systemctl enable --now wg-quick@wg0', description: 'Start at boot and now.' },
      { command: 'wg show', description: 'Show all interfaces, peers, handshakes, transfer.' },
      { command: 'wg show wg0 latest-handshakes', description: 'Last handshake time per peer (health check).' },
      { command: 'wg show wg0 transfer', description: 'Rx/Tx bytes per peer.' },
      { command: 'wg showconf wg0', description: 'Dump the running configuration.' },
    ],
  },
  {
    id: 'peer',
    title: 'Peer Configuration (live)',
    entries: [
      { command: 'wg set wg0 peer <pub> allowed-ips 10.10.0.5/32', description: 'Add/modify a peer at runtime.' },
      { command: 'wg set wg0 peer <pub> endpoint 1.2.3.4:51820', description: 'Set a peer endpoint live.' },
      { command: 'wg set wg0 peer <pub> remove', description: 'Remove a peer.' },
      { command: 'wg set wg0 peer <pub> persistent-keepalive 25', description: 'Set keepalive on a peer live.' },
      { command: 'wg-quick save wg0', description: 'Persist live changes back to the config file.' },
    ],
  },
  {
    id: 'routing',
    title: 'Routing',
    entries: [
      { command: 'AllowedIPs = 0.0.0.0/0, ::/0', description: 'Full-tunnel — route ALL traffic through the VPN.' },
      { command: 'AllowedIPs = 10.0.0.0/8', description: 'Split-tunnel — only route specific networks.' },
      { command: 'sysctl -w net.ipv4.ip_forward=1', description: 'Enable IP forwarding on a gateway/server.' },
      { command: 'PostUp = iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE', description: 'NAT client traffic out (exit node).' },
      { command: 'PostDown = iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE', description: 'Remove the NAT rule on shutdown.' },
      { command: 'ip route show table all | grep wg0', description: 'Inspect routes wg-quick installed.' },
    ],
  },
  {
    id: 'troubleshoot',
    title: 'Troubleshooting',
    entries: [
      { command: 'wg show wg0 latest-handshakes', description: 'No recent handshake ⇒ keys/endpoint/firewall issue.' },
      { command: 'ufw allow 51820/udp', description: 'Open the WireGuard UDP port.' },
      { command: 'tcpdump -ni eth0 udp port 51820', description: 'Confirm handshake packets arrive.' },
      { command: 'ip a show wg0', description: 'Verify the interface has its tunnel address.' },
      { command: 'wg-quick down wg0 && wg-quick up wg0', description: 'Cycle the tunnel after a config change.' },
      { command: 'journalctl -u wg-quick@wg0', description: 'Read wg-quick service logs.' },
      { command: 'Check AllowedIPs overlap', description: 'Overlapping AllowedIPs across peers breaks routing.' },
    ],
  },
  {
    id: 'setups',
    title: 'Common Setups',
    entries: [
      { command: 'Road warrior: client AllowedIPs=0.0.0.0/0 ; server AllowedIPs=10.10.0.2/32', description: 'Single remote user, all traffic via server.' },
      { command: 'Site-to-site: each side AllowedIPs = the other’s subnet', description: 'Link two networks; enable ip_forward both ends.' },
      { command: 'Exit node: server PostUp MASQUERADE + ip_forward; client 0.0.0.0/0', description: 'Use the server as an internet exit.' },
      { command: 'Hub-and-spoke: hub lists every spoke as a [Peer]', description: 'Central concentrator; spokes only peer the hub.' },
      { command: 'PersistentKeepalive = 25 on NATed peers', description: 'Keeps NAT mappings alive for inbound reachability.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search WireGuard config, wg commands, setups…" />
</template>
