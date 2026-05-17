<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

// OSINT reference for authorized investigations, threat intel and CTF.
const sections: CheatSection[] = [
  {
    id: 'dorks',
    title: 'Google Dorks',
    entries: [
      { command: 'site:example.com', description: 'Restrict results to one domain.' },
      { command: 'site:example.com -www', description: 'Find non-www subdomains/pages.' },
      { command: 'filetype:pdf site:example.com', description: 'Find documents of a type on a site.' },
      { command: 'intitle:"index of" "parent directory"', description: 'Open directory listings.' },
      { command: 'inurl:admin | inurl:login site:example.com', description: 'Locate admin/login portals.' },
      { command: 'intext:"password" filetype:log', description: 'Leaked credentials in log files.' },
      { command: 'cache:example.com', description: 'Google’s cached copy of a page.' },
      { command: '"@example.com" -site:example.com', description: 'Find email addresses mentioned elsewhere.' },
      { command: 'site:pastebin.com "example.com"', description: 'Mentions/leaks on paste sites.' },
      { command: 'site:github.com "example.com" password', description: 'Hardcoded secrets referencing a target.' },
    ],
  },
  {
    id: 'shodan',
    title: 'Shodan Queries',
    entries: [
      { command: 'hostname:example.com', description: 'Hosts matching a hostname.' },
      { command: 'org:"Example Inc"', description: 'Assets owned by an organisation.' },
      { command: 'net:1.2.3.0/24', description: 'Everything Shodan sees in a CIDR.' },
      { command: 'port:3389 country:US', description: 'Exposed RDP in a country.' },
      { command: 'product:nginx version:1.18', description: 'Specific software/version exposure.' },
      { command: 'ssl:"example.com"', description: 'Hosts presenting a cert for a domain.' },
      { command: 'http.title:"Login"', description: 'Pages with a given HTML title.' },
      { command: 'vuln:CVE-2021-26855', description: 'Hosts flagged for a CVE (Shodan filters).' },
      { command: 'has_screenshot:true webcam', description: 'Devices with screenshots.' },
    ],
  },
  {
    id: 'social',
    title: 'Social Media Investigation',
    entries: [
      { command: 'site:linkedin.com/in "Company" "Title"', description: 'Enumerate employees by role.' },
      { command: 'site:twitter.com "keyword"', description: 'Find posts/handles via search engine.' },
      { command: 'sherlock <username>', description: 'Hunt a username across 300+ sites.' },
      { command: 'whatsmyname / WhatsMyName Web', description: 'Username enumeration framework.' },
      { command: 'twint -u user --since 2024-01-01', description: 'Scrape tweets without the API (where it still works).' },
      { command: 'instaloader profile <user>', description: 'Download public Instagram metadata.' },
    ],
  },
  {
    id: 'domain',
    title: 'Domain / IP Investigation',
    entries: [
      { command: 'whois example.com', description: 'Registrar, dates, and (sometimes) contacts.' },
      { command: 'dig example.com ANY +noall +answer', description: 'All DNS records in one query.' },
      { command: 'dig +short txt example.com', description: 'SPF/DMARC/verification TXT records.' },
      { command: 'host -t mx example.com', description: 'Mail servers (mail provider fingerprint).' },
      { command: 'subfinder -d example.com', description: 'Passive subdomain enumeration.' },
      { command: 'amass enum -passive -d example.com', description: 'Aggregate passive subdomain sources.' },
      { command: 'crt.sh?q=%25.example.com', description: 'Subdomains from Certificate Transparency logs.' },
      { command: 'curl "https://api.hackertarget.com/hostsearch/?q=example.com"', description: 'Quick reverse-IP / host search.' },
    ],
  },
  {
    id: 'email',
    title: 'Email Investigation',
    entries: [
      { command: 'holehe user@example.com', description: 'Which sites have an account for an email.' },
      { command: 'h8mail -t user@example.com', description: 'Search the email in breach datasets.' },
      { command: 'theHarvester -d example.com -b all', description: 'Harvest emails/hosts from many sources.' },
      { command: 'hunter.io / phonebook.cz', description: 'Discover the email pattern for a domain.' },
      { command: 'Check haveibeenpwned.com', description: 'Whether an address appeared in known breaches.' },
      { command: 'View full email headers', description: 'Trace originating IP and mail path.' },
    ],
  },
  {
    id: 'username',
    title: 'Username Investigation',
    entries: [
      { command: 'sherlock <username>', description: 'Primary multi-site username search.' },
      { command: 'maigret <username>', description: 'Sherlock alternative with richer reporting.' },
      { command: 'site:reddit.com/user/<username>', description: 'Locate a Reddit profile/history.' },
      { command: 'namechk / namecheckup', description: 'Username availability across platforms.' },
      { command: 'Google "username" -site:knownsite', description: 'Find reuse of a handle elsewhere.' },
    ],
  },
  {
    id: 'image',
    title: 'Image / Metadata Investigation',
    entries: [
      { command: 'exiftool image.jpg', description: 'Full EXIF: GPS, device, timestamps, software.' },
      { command: 'exiftool -gps:all -n image.jpg', description: 'Extract just GPS coordinates.' },
      { command: 'Reverse image: Google / Yandex / TinEye', description: 'Find where an image appears (Yandex best for faces).' },
      { command: 'Bellingcat / Google Earth Pro', description: 'Geolocation & chronolocation workflows.' },
      { command: 'strings image.jpg | grep -i http', description: 'Hidden URLs/comments in image data.' },
      { command: 'binwalk image.jpg', description: 'Detect appended/embedded files (stego).' },
    ],
  },
  {
    id: 'darkweb',
    title: 'Dark Web References',
    entries: [
      { command: 'Tor Browser', description: 'Required to reach .onion services safely.' },
      { command: 'Ahmia.fi', description: 'Search engine for .onion sites (clearnet front).' },
      { command: 'OnionScan', description: 'Audit a hidden service for opsec leaks.' },
      { command: 'IntelX / DarkOwl', description: 'Indexed dark-web & leak search platforms.' },
      { command: 'Use an isolated VM', description: 'Investigate from a disposable, no-PII environment.' },
    ],
  },
  {
    id: 'tools',
    title: 'Tools Reference',
    entries: [
      { command: 'spiderfoot -l 127.0.0.1:5001', description: 'All-in-one OSINT automation web UI.' },
      { command: 'recon-ng', description: 'Modular recon framework (Metasploit-style).' },
      { command: 'maltego', description: 'Visual link-analysis / entity graphing.' },
      { command: 'theHarvester / amass / subfinder', description: 'Domain & infrastructure enumeration.' },
      { command: 'sherlock / maigret / holehe', description: 'Identity (username/email) pivoting.' },
      { command: 'exiftool / metagoofil', description: 'Document & media metadata extraction.' },
    ],
  },
  {
    id: 'workflows',
    title: 'Common Workflows',
    entries: [
      { command: 'whois → crt.sh → subfinder → httpx → screenshots', description: 'Map an organisation’s external attack surface.' },
      { command: 'theHarvester → holehe → h8mail → HIBP', description: 'Pivot from a domain to people and breach exposure.' },
      { command: 'username → sherlock → profile pages → exiftool on media', description: 'Build a person profile from a single handle.' },
      { command: 'Shodan org/net → CVE filter → verify ownership', description: 'Find exposed/vulnerable assets for a target.' },
      { command: 'image → exiftool GPS → Google Earth → Yandex reverse', description: 'Geolocate and source-verify a photo.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search OSINT dorks, tools, workflows…" />
</template>
