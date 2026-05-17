// Shared IP/CIDR helpers for Phase 2 Network tools.
import { Netmask } from 'netmask';
import { containsCidr, parseCidr } from 'cidr-tools';
import { parseIp, stringifyIp } from 'ip-bigint';

export interface CidrInfo {
  version: number
  cidr: string
  networkAddress: string
  firstHost: string
  lastHost: string
  broadcast: string
  totalHosts: string
  usableHosts: string
  prefix: number
}

export function isCidrString(value: string): boolean {
  return /^\s*[0-9a-fA-F:.]+\/\d{1,3}\s*$/.test(value);
}

export function cidrToInfo(input: string): CidrInfo {
  const cidr = input.trim();
  const parsed = parseCidr(cidr); // throws on invalid
  const total = parsed.end - parsed.start + 1n;

  if (parsed.version === 4) {
    const nm = new Netmask(cidr);
    const usable = nm.size > 2 ? nm.size - 2 : nm.size;
    return {
      version: 4,
      cidr: `${nm.base}/${nm.bitmask}`,
      networkAddress: nm.base,
      firstHost: nm.size > 2 ? nm.first : nm.base,
      lastHost: nm.size > 2 ? nm.last : nm.broadcast,
      broadcast: nm.broadcast,
      totalHosts: String(nm.size),
      usableHosts: String(usable),
      prefix: nm.bitmask,
    };
  }

  // IPv6
  const start = stringifyIp({ number: parsed.start, version: 6 });
  const end = stringifyIp({ number: parsed.end, version: 6 });
  return {
    version: 6,
    cidr,
    networkAddress: start,
    firstHost: start,
    lastHost: end,
    broadcast: '—',
    totalHosts: total.toString(),
    usableHosts: total.toString(),
    prefix: Number(parsed.prefix),
  };
}

export interface SupernetResult {
  supernet: string
  rangeStart: string
  rangeEnd: string
  supernetSize: string
  inputsSize: string
  wasted: string
  wastedPercent: number
}

export function smallestSupernet(cidrs: string[]): SupernetResult {
  const parsed = cidrs.map(c => parseCidr(c.trim()));
  const version = parsed[0].version;
  if (parsed.some(p => p.version !== version)) {
    throw new Error('All inputs must be the same IP version (mix of IPv4 and IPv6 is not supported).');
  }

  let min = parsed[0].start;
  let max = parsed[0].end;
  let used = 0n;
  for (const p of parsed) {
    if (p.start < min) {
      min = p.start;
    }
    if (p.end > max) {
      max = p.end;
    }
    used += p.end - p.start + 1n;
  }

  const bits = version === 4 ? 32 : 128;
  let prefix = bits;
  // widen the prefix until a single network of that prefix covers [min, max]
  while (prefix > 0) {
    const size = 1n << BigInt(bits - prefix);
    const netStart = min - (min % size);
    if (netStart + size - 1n >= max) {
      const supernetStr = `${stringifyIp({ number: netStart, version })}/${prefix}`;
      const supernetSize = size;
      const wasted = supernetSize - used;
      return {
        supernet: supernetStr,
        rangeStart: stringifyIp({ number: netStart, version }),
        rangeEnd: stringifyIp({ number: netStart + size - 1n, version }),
        supernetSize: supernetSize.toString(),
        inputsSize: used.toString(),
        wasted: wasted.toString(),
        wastedPercent: Number((wasted * 10000n) / supernetSize) / 100,
      };
    }
    prefix -= 1;
  }
  throw new Error('Could not compute a supernet for the given inputs.');
}

export interface IpClassification {
  label: string
  level: 'public' | 'private' | 'bogon' | 'special'
  meaning: string
}

const SPECIAL_RANGES: { cidr: string; v: number; cls: IpClassification }[] = [
  { cidr: '0.0.0.0/8', v: 4, cls: { label: 'Bogon (this network)', level: 'bogon', meaning: 'RFC 1122 "this host on this network" — should never appear on the public Internet.' } },
  { cidr: '10.0.0.0/8', v: 4, cls: { label: 'Private (RFC 1918)', level: 'private', meaning: 'Private-use address space. Not routable on the public Internet.' } },
  { cidr: '100.64.0.0/10', v: 4, cls: { label: 'Carrier-grade NAT (RFC 6598)', level: 'special', meaning: 'Shared address space used by ISPs for CGNAT. Not publicly routable.' } },
  { cidr: '127.0.0.0/8', v: 4, cls: { label: 'Loopback', level: 'special', meaning: 'Loopback addresses — traffic never leaves the host.' } },
  { cidr: '169.254.0.0/16', v: 4, cls: { label: 'Link-local (APIPA)', level: 'special', meaning: 'Auto-configured link-local addresses. Only valid on the local link.' } },
  { cidr: '172.16.0.0/12', v: 4, cls: { label: 'Private (RFC 1918)', level: 'private', meaning: 'Private-use address space. Not routable on the public Internet.' } },
  { cidr: '192.0.0.0/24', v: 4, cls: { label: 'IETF protocol assignments', level: 'special', meaning: 'Reserved for IETF protocol assignments (RFC 6890).' } },
  { cidr: '192.0.2.0/24', v: 4, cls: { label: 'Documentation (TEST-NET-1)', level: 'bogon', meaning: 'Reserved for documentation/examples (RFC 5737).' } },
  { cidr: '192.168.0.0/16', v: 4, cls: { label: 'Private (RFC 1918)', level: 'private', meaning: 'Private-use address space. Not routable on the public Internet.' } },
  { cidr: '198.18.0.0/15', v: 4, cls: { label: 'Benchmarking', level: 'bogon', meaning: 'Reserved for inter-network benchmarking (RFC 2544).' } },
  { cidr: '198.51.100.0/24', v: 4, cls: { label: 'Documentation (TEST-NET-2)', level: 'bogon', meaning: 'Reserved for documentation/examples (RFC 5737).' } },
  { cidr: '203.0.113.0/24', v: 4, cls: { label: 'Documentation (TEST-NET-3)', level: 'bogon', meaning: 'Reserved for documentation/examples (RFC 5737).' } },
  { cidr: '224.0.0.0/4', v: 4, cls: { label: 'Multicast', level: 'special', meaning: 'Multicast address space (RFC 5771). Not a normal unicast host.' } },
  { cidr: '240.0.0.0/4', v: 4, cls: { label: 'Reserved (future use)', level: 'bogon', meaning: 'Reserved for future use (RFC 1112). Effectively a bogon.' } },
  { cidr: '255.255.255.255/32', v: 4, cls: { label: 'Limited broadcast', level: 'special', meaning: 'Limited broadcast address.' } },
  { cidr: '::1/128', v: 6, cls: { label: 'Loopback', level: 'special', meaning: 'IPv6 loopback.' } },
  { cidr: '::/128', v: 6, cls: { label: 'Unspecified', level: 'bogon', meaning: 'IPv6 unspecified address.' } },
  { cidr: 'fc00::/7', v: 6, cls: { label: 'Unique local (private)', level: 'private', meaning: 'IPv6 unique local addresses (ULA) — the IPv6 equivalent of RFC 1918.' } },
  { cidr: 'fe80::/10', v: 6, cls: { label: 'Link-local', level: 'special', meaning: 'IPv6 link-local addresses. Only valid on the local link.' } },
  { cidr: 'ff00::/8', v: 6, cls: { label: 'Multicast', level: 'special', meaning: 'IPv6 multicast address space.' } },
  { cidr: '2001:db8::/32', v: 6, cls: { label: 'Documentation', level: 'bogon', meaning: 'Reserved for documentation/examples (RFC 3849).' } },
];

export function classifyIp(input: string): IpClassification {
  const value = input.trim();
  // Accept bare IP or CIDR; classify the network/host address.
  const ipOnly = value.includes('/') ? value.split('/')[0] : value;
  const version = parseIp(ipOnly).version; // throws on invalid

  for (const r of SPECIAL_RANGES) {
    if (r.v !== version) {
      continue;
    }
    try {
      if (containsCidr(r.cidr, value.includes('/') ? value : ipOnly)) {
        return r.cls;
      }
    }
    catch {
      // containsCidr can throw for some CIDR inputs — fall back to host check
      try {
        if (containsCidr(r.cidr, ipOnly)) {
          return r.cls;
        }
      }
      catch {}
    }
  }

  return {
    label: 'Public',
    level: 'public',
    meaning: 'Globally routable public address. Reachable from the Internet.',
  };
}
