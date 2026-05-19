# ViperTools

> A self-hosted IT & security toolkit built for IT professionals, MSPs, 
> security practitioners, and homelab enthusiasts.

[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
[![Fork of sharevb/it-tools](https://img.shields.io/badge/fork-sharevb%2Fit--tools-teal)](https://github.com/sharevb/it-tools)

---

## What is ViperTools?

ViperTools is a heavily extended fork of 
[sharevb/it-tools](https://github.com/sharevb/it-tools) (itself a fork of 
[CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)) rebuilt 
with a specific purpose: to be the daily toolkit for IT field work, 
security operations, MSP technicians, and homelabbers.

The original IT-Tools is a great general-purpose developer utility. 
ViperTools takes that foundation and strips out the tools that don't 
serve IT/security work, adds purpose-built tools that do, and rebrands 
the entire thing under the VenomousViper Labs aesthetic.

---

## What changed from upstream?

### Removed
- All gaming, physics, finance, and measurement tools
- Pure developer-focused converters (unit converters, Roman numerals, etc.)
- Anything that didn't serve IT, networking, security, or homelab work

### Rebranded
- Full dark teal VenomousViper Labs theme throughout
- Custom ViperTools cobra logo and favicon
- All upstream branding removed

### Added — Network (63 tools)
The network category was massively expanded beyond the original IT-Tools 
offering. New tools include:
- CIDR to IP range converter, supernet calculator, bogon/private IP checker
- SPF record builder and email deliverability checker
- Common ports reference (searchable, with attack surface highlighting)
- Cipher suite reference with security ratings
- WiFi security assessment checklist and WPA key strength checker
- Ping, traceroute, HTTP headers inspector, service banner grabber (via backend)
- IP reputation checker (AbuseIPDB), Shodan quick lookup
- BGP/ASN lookup via RIPE NCC (no key required)
- SSL expiry checker, reverse DNS bulk lookup, WHOIS bulk lookup
- Port conflict checker, visual subnet calculator enhancements

### Added — Crypto/Security (23 tools)
- Enhanced hash file tool with vendor hash verification 
  (paste a hash, verify against official vendor checksums)
- Password generator with a "Strengthen" mode — type a word you can 
  remember, get strong memorable variations
- Passphrase generator (diceware/EFF wordlist)
- Password breach checker using HaveIBeenPwned k-anonymity API
- SSL/TLS self-signed certificate generator and CSR generator
- Certificate decoder, certificate chain validator with cryptographic 
  signature verification
- API key/secret token generator, HMAC generator
- Password entropy calculator

### Added — Forensic (30 tools)
A full forensic toolkit that didn't exist in the original:
- IOC extractor — paste any text, automatically extracts IPs, domains, 
  hashes, URLs, CVEs, registry keys, file paths
- Email header analyzer with phishing risk scoring and routing visualization
- PowerShell deobfuscator — handles base64, string concatenation, 
  backtick insertion, AMSI bypass patterns
- White/hidden text detector — finds zero-width chars, homographs, 
  RTL override, steganographic patterns
- Base64 chain decoder — auto-detects and decodes multiple encoding layers
- Malicious URL analyzer — client-side analysis, no URL is fetched
- String extractor, hex viewer, file type identifier by magic bytes
- Encoding detector, timestamp decoder, sensitive data masker
- Email parser, bounce parser, DMARC report analyzer, safelink decoder

### Added — Cheatsheets (28 tools)
All searchable with copy-to-clipboard on every entry:
- **Windows Event ID Reference** — 215 event IDs, bidirectional search 
  (type the number or the description), category filter, PowerShell 
  one-liner to query each event ready to copy
- **Linux Commands** — single tool with distro selector 
  (Arch, Ubuntu/Debian, RHEL/Fedora, Kali) and shell selector (Bash/Fish)
- Nmap, Wireshark filters, Active Directory, Windows IR commands
- Metasploit, OSINT techniques, SSH, Curl, WireGuard
- Docker, Docker Compose, Dockerfile, Docker Swarm
- Git, Bash, PowerShell, Regex, Markdown, Nginx, Vim, Tmux, Zellij

### Added — OSINT (7 tools)
Quick on-the-fly checks — not deep investigation (that's what 
ViperShadow and ViperGlass are for):
- IP quick check, domain quick check, email quick check
- Username availability checker across major platforms
- Google dork builder with saved templates
- Certificate transparency search (subdomain enumeration via crt.sh)
- Wayback Machine quick lookup

### Added — AI (9 tools)
- Prompt builder with live preview, token counter, and save to library
- Prompt library with localStorage (no backend, no database)
- AI model comparison reference (30+ models)
- Token counter with context window visualization for major models
- Prompt injection detector
- System prompt analyzer with quality scoring and weakness detection
- AI output formatter (strips "Certainly!", cleans markdown, extracts code)
- Ollama model reference with RAM requirements and pull commands
- MCP server builder — visual builder for Claude Desktop config

### Added — Development (35 tools)
- SSH key generator (RSA/ECDSA/Ed25519), SSH config generator
- Systemd service file generator with common presets
- Firewall rule generator (iptables, nftables, ufw, Windows Firewall)
- Sudoers file validator with dangerous pattern detection
- Ansible inventory validator
- **PowerShell multiline to single line converter** — collapses multiline 
  PowerShell into a safe one-liner for RMM tools and remote sessions, 
  with base64 -EncodedCommand option and reserved variable detection

### Added — Docker (16 tools)
Beyond the original Docker run/compose converters:
- Docker network calculator, resource limits calculator
- Healthcheck generator, Dockerfile template generator
- Container registry URL builder

### Added — Data (56 tools)
- Log parser (syslog, Windows Event, Apache/Nginx, auth.log, JSON logs)
- Windows Event Log XML parser with Event ID cross-reference
- Syslog parser with timeline visualization
- IP list deduplicator/sorter, CIDR list sorter with overlap detection

### Added — Date/Time (8 tools)
- Certificate expiry calculator (paste PEM or enter domain)
- Domain expiry checker (bulk, up to 20 domains)
- SSL expiry bulk checker
- Log timestamp normalizer (convert mixed timestamp formats in logs)

---

## Categories

| Category | Tools | Highlights |
|----------|-------|------------|
| Network | 63 | Subnet calc, DNS, WHOIS, ping, traceroute, SSL, reputation |
| Data | 56 | Log parsers, JSON/YAML/XML tools, IP deduplicator |
| Development | 35 | SSH keygen, systemd, firewall rules, PS linearizer |
| Text | 30 | Diff, encode/decode, NATO alphabet, markdown |
| Forensic | 30 | IOC extractor, email analyzer, PS deobfuscator, hex viewer |
| Cheatsheets | 28 | Windows Event IDs, Linux distros, Nmap, AD, IR, Docker |
| Crypto/Security | 23 | Hashing, certs, passwords, PGP, JWT, breach checker |
| Docker | 16 | Compose tools, network calc, healthcheck generator |
| Images | 13 | OCR, annotation, EXIF, format conversion |
| Web | 13 | HTTP headers, HTML tools, URL tools, user agent |
| Date/Time | 8 | Cert/domain expiry, timestamp normalizer |
| PDF | 9 | Merge, split, compress, extract, unlock |
| AI | 9 | Prompt builder, token counter, MCP builder, Ollama reference |
| Barcodes | 8 | QR codes, asset tag generator, bulk QR |
| OSINT | 7 | IP/domain/email checks, dork builder, cert transparency |
| Generators | 5 | UUID, token, nano ID, fake data |

---

## Self-Hosting

### Quick start

```yaml
services:
  vipertools:
    image: vipertools:latest
    container_name: vipertools
    restart: unless-stopped
    ports:
      - "8083:8080"
```

### Full stack with backend services

Some network tools (ping, traceroute, DNS lookups, WHOIS, SSL checks, 
banner grabbing) require companion backend services:

```bash
git clone https://github.com/jtarkington77/vipertools.git
cd vipertools
docker compose up -d
```

### Build from source

```bash
git clone https://github.com/jtarkington77/vipertools.git
cd vipertools
pnpm install
pnpm build
docker build -t vipertools:latest .
```

Requires Node.js 22+, pnpm 9+.

---

## Backend Services

| Service | Purpose | Required for |
|---------|---------|--------------|
| network-utils-ws | DNS, WHOIS, SSL, reverse DNS | DNS tools, WHOIS, SSL checker |
| network-extra | Ping, traceroute, HTTP headers, banner grabbing | Ping tool, traceroute, HTTP inspector |
| ws-tcp-udp-bridge | WebSocket TCP/UDP proxy | TCP/UDP port tester |

---

## API Keys (optional)

Some tools support external APIs with keys stored in your browser's 
localStorage — nothing is sent to any ViperTools backend:

| Tool | API | Key storage |
|------|-----|-------------|
| IP Reputation Checker | AbuseIPDB | `vipertools-abuseipdb-key` |
| Shodan Quick Lookup | Shodan | `vipertools-shodan-key` |
| Email Quick Check | HaveIBeenPwned | `vipertools-hibp-key` |
| Password Breach Checker | HaveIBeenPwned | `vipertools-hibp-key` |

---

## License

GPL-3.0 — inherited from upstream. See [LICENSE](LICENSE).

---

## Credits & Upstream

ViperTools is built on top of incredible upstream work:

- [sharevb/it-tools](https://github.com/sharevb/it-tools) — the fork 
  this is based on, with 192+ additional tools and PRs merged
- [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools) — the 
  original IT-Tools project

---

*Built by [VenomousViper Labs](https://github.com/jtarkington77)*
