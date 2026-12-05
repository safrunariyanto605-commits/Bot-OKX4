// run-bot4.js - BOT 4 - COPY PERSIS BOT3, HANYA GANTI NAMA + PORT
// TIDAK ADA PANEL TAMBAHAN. Panel kunci OKX pakai yang asli di dalam bot4.html
// (OKX Futures Key -> Set Kredensial Adapter), sama persis kayak BOT3.
// Yang diubah HANYA: BOT3 -> BOT4, bot3 -> bot4, port 8002 -> 8004
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8004;
const ROOT = __dirname;

function findHtml(){
  const candidates = ['bot4.html','index.html','bot3.html','bot.html'];
  for(const n of candidates){
    const p = path.join(ROOT, n);
    if(fs.existsSync(p)) return p;
  }
  return path.join(ROOT, 'bot4.html');
}

function injectBot4(html){
  let out = html;
  // HANYA nama. Urutan penting: yang panjang dulu.
  out = out.split('BTC_BOT_CORE_LIVE_BACKUP_3').join('BTC_BOT_CORE_LIVE_BACKUP_4');
  out = out.split('BOT3_OKX_CREDS').join('BOT4_OKX_CREDS');
  out = out.split('BOT 3').join('BOT 4');
  out = out.split('Bot 3').join('Bot 4');
  out = out.split('BOT3').join('BOT4');
  out = out.split('Bot3').join('Bot4');
  out = out.split('bot3').join('bot4');
  out = out.split('BTC BOT 3').join('BTC BOT 4');
  // TIDAK ADA SUNTIKAN PANEL APAPUN DI SINI
  return out;
}

const server = http.createServer((req,res)=>{
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if(url.pathname === '/' || url.pathname === '/index.html'){
    const htmlPath = findHtml();
    if(!fs.existsSync(htmlPath)){
      res.writeHead(404, {'Content-Type':'text/html'});
      res.end('<h1>BOT4: file bot4.html belum ada</h1>');
      return;
    }
    let html = fs.readFileSync(htmlPath,'utf8');
    html = injectBot4(html);
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(html);
    return;
  }
  if(url.pathname === '/health' || url.pathname === '/api/health'){
    res.writeHead(200, {'Content-Type':'application/json'});
    res.end(JSON.stringify({ok:true, bot:'bot4', port:PORT, time: new Date().toISOString()}));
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

server.listen(PORT, '0.0.0.0', ()=> console.log(`[BOT4] alive - dashboard http://0.0.0.0:${PORT}`));
setInterval(()=> console.log('[BOT4] alive'), 5*60*1000);
