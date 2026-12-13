const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const fields = {
  name: 'Clinic name',
  tagline: 'Tagline',
  welcome: 'Welcome message',
  services: 'Services',
  phone: 'Phone',
  address: 'Address',
  hours: 'Opening hours',
};

const defaults = {
  name: 'The Foot Clinic',
  tagline: 'Taking better care of your feet',
  welcome: 'Welcome to our clinic. We are here to help you keep moving comfortably.',
  services: 'Contact us to learn more about our podiatry services and appointments.',
  phone: 'Contact the clinic for appointments',
  address: 'Add your clinic address',
  hours: 'Contact the clinic for opening hours',
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function page(title, content) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><link rel="stylesheet" href="/style.css"></head>
<body>${content}</body></html>`;
}

function createApp({ password, dataDir }) {
  if (!password) throw new Error('ADMIN_PASSWORD must be set');
  const file = path.join(dataDir, 'clinic.json');
  const token = crypto.randomBytes(32).toString('hex');
  const expectedAuth = crypto.createHash('sha256').update(`admin:${password}`).digest();

  function readClinic() {
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      return Object.fromEntries(Object.keys(fields).map(key => [
        key, typeof saved[key] === 'string' ? saved[key] : defaults[key],
      ]));
    } catch (error) {
      if (error.code === 'ENOENT') return defaults;
      throw error;
    }
  }

  function authorized(req) {
    const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(req.headers.authorization || '');
    if (!match) return false;
    const supplied = crypto.createHash('sha256').update(Buffer.from(match[1], 'base64')).digest();
    return crypto.timingSafeEqual(supplied, expectedAuth);
  }

  function send(res, status, body, type = 'text/html; charset=utf-8', headers = {}) {
    res.writeHead(status, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      'Cache-Control': 'no-store',
      ...headers,
    });
    res.end(body);
  }

  return http.createServer((req, res) => {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      return send(res, 400, 'Invalid URL', 'text/plain; charset=utf-8');
    }
    if (req.method === 'GET' && url.pathname === '/style.css') {
      return send(res, 200, fs.readFileSync(path.join(__dirname, 'style.css')), 'text/css; charset=utf-8');
    }
    if (url.pathname === '/admin' && !authorized(req)) {
      return send(res, 401, 'Authentication required', 'text/plain; charset=utf-8', {
        'WWW-Authenticate': 'Basic realm="Clinic admin", charset="UTF-8"',
      });
    }
    if (req.method === 'GET' && url.pathname === '/') {
      try {
        const clinic = readClinic();
        const c = Object.fromEntries(Object.entries(clinic).map(([key, value]) => [key, escapeHtml(value)]));
        return send(res, 200, page(clinic.name, `
<header class="site-header"><div class="container header-inner"><a class="brand" href="/">✳ <span>${c.name}</span></a><a class="nav-link" href="#contact">Contact us <span aria-hidden="true">↗</span></a></div></header>
<main>
  <section class="hero"><div class="container hero-inner"><p class="eyebrow">WELCOME TO ${c.name}</p><h1>${c.tagline}</h1><p class="lead">${c.welcome}</p><a class="button" href="#contact">Get in touch <span aria-hidden="true">↗</span></a></div><div class="hero-decoration" aria-hidden="true">✳</div></section>
  <section class="section"><div class="container about-grid"><div><p class="eyebrow">HOW WE CAN HELP</p><h2>Care for every step.</h2></div><div><h3>Our services</h3><p class="preserve">${c.services}</p></div></div></section>
  <section class="section contact-section" id="contact"><div class="container"><p class="eyebrow">WE’RE HERE TO HELP</p><h2>Come say hello.</h2><p class="section-intro">Get in touch with our clinic to find out more.</p><div class="contact-grid"><div><h3>Phone</h3><p class="preserve">${c.phone}</p></div><div><h3>Visit us</h3><p class="preserve">${c.address}</p></div><div><h3>Opening hours</h3><p class="preserve">${c.hours}</p></div></div></div></section>
</main><footer><div class="container footer-inner"><span>✳ ${c.name}</span><span>Care for every step.</span></div></footer>`));
      } catch {
        return send(res, 500, 'Unable to load clinic information.', 'text/plain; charset=utf-8');
      }
    }
    if (req.method === 'GET' && url.pathname === '/admin') {
      try {
        const clinic = readClinic();
        const inputs = Object.entries(fields).map(([key, label]) => `
<label for="${key}">${label}</label><textarea id="${key}" name="${key}" rows="${['welcome', 'services', 'address', 'hours'].includes(key) ? 3 : 1}" maxlength="2000" required>${escapeHtml(clinic[key])}</textarea>`).join('');
        return send(res, 200, page('Edit clinic information', `
<header class="site-header"><div class="container header-inner"><a class="brand" href="/">✳ <span>Clinic admin</span></a><a class="nav-link" href="/">View website ↗</a></div></header>
<main class="admin container"><p class="eyebrow">YOUR WEBSITE</p><h1>Edit clinic information</h1><p>Update the details visitors see on your front page.</p>
${url.searchParams.has('saved') ? '<p class="success" role="status">Your changes have been saved.</p>' : ''}
<form method="post" action="/admin"><input type="hidden" name="token" value="${token}">${inputs}<button class="button" type="submit">Save changes</button></form></main>`));
      } catch {
        return send(res, 500, 'Unable to load clinic information.', 'text/plain; charset=utf-8');
      }
    }
    if (req.method === 'POST' && url.pathname === '/admin') {
      if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
        return send(res, 415, 'Unsupported content type', 'text/plain; charset=utf-8');
      }
      const chunks = [];
      let size = 0;
      req.on('data', chunk => {
        size += chunk.length;
        if (size <= 64 * 1024) chunks.push(chunk);
      });
      req.on('end', () => {
        if (size > 64 * 1024) return send(res, 413, 'Request too large', 'text/plain; charset=utf-8');
        const params = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
        if (params.get('token') !== token) return send(res, 403, 'Invalid form token', 'text/plain; charset=utf-8');
        const clinic = {};
        for (const key of Object.keys(fields)) {
          const value = params.get(key);
          if (params.getAll(key).length !== 1 || !value || !value.trim() || value.length > 2000) {
            return send(res, 400, 'Please fill in every field (maximum 2000 characters each).', 'text/plain; charset=utf-8');
          }
          clinic[key] = value.trim();
        }
        try {
          fs.mkdirSync(dataDir, { recursive: true });
          fs.writeFileSync(file, JSON.stringify(clinic, null, 2), { mode: 0o600 });
          return send(res, 303, '', 'text/plain; charset=utf-8', { Location: '/admin?saved=1' });
        } catch {
          return send(res, 500, 'Unable to save clinic information.', 'text/plain; charset=utf-8');
        }
      });
      return;
    }
    return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  });
}

if (require.main === module) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    console.error('ADMIN_PASSWORD must be set');
    process.exit(1);
  }
  const port = Number(process.env.PORT || 3000);
  createApp({ password, dataDir: process.env.DATA_DIR || path.join(__dirname, 'data') })
    .listen(port, '0.0.0.0', () => console.log(`Clinic website listening on port ${port}`));
}

module.exports = { createApp };
