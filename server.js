const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const port = parseInt(process.env.PORT, 10) || 5500;
const host = '0.0.0.0';
const root = path.resolve(__dirname);

function getPublicUrl(req) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const forwardedHost = req.headers['x-forwarded-host'];

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return `http://localhost:${port}`;
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function getMimeType(filePath) {
  return mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function getCacheControl(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (['.html', '.js', '.css', '.json', '.map', '.svg', '.webmanifest'].includes(extension)) {
    return 'no-store, no-cache, must-revalidate, max-age=0';
  }

  return 'public, max-age=31536000, immutable';
}

function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

async function serveFile(filePath, res) {
  try {
    const fileData = await fs.promises.readFile(filePath);
    res.writeHead(200, {
      'Content-Type': getMimeType(filePath),
      'Cache-Control': getCacheControl(filePath),
    });
    res.end(fileData);
  } catch (error) {
    if (error.code === 'ENOENT') {
      const indexFile = path.join(root, 'index.html');
      const indexData = await fs.promises.readFile(indexFile);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      });
      res.end(indexData);
    } else {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Server error');
    }
  }
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  let requestedPath = decodeURIComponent(requestUrl.pathname);
  if (requestedPath.endsWith('/')) {
    requestedPath += 'index.html';
  }

  const filePath = path.join(root, requestedPath);
  const normalizedPath = path.normalize(filePath);

  if (!normalizedPath.startsWith(root)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  serveFile(normalizedPath, res).catch(() => {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Server error');
  });
});

server.listen(port, host, () => {
  console.log(`Serwer uruchomiony pod adresem http://${host}:${port}/`);
  const localIPs = getLocalIPs();
  if (localIPs.length > 0) {
    console.log('Możesz otworzyć aplikację także na innych urządzeniach w tej samej sieci:');
    localIPs.forEach((ip) => console.log(`  http://${ip}:${port}/`));
  } else {
    console.log('Nie znaleziono lokalnego adresu IPv4.');
  }
});
