// Local magic-byte signature database for the enhanced File Type Identifier.
// Each signature: bytes at a given offset (hex), the detected type, MIME and
// common extensions. Used for the matched-bytes display, the hex-paste path and
// the extension-mismatch check (complements the `file-type` npm package).
export interface Signature {
  name: string
  mime: string
  exts: string[]
  offset: number
  magic: number[]
}

const H = (s: string) => s.trim().split(/\s+/).map(x => Number.parseInt(x, 16));

export const SIGNATURES: Signature[] = [
  { name: 'PDF document', mime: 'application/pdf', exts: ['pdf'], offset: 0, magic: H('25 50 44 46') },
  { name: 'ZIP / OOXML / JAR', mime: 'application/zip', exts: ['zip', 'jar', 'apk', 'docx', 'xlsx', 'pptx', 'odt'], offset: 0, magic: H('50 4B 03 04') },
  { name: 'ZIP (empty archive)', mime: 'application/zip', exts: ['zip'], offset: 0, magic: H('50 4B 05 06') },
  { name: 'RAR v1.5–4.0', mime: 'application/vnd.rar', exts: ['rar'], offset: 0, magic: H('52 61 72 21 1A 07 00') },
  { name: 'RAR v5.0+', mime: 'application/vnd.rar', exts: ['rar'], offset: 0, magic: H('52 61 72 21 1A 07 01 00') },
  { name: '7-Zip archive', mime: 'application/x-7z-compressed', exts: ['7z'], offset: 0, magic: H('37 7A BC AF 27 1C') },
  { name: 'GZIP', mime: 'application/gzip', exts: ['gz', 'tgz'], offset: 0, magic: H('1F 8B') },
  { name: 'BZIP2', mime: 'application/x-bzip2', exts: ['bz2'], offset: 0, magic: H('42 5A 68') },
  { name: 'XZ', mime: 'application/x-xz', exts: ['xz'], offset: 0, magic: H('FD 37 7A 58 5A 00') },
  { name: 'Zstandard', mime: 'application/zstd', exts: ['zst'], offset: 0, magic: H('28 B5 2F FD') },
  { name: 'LZ4', mime: 'application/x-lz4', exts: ['lz4'], offset: 0, magic: H('04 22 4D 18') },
  { name: 'TAR archive', mime: 'application/x-tar', exts: ['tar'], offset: 257, magic: H('75 73 74 61 72') },
  { name: 'PE / EXE / DLL (MZ)', mime: 'application/vnd.microsoft.portable-executable', exts: ['exe', 'dll', 'sys', 'scr'], offset: 0, magic: H('4D 5A') },
  { name: 'ELF binary', mime: 'application/x-elf', exts: ['elf', 'so', 'bin', 'o'], offset: 0, magic: H('7F 45 4C 46') },
  { name: 'Mach-O 64-bit', mime: 'application/x-mach-binary', exts: ['', 'dylib'], offset: 0, magic: H('CF FA ED FE') },
  { name: 'Java class', mime: 'application/java-vm', exts: ['class'], offset: 0, magic: H('CA FE BA BE') },
  { name: 'Shell script (shebang)', mime: 'text/x-shellscript', exts: ['sh'], offset: 0, magic: H('23 21') },
  { name: 'JPEG image', mime: 'image/jpeg', exts: ['jpg', 'jpeg'], offset: 0, magic: H('FF D8 FF') },
  { name: 'PNG image', mime: 'image/png', exts: ['png'], offset: 0, magic: H('89 50 4E 47 0D 0A 1A 0A') },
  { name: 'GIF image', mime: 'image/gif', exts: ['gif'], offset: 0, magic: H('47 49 46 38') },
  { name: 'BMP image', mime: 'image/bmp', exts: ['bmp'], offset: 0, magic: H('42 4D') },
  { name: 'WebP image', mime: 'image/webp', exts: ['webp'], offset: 8, magic: H('57 45 42 50') },
  { name: 'RIFF container', mime: 'application/octet-stream', exts: ['wav', 'avi', 'webp'], offset: 0, magic: H('52 49 46 46') },
  { name: 'TIFF image (LE)', mime: 'image/tiff', exts: ['tif', 'tiff'], offset: 0, magic: H('49 49 2A 00') },
  { name: 'TIFF image (BE)', mime: 'image/tiff', exts: ['tif', 'tiff'], offset: 0, magic: H('4D 4D 00 2A') },
  { name: 'ICO icon', mime: 'image/x-icon', exts: ['ico'], offset: 0, magic: H('00 00 01 00') },
  { name: 'HEIC/HEIF image', mime: 'image/heic', exts: ['heic', 'heif'], offset: 4, magic: H('66 74 79 70 68 65 69 63') },
  { name: 'Photoshop document', mime: 'image/vnd.adobe.photoshop', exts: ['psd'], offset: 0, magic: H('38 42 50 53') },
  { name: 'MP4 / ISO-BMFF', mime: 'video/mp4', exts: ['mp4', 'm4v', 'm4a', 'mov'], offset: 4, magic: H('66 74 79 70') },
  { name: 'Matroska / WebM', mime: 'video/x-matroska', exts: ['mkv', 'webm'], offset: 0, magic: H('1A 45 DF A3') },
  { name: 'FLV video', mime: 'video/x-flv', exts: ['flv'], offset: 0, magic: H('46 4C 56') },
  { name: 'MPEG transport stream', mime: 'video/mp2t', exts: ['ts'], offset: 0, magic: H('47') },
  { name: 'MP3 (ID3)', mime: 'audio/mpeg', exts: ['mp3'], offset: 0, magic: H('49 44 33') },
  { name: 'MP3 (frame sync)', mime: 'audio/mpeg', exts: ['mp3'], offset: 0, magic: H('FF FB') },
  { name: 'FLAC audio', mime: 'audio/flac', exts: ['flac'], offset: 0, magic: H('66 4C 61 43') },
  { name: 'OGG container', mime: 'audio/ogg', exts: ['ogg', 'oga', 'ogv'], offset: 0, magic: H('4F 67 67 53') },
  { name: 'WAV audio', mime: 'audio/wav', exts: ['wav'], offset: 8, magic: H('57 41 56 45') },
  { name: 'MIDI', mime: 'audio/midi', exts: ['mid', 'midi'], offset: 0, magic: H('4D 54 68 64') },
  { name: 'ISO 9660 (CD image)', mime: 'application/x-iso9660-image', exts: ['iso'], offset: 32769, magic: H('43 44 30 30 31') },
  { name: 'VMDK disk image', mime: 'application/octet-stream', exts: ['vmdk'], offset: 0, magic: H('4B 44 4D') },
  { name: 'VHD/VHDX', mime: 'application/octet-stream', exts: ['vhdx'], offset: 0, magic: H('76 68 64 78 66 69 6C 65') },
  { name: 'QCOW2 disk image', mime: 'application/octet-stream', exts: ['qcow2'], offset: 0, magic: H('51 46 49 FB') },
  { name: 'OVA (TAR-based appliance)', mime: 'application/x-tar', exts: ['ova'], offset: 257, magic: H('75 73 74 61 72') },
  { name: 'SQLite 3 database', mime: 'application/vnd.sqlite3', exts: ['sqlite', 'db', 'sqlite3'], offset: 0, magic: H('53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00') },
  { name: 'PCAP capture', mime: 'application/vnd.tcpdump.pcap', exts: ['pcap'], offset: 0, magic: H('D4 C3 B2 A1') },
  { name: 'PCAP capture (BE)', mime: 'application/vnd.tcpdump.pcap', exts: ['pcap'], offset: 0, magic: H('A1 B2 C3 D4') },
  { name: 'PcapNG capture', mime: 'application/x-pcapng', exts: ['pcapng'], offset: 0, magic: H('0A 0D 0D 0A') },
  { name: 'Outlook message', mime: 'application/vnd.ms-outlook', exts: ['msg'], offset: 0, magic: H('D0 CF 11 E0 A1 B1 1A E1') },
  { name: 'Legacy MS Office (OLE2)', mime: 'application/x-cfb', exts: ['doc', 'xls', 'ppt', 'msi'], offset: 0, magic: H('D0 CF 11 E0 A1 B1 1A E1') },
  { name: 'EML email (RFC 822)', mime: 'message/rfc822', exts: ['eml'], offset: 0, magic: H('52 65 63 65 69 76 65 64 3A') },
  { name: 'RTF document', mime: 'application/rtf', exts: ['rtf'], offset: 0, magic: H('7B 5C 72 74 66') },
  { name: 'WASM module', mime: 'application/wasm', exts: ['wasm'], offset: 0, magic: H('00 61 73 6D') },
  { name: 'Windows shortcut (LNK)', mime: 'application/x-ms-shortcut', exts: ['lnk'], offset: 0, magic: H('4C 00 00 00 01 14 02 00') },
  { name: 'Windows registry hive', mime: 'application/octet-stream', exts: ['dat', 'hive'], offset: 0, magic: H('72 65 67 66') },
  { name: 'DEX (Android)', mime: 'application/octet-stream', exts: ['dex'], offset: 0, magic: H('64 65 78 0A') },
  { name: 'Debian package', mime: 'application/vnd.debian.binary-package', exts: ['deb'], offset: 0, magic: H('21 3C 61 72 63 68 3E') },
  { name: 'RPM package', mime: 'application/x-rpm', exts: ['rpm'], offset: 0, magic: H('ED AB EE DB') },
  { name: 'XML / SVG / XHTML', mime: 'application/xml', exts: ['xml', 'svg'], offset: 0, magic: H('3C 3F 78 6D 6C') },
];

export function matchSignatures(bytes: Uint8Array) {
  const results: { sig: Signature; magicHex: string }[] = [];
  for (const sig of SIGNATURES) {
    if (sig.offset + sig.magic.length > bytes.length) {
      continue;
    }
    let ok = true;
    for (let i = 0; i < sig.magic.length; i++) {
      if (bytes[sig.offset + i] !== sig.magic[i]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      results.push({ sig, magicHex: sig.magic.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') });
    }
  }
  return results;
}

export function parseHexInput(text: string): Uint8Array {
  const h = text.trim().replace(/0x/gi, '').replace(/[\s,:]/g, '');
  if (!/^[0-9a-f]*$/i.test(h) || h.length % 2 !== 0 || h.length === 0) {
    throw new Error('Input is not valid hex (need an even number of hex digits).');
  }
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(h.substr(i * 2, 2), 16);
  }
  return out;
}
