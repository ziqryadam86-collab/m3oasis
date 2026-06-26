import http from 'http';

const url = "https://www.kds.tw/tv/malaysia-tv-channels-online/oasis/";
const headers = { 
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 
  "Referer": "https://www.kds.tw/" 
};

const server = http.createServer(async (req, res) => {
  // Set CORS header supaya boleh dimainkan di mana-mana player
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  try {
    // 1. Ambil HTML dari halaman utama
    let response = await fetch(url, { headers });
    let html = await response.text();
    
    let match = html.match(/(https?[:\/\\]+[^\s"']+\.m3u8[^\s"']*)/i);
    let link = match ? match[1].replace(/\\\//g, '/').replace(/\\/g, '') : "";
    
    if (!link) {
      // 2. Cari semua iframe jika link utama tiada
      let iframes = html.match(/iframe[^>]+src=["']([^"']+)["']/gi);
      let ifrUrl = "";
      
      if (iframes) {
        for (let ifr of iframes) {
          let srcMatch = ifr.match(/src=["']([^"']+)["']/i);
          if (srcMatch) {
            let src = srcMatch[1];
            if (src.includes("player") || src.includes("embed") || src.includes("kds.tw") || src.includes("live")) {
              ifrUrl = src.startsWith('//') ? 'https:' + src : src;
              break;
            }
          }
        }
      }

      if (!ifrUrl) {
        let ifr = html.match(/iframe[^>]+src=["']([^"']+)["']/i);
        if (ifr) ifrUrl = ifr[1].startsWith('//') ? 'https:' + ifr[1] : ifr[1];
      }

      if (ifrUrl) {
        let response2 = await fetch(ifrUrl, { headers: { ...headers, "Referer": url } });
        let html2 = await response2.text();
        let match2 = html2.match(/(https?[:\/\\]+[^\s"']+\.m3u8[^\s"']*)/i);
        if (match2) link = match2[1].replace(/\\\//g, '/').replace(/\\/g, '');
      }
    }

    if (link) {
      res.writeHead(200, { "Content-Type": "application/x-mpegURL" });
      res.end(`#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080\n${link}\n`);
    } else {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("# Error: Gagal dapatkan link");
    }

  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("# Error: " + e.message);
  }
});

// Koyeb akan memberikan PORT secara automatik, jika tiada ia guna port 8000
const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`Pelayan aktif 24 jam pada port ${PORT}`);
});
        
