<script setup lang="ts">
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const sections: CheatSection[] = [
  {
    id: 'basic',
    title: 'Basic Requests',
    entries: [
      { command: 'curl https://example.com', description: 'Simple GET; prints the body to stdout.' },
      { command: 'curl -i https://example.com', description: 'Include response headers in the output.' },
      { command: 'curl -I https://example.com', description: 'HEAD request — headers only.' },
      { command: 'curl -L https://example.com', description: 'Follow redirects (3xx Location).' },
      { command: 'curl -s https://example.com', description: 'Silent mode — no progress meter.' },
      { command: 'curl -sS https://example.com', description: 'Silent but still show errors.' },
      { command: 'curl -v https://example.com', description: 'Verbose — show the full request/response handshake.' },
      { command: 'curl -G -d "q=test" https://example.com/search', description: 'Force GET and append data as a query string.' },
    ],
  },
  {
    id: 'headers',
    title: 'Headers',
    entries: [
      { command: 'curl -H "Accept: application/json" URL', description: 'Send a custom request header.' },
      { command: 'curl -H "Content-Type: application/json" -d \'{"a":1}\' URL', description: 'Set content type for a JSON body.' },
      { command: 'curl -A "MyAgent/1.0" URL', description: 'Set the User-Agent.' },
      { command: 'curl -e "https://ref.example" URL', description: 'Set the Referer header.' },
      { command: 'curl -H "X-Api-Key: $KEY" URL', description: 'Inject an API key from an environment variable.' },
      { command: 'curl --header @headers.txt URL', description: 'Read headers from a file (one per line).' },
    ],
  },
  {
    id: 'auth',
    title: 'Authentication',
    entries: [
      { command: 'curl -u user:pass URL', description: 'HTTP Basic auth.' },
      { command: 'curl -u user URL', description: 'Basic auth, prompt for the password (keeps it out of history).' },
      { command: 'curl -H "Authorization: Bearer $TOKEN" URL', description: 'Bearer / OAuth token auth.' },
      { command: 'curl --digest -u user:pass URL', description: 'HTTP Digest auth.' },
      { command: 'curl --negotiate -u : URL', description: 'SPNEGO/Kerberos negotiate auth.' },
      { command: 'curl -E client.pem --key client.key URL', description: 'mTLS — client certificate authentication.' },
    ],
  },
  {
    id: 'methods',
    title: 'POST / PUT / DELETE',
    entries: [
      { command: 'curl -X POST -d "a=1&b=2" URL', description: 'Form-urlencoded POST.' },
      { command: 'curl -X POST -H "Content-Type: application/json" -d \'{"a":1}\' URL', description: 'JSON POST.' },
      { command: 'curl -X POST -d @payload.json URL', description: 'POST a body read from a file.' },
      { command: 'curl -X PUT -d @body.json URL', description: 'PUT request with a JSON file body.' },
      { command: 'curl -X DELETE URL', description: 'DELETE request.' },
      { command: 'curl --data-urlencode "q=a b&c" URL', description: 'URL-encode field values automatically.' },
      { command: 'curl -X PATCH -d \'{"status":"done"}\' URL', description: 'PATCH request.' },
    ],
  },
  {
    id: 'files',
    title: 'File Upload / Download',
    entries: [
      { command: 'curl -O https://example.com/file.zip', description: 'Download, keeping the remote filename.' },
      { command: 'curl -o out.zip https://example.com/file.zip', description: 'Download to a specific filename.' },
      { command: 'curl -C - -O https://example.com/big.iso', description: 'Resume an interrupted download.' },
      { command: 'curl -F "file=@photo.jpg" URL', description: 'Multipart form file upload.' },
      { command: 'curl -F "file=@a.txt" -F "name=demo" URL', description: 'Multipart upload with extra fields.' },
      { command: 'curl -T localfile ftp://host/path/', description: 'Upload a file via FTP.' },
      { command: 'curl --remote-name-all https://h/{a,b}.txt', description: 'Download multiple URLs keeping names.' },
    ],
  },
  {
    id: 'tls',
    title: 'SSL / TLS',
    entries: [
      { command: 'curl -k https://self-signed.local', description: 'Skip certificate verification (testing only — insecure).' },
      { command: 'curl --cacert ca.pem https://host', description: 'Verify against a custom CA bundle.' },
      { command: 'curl --tlsv1.2 https://host', description: 'Force a minimum TLS version.' },
      { command: 'curl -v https://host 2>&1 | grep -i "SSL\\|subject"', description: 'Inspect the negotiated certificate.' },
      { command: 'curl --resolve host:443:1.2.3.4 https://host', description: 'Pin a hostname to an IP (test before DNS cutover).' },
      { command: 'curl --cert-status https://host', description: 'Verify the certificate via OCSP stapling.' },
    ],
  },
  {
    id: 'proxy',
    title: 'Proxy',
    entries: [
      { command: 'curl -x http://proxy:8080 URL', description: 'Route the request through an HTTP proxy.' },
      { command: 'curl -x socks5://127.0.0.1:1080 URL', description: 'Use a SOCKS5 proxy (e.g. an SSH -D tunnel).' },
      { command: 'curl -x user:pass@proxy:8080 URL', description: 'Authenticated proxy.' },
      { command: 'curl --noproxy "*" URL', description: 'Bypass any configured proxy.' },
    ],
  },
  {
    id: 'output',
    title: 'Output Options',
    entries: [
      { command: 'curl -s URL | jq .', description: 'Pipe JSON output into jq.' },
      { command: 'curl -w "%{http_code}\\n" -o /dev/null -s URL', description: 'Print only the HTTP status code.' },
      { command: 'curl -D headers.txt -o body.html URL', description: 'Save headers and body to separate files.' },
      { command: 'curl -s -o /dev/null -w "%{time_total}\\n" URL', description: 'Print total request time.' },
      { command: 'curl --fail -s URL', description: 'Exit non-zero on HTTP errors (good for scripts/CI).' },
      { command: 'curl -sw "%{json}" -o /dev/null URL', description: 'Emit all write-out variables as JSON.' },
    ],
  },
  {
    id: 'timing',
    title: 'Timing / Performance',
    entries: [
      { command: 'curl -w "@curl-format.txt" -o /dev/null -s URL', description: 'Detailed timing breakdown from a format file.' },
      { command: 'curl --connect-timeout 5 URL', description: 'Fail if the TCP/TLS connect takes too long.' },
      { command: 'curl --max-time 10 URL', description: 'Hard cap on the whole transfer.' },
      { command: 'curl --retry 3 --retry-delay 2 URL', description: 'Retry transient failures.' },
      { command: 'curl -w "dns:%{time_namelookup} ttfb:%{time_starttransfer}\\n" -s -o /dev/null URL', description: 'Measure DNS time and time-to-first-byte.' },
    ],
  },
  {
    id: 'api',
    title: 'Common API Patterns',
    entries: [
      { command: 'curl -s -H "Authorization: Bearer $T" URL | jq .', description: 'Authenticated JSON API GET, pretty-printed.' },
      { command: 'curl -s -X POST -H "Content-Type: application/json" -d "$JSON" URL | jq .', description: 'JSON API POST from a variable.' },
      { command: 'TOKEN=$(curl -s -d "user=x&pass=y" URL/login | jq -r .token)', description: 'Capture an auth token into a shell variable.' },
      { command: 'curl -s URL | jq -r ".items[].id"', description: 'Extract a field list from a paginated API.' },
      { command: 'curl -s -X POST URL/webhook -d @event.json -H "Content-Type: application/json"', description: 'Replay a webhook payload.' },
    ],
  },
  {
    id: 'oneliners',
    title: 'Useful One-Liners',
    entries: [
      { command: 'curl ifconfig.me', description: 'Print your public IP.' },
      { command: 'curl -sI URL | grep -i location', description: 'Show where a URL redirects to.' },
      { command: 'curl -s URL | wc -c', description: 'Get the byte size of a response.' },
      { command: 'curl -s https://api.github.com/repos/o/r | jq .stargazers_count', description: 'Quick API field extraction.' },
      { command: 'time curl -s -o /dev/null URL', description: 'Rough latency check.' },
    ],
  },
];
</script>

<template>
  <CheatsheetMemo :sections="sections" placeholder="Search curl flags, API patterns, one-liners…" />
</template>
