// Screenshots a page: node scripts/motion/shot.mjs <url> <out.png> [width] [height]. Needs Chrome with remote
// debugging (MOTION_CHROME_ORIGIN, default http://127.0.0.1:9477); waits for window.ready on the page.
import fs from 'node:fs/promises';
const [url, out, width = '1800', height = '760'] = process.argv.slice(2);
const chrome = process.env.MOTION_CHROME_ORIGIN || 'http://127.0.0.1:9477';
const tab = await (await fetch(`${chrome}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = event => { const m = JSON.parse(event.data); if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
try {
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: Number(height), deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  const start = Date.now();
  for (;;) {
    const r = await send('Runtime.evaluate', { expression: 'window.ready===true', returnByValue: true });
    if (r.result?.value) break;
    if (errors.length) throw new Error(errors.join('\n'));
    if (Date.now() - start > 90000) throw new Error(`Timed out waiting for ${url}`);
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  await new Promise(resolve => setTimeout(resolve, Number(process.env.MOTION_SHOT_WAIT || 200)));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  await fs.writeFile(out, Buffer.from(shot.data, 'base64'));
  if (errors.length) console.error(errors.join('\n'));
  console.log(`wrote ${out}`);
} finally { await fetch(`${chrome}/json/close/${tab.id}`).catch(() => {}); ws.close(); }
