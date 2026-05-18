# network-extra: small companion FastAPI service that adds the endpoints the
# upstream sharevb/network-utils-ws image does not provide:
#   /ping  /traceroute  /banner  /http-headers
# nginx in the vipertools container proxies /api/network/(ping|traceroute|
# banner|http-headers) here; all other /api/network/* still go to
# network-utils-ws. 100% additive — existing routes are unaffected.
import asyncio
import re
import socket
from typing import Optional

import httpx
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="ViperTools Network Extra")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Reject anything that is not a plain hostname or IP (prevents argument /
# option injection into the ping/traceroute subprocesses).
HOST_RE = re.compile(r"^[A-Za-z0-9_.:-]{1,253}$")


def _valid_host(host: str) -> bool:
    return bool(host) and not host.startswith("-") and bool(HOST_RE.match(host))


@app.get("/health")
def health():
    return {"status": "ok", "service": "network-extra"}


@app.get("/ping")
async def ping(host: str = Query(...), count: int = Query(4, ge=1, le=10)):
    if not _valid_host(host):
        return {"ok": False, "host": host, "error": "Invalid host"}
    try:
        proc = await asyncio.create_subprocess_exec(
            "ping", "-c", str(count), "-W", "2", "-n", host,
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
        )
        out_b, _ = await asyncio.wait_for(proc.communicate(), timeout=count * 3 + 5)
        out = out_b.decode(errors="replace")
    except asyncio.TimeoutError:
        return {"ok": False, "host": host, "error": "ping timed out"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "host": host, "error": str(e)}

    sent = recv = None
    loss = None
    m = re.search(r"(\d+) packets transmitted, (\d+) (?:packets )?received.*?([\d.]+)% packet loss", out, re.S)
    if m:
        sent, recv, loss = int(m.group(1)), int(m.group(2)), float(m.group(3))
    rtt = {}
    r = re.search(r"= ([\d.]+)/([\d.]+)/([\d.]+)(?:/([\d.]+))? ms", out)
    if r:
        rtt = {"min": float(r.group(1)), "avg": float(r.group(2)), "max": float(r.group(3))}
    return {
        "ok": recv is not None and recv > 0,
        "host": host,
        "packetsSent": sent,
        "packetsReceived": recv,
        "packetLoss": loss,
        "rtt": rtt,
        "output": out,
    }


@app.get("/traceroute")
async def traceroute(host: str = Query(...), max_hops: int = Query(20, ge=1, le=30)):
    if not _valid_host(host):
        return {"ok": False, "host": host, "error": "Invalid host"}
    try:
        proc = await asyncio.create_subprocess_exec(
            "traceroute", "-n", "-w", "2", "-q", "1", "-m", str(max_hops), host,
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
        )
        out_b, _ = await asyncio.wait_for(proc.communicate(), timeout=max_hops * 3 + 5)
        out = out_b.decode(errors="replace")
    except asyncio.TimeoutError:
        return {"ok": False, "host": host, "error": "traceroute timed out"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "host": host, "error": str(e)}

    hops = []
    for line in out.splitlines()[1:]:
        mm = re.match(r"\s*(\d+)\s+(.*)", line)
        if not mm:
            continue
        ipm = re.search(r"(\d{1,3}(?:\.\d{1,3}){3}|[0-9a-fA-F:]{3,})", mm.group(2))
        rtm = re.search(r"([\d.]+) ms", mm.group(2))
        hops.append({
            "hop": int(mm.group(1)),
            "ip": ipm.group(1) if ipm else "*",
            "rtt": (f"{rtm.group(1)} ms" if rtm else ""),
        })
    return {"ok": True, "host": host, "hops": hops, "output": out}


@app.get("/banner")
async def banner(host: str = Query(...), port: int = Query(..., ge=1, le=65535)):
    if not _valid_host(host):
        return {"ok": False, "host": host, "error": "Invalid host"}
    loop = asyncio.get_event_loop()

    def grab():
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(5)
        try:
            s.connect((host, port))
            try:
                if port in (80, 8080, 8000):
                    s.sendall(f"HEAD / HTTP/1.0\r\nHost: {host}\r\n\r\n".encode())
                s.settimeout(4)
                data = s.recv(2048)
                return data.decode(errors="replace")
            except socket.timeout:
                return ""
        finally:
            s.close()

    try:
        text = await asyncio.wait_for(loop.run_in_executor(None, grab), timeout=8)
        return {"ok": True, "host": host, "port": port, "banner": text or "(connected; no banner returned)"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "host": host, "port": port, "error": str(e)}


@app.get("/http-headers")
async def http_headers(url: str = Query(...)):
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=10, verify=False) as client:
            resp = await client.get(url)
        return {
            "ok": True,
            "url": str(resp.url),
            "status": resp.status_code,
            "headers": dict(resp.headers),
        }
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "url": url, "error": str(e)}
