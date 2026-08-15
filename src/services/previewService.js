const dns = require("dns").promises;
const net = require("net");

function isBlockedIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1") return true;
    if (lower.startsWith("fe80:")) return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    return false;
  }
  return true;
}

async function fetchRemote(url) {
  const target = (url || "").toString();
  if (!target) return { ok: false, status: 400, body: "Missing url parameter" };

  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return { ok: false, status: 400, body: "Invalid URL" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, status: 400, body: "Only http/https URLs are allowed" };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return { ok: false, status: 400, body: "Blocked target host" };
  }
  try {
    const { address } = await dns.lookup(hostname);
    if (isBlockedIp(address)) {
      return { ok: false, status: 400, body: "Blocked target host" };
    }
  } catch {
    return { ok: false, status: 400, body: "Could not resolve host" };
  }
  try {
    const response = await fetch(target, { redirect: "manual" });
    const text = await response.text();
    return { ok: response.ok, status: response.status, body: text };
  } catch (err) {
    return { ok: false, status: 502, body: `Fetch failed: ${err.message}` };
  }
}

module.exports = { fetchRemote };