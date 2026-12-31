// Halaman pratinjau untuk WhatsApp/Facebook/dll: berisi judul, ringkasan, dan gambar.
// Pengunjung biasa otomatis diteruskan ke aplikasi.
const BASE = 'https://firestore.googleapis.com/v1/projects/pkknpicibinong/databases/(default)/documents/knpicibinong/';
const KEY = 'AIzaSyDwRGLg8qo3ns8_RSQLMrXe3oG7r0w1--s';
const DATA = { berita: 'news-data', kegiatan: 'activity-data', mitra: 'mitra-data' };

async function doc(name) {
  const r = await fetch(BASE + name + '?key=' + KEY);
  return r.ok ? (await r.json()).fields || null : null;
}
async function load(key) {
  const f = await doc(key);
  if (!f) return null;
  let value = f.value && f.value.stringValue;
  if (f.chunked && f.chunked.booleanValue) {
    const parts = await Promise.all(Array.from({ length: Number(f.count.integerValue) }, (_, i) => doc(key + '__chunk_' + i)));
    value = parts.map(p => (p ? p.part.stringValue : '')).join('');
  }
  return value ? JSON.parse(value) : null;
}
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plain = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const BITMAP = /data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)/;
const REMOTE = /https:\/\/res\.cloudinary\.com\/[^"'\s<>]+/;

module.exports = async (req, res) => {
  const { type, id, img } = req.query;
  const origin = 'https://' + req.headers.host;
  const known = Object.prototype.hasOwnProperty.call(DATA, type);
  let item = null, cfg = null;
  try {
    if (known) item = ((await load(DATA[type])) || []).find(x => x.id === id);
    if (!img) cfg = await load('site-config');
  } catch (e) { console.error(e); }

  // Foto sampul; bila tidak ada, foto pertama di dalam isi
  const found = item && [item.image, item.cover, item.content, item.caption, ...(item.photos || [])]
    .map(s => BITMAP.exec(s || '') || REMOTE.exec(s || '')).find(Boolean);
  const remote = found && !found[1] ? found[0] : null;

  if (img) {
    if (remote) { res.writeHead(302, { Location: remote }); return res.end(); }
    if (!found) { res.writeHead(302, { Location: '/favicon-512.png' }); return res.end(); }
    res.setHeader('Content-Type', found[1]);
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
    return res.end(Buffer.from(found[2], 'base64'));
  }

  const org = (cfg && cfg.orgName) || 'PK KNPI Cibinong';
  const title = (item && (item.title || item.name)) || org;
  const desc = plain(item ? item.excerpt || item.desc || item.caption || item.content : cfg && cfg.heroSubtitle).slice(0, 160)
    || 'Portal resmi ' + org;
  const url = origin + (known ? '/' + type + '/' + encodeURIComponent(id) : '/beranda');
  const image = remote || origin + (found ? '/api/share?type=' + type + '&id=' + encodeURIComponent(id) + '&img=1' : '/favicon-512.png');
  const target = known ? '/#' + type + '-' + encodeURIComponent(id) : '/';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.end(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${esc(org)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
</head><body><script>location.replace(${JSON.stringify(target)})</script>
<a href="${esc(target)}">Buka ${esc(title)}</a></body></html>`);
};
