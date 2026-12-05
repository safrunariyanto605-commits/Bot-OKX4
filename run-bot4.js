// run-bot4.js - BOT 4 - VERSI KUNCI
// ATURAN: Yang diubah HANYA nama + tempat NV. Selebihnya KUNCI, copy persis BOT3.
// Diubah (nama saja):
//  - BOT 3 -> BOT 4, BOT3 -> BOT4, bot3 -> bot4
//  - BTC_BOT_CORE_LIVE_BACKUP_3 -> _4 (biar backup tidak nimpa bot3)
//  - BOT3_OKX_CREDS -> BOT4_OKX_CREDS (biar storage browser tidak nimpa bot3)
//  - Folder /root/bot3 -> /root/bot4, pm2 bot3 -> bot4, port 8002 -> 8004 (identitas biar bisa jalan bareng, BUKAN logika)
//  - NV: dulu dari file nv.js di VPS, sekarang dari dashboard -> disimpan ke /root/bot4/.env
// DIKUNCI / TIDAK DIUBAH SAMA SEKALI:
//  - Otak: EMA20/50/100, RSI14, skor, confidence, swing high/low, sinyal BUY/SELL/NEUTRAL
//  - Entry, SL, TP1/TP2/TP3, RR 1:2 / 1:3 / 1:4, jarak, validasi, invalidasi
//  - Risk, leverage 1-20, margin ISOLATED/CROSSED, balance, mode LIVE_AUTO/MANUAL, testnet, dryRun, fee, slippage
//  - Semua nilai default tetap ikut kode asli bot3. Panel ENV TIDAK boleh ubah itu.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 8004;
const ROOT = __dirname;
const ENV_FILE = path.join(ROOT, '.env');

function findHtml(){
  const candidates = ['bot4.html','index.html','bot3.html','bot.html'];
  for(const n of candidates){
    const p = path.join(ROOT, n);
    if(fs.existsSync(p)) return p;
  }
  return path.join(ROOT, 'bot4.html');
}

function parseEnvFile(){
  const out = {};
  if(!fs.existsSync(ENV_FILE)) return out;
  const lines = fs.readFileSync(ENV_FILE,'utf8').split(/\r?\n/);
  for(const line of lines){
    const t = line.trim();
    if(!t || t.startsWith('#')) continue;
    const idx = t.indexOf('=');
    if(idx===-1) continue;
    const k = t.slice(0,idx).trim();
    let v = t.slice(idx+1).trim();
    if((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1,-1);
    out[k]=v;
  }
  return out;
}

function mask(v){
  if(!v) return '';
  const s = String(v);
  if(s.length<=4) return '****';
  return '****' + s.slice(-4);
}

// NV SAJA. Tidak ada balance/risk/leverage/mode di sini. Itu KUNCI ikut kode asli bot3.
function envToNV(){
  const e = parseEnvFile();
  return {
    apiKey: e.OKX_API_KEY || e.API_KEY || '',
    apiSecret: e.OKX_API_SECRET || e.API_SECRET || '',
    passphrase: e.OKX_PASSPHRASE || e.PASSPHRASE || '',
    puppeteerPath: e.PUPPETEER_EXECUTABLE_PATH || '/snap/bin/chromium',
  };
}

function writeEnv(obj){
  const cur = parseEnvFile();
  const next = {
    OKX_API_KEY: (obj.apiKey ?? cur.OKX_API_KEY ?? ''),
    OKX_API_SECRET: (obj.apiSecret ?? cur.OKX_API_SECRET ?? ''),
    OKX_PASSPHRASE: (obj.passphrase ?? cur.OKX_PASSPHRASE ?? ''),
    PUPPETEER_EXECUTABLE_PATH: (obj.puppeteerPath ?? cur.PUPPETEER_EXECUTABLE_PATH ?? '/snap/bin/chromium'),
  };
  const lines = [
    '# BOT4 NV - HANYA NV, DIISI VIA DASHBOARD. Yang lain KUNCI ikut kode bot3.',
    '# File ini hanya ada di VPS /root/bot4/.env - JANGAN push ke GitHub',
    `OKX_API_KEY=${next.OKX_API_KEY}`,
    `OKX_API_SECRET=${next.OKX_API_SECRET}`,
    `OKX_PASSPHRASE=${next.OKX_PASSPHRASE}`,
    `PUPPETEER_EXECUTABLE_PATH=${next.PUPPETEER_EXECUTABLE_PATH}`,
    '',
  ];
  fs.writeFileSync(ENV_FILE, lines.join('\n'));
  return next;
}

// Panel NV saja - TIDAK ada setting lain di sini
const NV_PANEL_HTML = `
<div id="bot4NvPanel" style="background:#0f172a;border:1px solid #f59e0b;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;margin-bottom:2px">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
    <b style="font-size:13px;color:#fbbf24">🔐 NV BOT4 - Tanam dari Dashboard</b>
    <span id="bot4NvStatus" style="font-size:11px;color:#94a3b8">Memuat status NV...</span>
  </div>
  <div style="font-size:11px;color:#94a3b8">Hanya NV yang diisi di sini. Selebihnya KUNCI, sama persis BOT3. NV disimpan ke <code>/root/bot4/.env</code> di VPS. Di GitHub hanya ada <code>.env.example</code> kosong.</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
    <div><label style="font-size:11px;color:#cbd5e1">OKX API Key (APK)</label><input id="nvApiKey" type="password" placeholder="Isi APK baru / kosongkan kalau tidak ganti" autocomplete="off" /></div>
    <div><label style="font-size:11px;color:#cbd5e1">OKX API Secret</label><input id="nvApiSecret" type="password" placeholder="Isi Secret baru / kosongkan kalau tidak ganti" autocomplete="off" /></div>
    <div><label style="font-size:11px;color:#cbd5e1">OKX Passphrase</label><input id="nvPassphrase" type="password" placeholder="Isi Passphrase baru / kosongkan kalau tidak ganti" autocomplete="off" /></div>
    <div><label style="font-size:11px;color:#cbd5e1">PUPPETEER_EXECUTABLE_PATH</label><input id="nvPuppeteer" type="text" value="/snap/bin/chromium" /></div>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button id="btnSaveNv4" class="btn btn-amber" style="flex:1">💾 Simpan NV ke VPS</button>
    <button id="btnSaveRestartNv4" class="btn btn-rose" style="flex:1">💾 Simpan NV + Restart BOT4</button>
  </div>
  <div id="bot4NvMsg" style="font-size:11px;color:#6ee7b7;display:none"></div>
  <div style="font-size:10px;color:#94a3b8">🔒 Terkunci (tidak diubah): sinyal, EMA, RSI, Entry, SL, TP1/TP2/TP3, RR, Risk, Leverage, Margin, Balance, Mode, Testnet, DryRun - semua ikut BOT3.</div>
</div>
<script>
(function(){
  async function loadNvStatus(){
    try{
      const r = await fetch('/api/env'); const j = await r.json();
      const el = document.getElementById('bot4NvStatus');
      if(el) el.textContent = 'NV: APK ' + (j.hasApiKey ? j.maskedApiKey : 'KOSONG') + ' | Secret ' + (j.hasSecret?'terisi':'KOSONG') + ' | Pass ' + (j.hasPass?'terisi':'KOSONG');
      if(j.puppeteerPath) document.getElementById('nvPuppeteer').value = j.puppeteerPath;
    }catch(e){}
  }
  async function saveNv(restart){
    const msg = document.getElementById('bot4NvMsg');
    const body = {
      apiKey: document.getElementById('nvApiKey').value.trim(),
      apiSecret: document.getElementById('nvApiSecret').value.trim(),
      passphrase: document.getElementById('nvPassphrase').value.trim(),
      puppeteerPath: document.getElementById('nvPuppeteer').value.trim(),
    };
    if(!body.apiKey) delete body.apiKey;
    if(!body.apiSecret) delete body.apiSecret;
    if(!body.passphrase) delete body.passphrase;
    msg.style.display='block'; msg.style.color='#fbbf24'; msg.textContent='Menyimpan NV...';
    try{
      const r = await fetch('/api/env' + (restart ? '?restart=1' : ''), {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
      const j = await r.json();
      if(!j.ok) throw new Error(j.error||'gagal');
      msg.style.color='#6ee7b7'; msg.textContent = restart ? '✅ NV tersimpan, BOT4 lagi restart (tunggu 5 detik lalu refresh)...' : '✅ NV tersimpan ke /root/bot4/.env. Klik Simpan NV + Restart biar kepakai.';
      document.getElementById('nvApiKey').value=''; document.getElementById('nvApiSecret').value=''; document.getElementById('nvPassphrase').value='';
      loadNvStatus();
      if(restart) setTimeout(()=>location.reload(), 6000);
    }catch(e){ msg.style.color='#fb7185'; msg.textContent='❌ Gagal simpan NV: ' + e.message; }
  }
  document.getElementById('btnSaveNv4').onclick = ()=>saveNv(false);
  document.getElementById('btnSaveRestartNv4').onclick = ()=>saveNv(true);
  loadNvStatus();
})();
</script>
`;

function injectBot4(html){
  let out = html;
  // HANYA nama. Urutan penting: yang panjang dulu biar tidak dobel ganti.
  out = out.split('BTC_BOT_CORE_LIVE_BACKUP_3').join('BTC_BOT_CORE_LIVE_BACKUP_4');
  out = out.split('BOT3_OKX_CREDS').join('BOT4_OKX_CREDS');
  out = out.split('BOT 3').join('BOT 4');
  out = out.split('Bot 3').join('Bot 4');
  out = out.split('BOT3').join('BOT4');
  out = out.split('Bot3').join('Bot4');
  out = out.split('bot3').join('bot4');
  out = out.split('BTC BOT 3').join('BTC BOT 4');
  // Suntik panel NV saja, di atas grid. Tidak ada ubahan logika lain.
  if(out.includes('<div class="grid12">')){
    out = out.replace('<div class="grid12">', NV_PANEL_HTML + '\n<div class="grid12">');
  } else {
    out = out.replace('</body>', NV_PANEL_HTML + '\n</body>');
  }
  return out;
}

function sendJson(res, obj, code=200){
  res.writeHead(code, {'Content-Type':'application/json'});
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req,res)=>{
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if(url.pathname === '/api/env' && req.method === 'GET'){
    const nv = envToNV();
    return sendJson(res, {
      ok:true, bot:'bot4', port:PORT,
      hasApiKey: Boolean(nv.apiKey), maskedApiKey: mask(nv.apiKey),
      hasSecret: Boolean(nv.apiSecret), hasPass: Boolean(nv.passphrase),
      puppeteerPath: nv.puppeteerPath,
      envFileExists: fs.existsSync(ENV_FILE),
    });
  }
  if(url.pathname === '/api/env' && req.method === 'POST'){
    let body='';
    req.on('data', c=> body+=c);
    req.on('end', ()=>{
      try{
        const obj = JSON.parse(body||'{}');
        const cur = parseEnvFile();
        const merged = {
          apiKey: obj.apiKey || cur.OKX_API_KEY || '',
          apiSecret: obj.apiSecret || cur.OKX_API_SECRET || '',
          passphrase: obj.passphrase || cur.OKX_PASSPHRASE || '',
          puppeteerPath: obj.puppeteerPath || cur.PUPPETEER_EXECUTABLE_PATH || '/snap/bin/chromium',
        };
        writeEnv(merged);
        const doRestart = url.searchParams.get('restart')==='1';
        if(doRestart){
          setTimeout(()=>{ exec('pm2 restart bot4 --update-env', ()=>{}); }, 800);
        }
        return sendJson(res, {ok:true, restarted: doRestart, message: doRestart ? 'NV tersimpan, bot4 restart...' : 'NV tersimpan'});
      }catch(err){ return sendJson(res, {ok:false, error: err.message}, 400); }
    });
    return;
  }
  if(url.pathname === '/nv.js'){
    const nv = envToNV();
    // Hanya NV yang dikirim. Selebihnya biar HTML pakai default KUNCI-nya sendiri (sama persis bot3).
    res.writeHead(200, {'Content-Type':'application/javascript'});
    res.end(`window.BOT_NV = ${JSON.stringify(nv)}; window.__BOT_NV__ = window.BOT_NV;`);
    return;
  }
  if(url.pathname === '/health' || url.pathname === '/api/health'){
    return sendJson(res, {ok:true, bot:'bot4', port:PORT, time: new Date().toISOString(), envExists: fs.existsSync(ENV_FILE)});
  }
  if(url.pathname === '/' || url.pathname === '/index.html'){
    const htmlPath = findHtml();
    if(!fs.existsSync(htmlPath)){
      res.writeHead(404, {'Content-Type':'text/html'});
      res.end('<h1>BOT4: file bot4.html belum ada</h1><p>Copy dulu dari bot3: <code>cp /root/bot3/*.html /root/bot4/bot4.html</code> lalu <code>pm2 restart bot4 --update-env</code></p>');
      return;
    }
    let html = fs.readFileSync(htmlPath,'utf8');
    html = injectBot4(html);
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(html);
    return;
  }
  const filePath = path.join(ROOT, url.pathname);
  if(fs.existsSync(filePath) && fs.statSync(filePath).isFile()){
    res.writeHead(200);
    fs.createReadStream(filePath).pipe(res);
    return;
  }
  res.writeHead(404); res.end('Not found - BOT4');
});

server.listen(PORT, ()=> console.log(`[BOT4] alive - dashboard http://0.0.0.0:${PORT} - NV via dashboard, .env di /root/bot4/.env`));
setInterval(()=> console.log('[BOT4] alive'), 5*60*1000);
