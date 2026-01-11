// Simple Bun server for local development
const server = Bun.serve({
  port: 3000,
  async fetch(request) {
    const url = new URL(request.url);
    let path = url.pathname;

    // Default to index.html
    if (path === '/') {
      path = '/index.html';
    }

    // Serve from public directory
    const filePath = `./public${path}`;
    const file = Bun.file(filePath);

    if (await file.exists()) {
      // Set correct content type
      const ext = path.split('.').pop();
      const contentTypes = {
        'html': 'text/html; charset=utf-8',
        'css': 'text/css; charset=utf-8',
        'js': 'application/javascript; charset=utf-8',
        'json': 'application/json; charset=utf-8',
        'svg': 'image/svg+xml',
        'png': 'image/png',
        'ico': 'image/x-icon'
      };

      return new Response(file, {
        headers: {
          'Content-Type': contentTypes[ext] || 'text/plain'
        }
      });
    }

    return new Response('Not Found', { status: 404 });
  }
});

console.log(`Server running at http://localhost:${server.port}`);
