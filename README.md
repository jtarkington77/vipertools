# ViperTools

> A self-hosted IT & security toolkit for professionals, MSPs, and homelab enthusiasts.

[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)

ViperTools is a fork of [sharevb/it-tools](https://github.com/sharevb/it-tools) (itself forked from [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)) extended and focused for IT professionals, security practitioners, and MSP field work.

## Features

- **353 tools** across 16 categories
- Network analysis and diagnostics
- Cryptography and security tools
- Digital forensics and OSINT
- IT cheatsheets (Nmap, Wireshark, Active Directory, Windows Event IDs, Linux commands, Docker, and more)
- AI toolkit (prompt builder, token counter, MCP server builder)
- Self-hosted, dark teal VenomousViper Labs theme

## Categories

| Category | Tools |
|----------|-------|
| Network | 63 |
| Data | 56 |
| Development | 35 |
| Text | 30 |
| Forensic | 30 |
| Cheatsheets | 28 |
| Crypto/Security | 23 |
| Docker | 16 |
| Images | 13 |
| Web | 13 |
| Date/Time | 8 |
| PDF | 9 |
| AI | 9 |
| Barcodes | 8 |
| OSINT | 7 |
| Generators | 5 |

## Self-Hosting

### Quick start with Docker

```yaml
services:
  vipertools:
    image: vipertools:latest
    container_name: vipertools
    restart: unless-stopped
    ports:
      - "8083:8080"
```

### Build from source

```bash
git clone https://github.com/jtarkington77/vipertools.git
cd vipertools
pnpm install
pnpm build
docker build -t vipertools:latest .
```

### Full stack (with backend services)

Some network tools require companion backend services for ping, traceroute, DNS lookups, WHOIS, and SSL checks.
See `network-extra/` for the companion FastAPI service.

```bash
docker compose up -d
```

## Backend Services

| Service | Purpose |
|---------|---------|
| network-utils-ws | DNS, WHOIS, SSL, reverse DNS |
| network-extra | Ping, traceroute, banner grabbing, HTTP headers |
| ws-tcp-udp-bridge | TCP/UDP port testing |

## License

GPL-3.0 — inherited from upstream.

## Credits

- [sharevb/it-tools](https://github.com/sharevb/it-tools)
- [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)
