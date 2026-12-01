import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import bondlight from './api/bondlight.mjs';

const directory = resolve(fileURLToPath(new URL('./dist', import.meta.url)));
const port = Number(process.env.SCALE_LAB_PORT ?? 4173);
const mimeTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (request, response) => {
  try {
    const loopback = request.headers.host === 'localhost:' + port ? 'localhost' : '127.0.0.1';
    const url = new URL(request.url, 'http://' + loopback + ':' + port);
    if (url.pathname === '/api/bondlight') {
      const canHaveBody = request.method !== 'GET' && request.method !== 'HEAD';
      const result = await bondlight.fetch(new Request(url, {
        method: request.method, headers: request.headers,
        ...(canHaveBody ? { body: request, duplex: 'half' } : {}),
      }));
      response.writeHead(result.status, Object.fromEntries(result.headers));
      response.end(Buffer.from(await result.arrayBuffer()));
      return;
    }
    const path = resolve(directory, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(directory + sep) || !(await stat(path)).isFile()) {
      response.writeHead(404).end();
      return;
    }
    const type = mimeTypes[extname(path)] ?? 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Scale Lab is running at http://127.0.0.1:' + port));
