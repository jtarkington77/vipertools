# ViperTools

**VenomousViper Labs** | IT & Security Toolkit

A self-hosted web toolkit built for IT professionals, MSPs, and security
practitioners. Forked from
[sharevb/it-tools](https://github.com/sharevb/it-tools) and extended with a
focus on network analysis, security operations, digital forensics, and IT
field work.

353 tools across 16 categories, 100% client-side except where a clearly
labelled companion backend is required.

## Categories & Tool Count
- Network — 63 tools
- Crypto/Security — 23 tools
- Development — 35 tools
- Docker — 16 tools
- Cheatsheets — 28 tools
- Forensic — 30 tools
- OSINT — 7 tools
- AI — 9 tools
- Data — 56 tools
- Date/Time — 8 tools
- Text — 30 tools
- Images — 13 tools
- Web — 13 tools
- PDF — 9 tools
- Barcodes — 8 tools
- Generators — 5 tools

## Self-Hosting

### Docker Compose
```yaml
services:
  vipertools:
    image: vipertools:latest
    container_name: vipertools
    restart: unless-stopped
    ports:
      - "127.0.0.1:8083:8080"
```

### Build from source
```bash
git clone https://gitea.jtark77.xyz/jtark/ViperTools
cd ViperTools
pnpm install
pnpm build
docker build -t vipertools:latest .
```

## Backend Services
Some tools require companion backend services:
- network-utils-ws — DNS, WHOIS, SSL, reverse DNS lookups
- network-extra — Ping, traceroute, banner grabbing, HTTP header inspection

See docker-compose for full stack configuration.

## License
GPL-3.0 (inherited from upstream)

## Credits
Built on [sharevb/it-tools](https://github.com/sharevb/it-tools) which is
forked from [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)
