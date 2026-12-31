// Memberi tanda tangan unggah Cloudinary, hanya untuk admin yang sudah login.
const crypto = require('crypto');
const FIREBASE_KEY = 'AIzaSyDwRGLg8qo3ns8_RSQLMrXe3oG7r0w1--s';
const ADMIN_UID = 'y8gCD3qYG6R8HSsgdgZzyC8U3jl1';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const idToken = (req.headers.authorization || '').replace('Bearer ', '');
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const data = await r.json();
    if (!r.ok || data.users?.[0]?.localId !== ADMIN_UID) return res.status(403).json({ error: 'Bukan admin' });

    const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = process.env;
    if (!cloud || !apiKey || !secret) return res.status(500).json({ error: 'Environment variable belum diisi' });

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'knpi';
    const signature = crypto.createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest('hex');
    res.json({ cloud, apiKey, timestamp, folder, signature });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal membuat tanda tangan' });
  }
};
