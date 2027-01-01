// Pusat Unduhan, Cadangan Data, dan Statistik Pengunjung
(() => {
  const KATEGORI = ['AD/ART', 'SK Kepengurusan', 'Proposal', 'Format Surat'];
  const BAGIAN = ['berita', 'kegiatan', 'mitra', 'unduhan'];
  let DOCS = [], siap = false, gagal = false;
  const db = () => _fbDb.collection('statistik');
  const hari = (mundur = 0) => { const d = new Date(Date.now() - mundur * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const unduhFile = (nama, isi, tipe) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /* ---------- Pusat Unduhan ---------- */
  (async () => {
    try { const r = await window.storage.get('docs-data'); DOCS = r ? JSON.parse(r.value) : []; siap = true; }
    catch (e) { gagal = true; }
    if ((page === 'unduhan' || page === 'admin') && !document.querySelector('#view .sk')) render();
  })();
  const status = () => `<div class="empty">${gagal ? 'Dokumen gagal dimuat. Muat ulang halaman.' : 'Memuat dokumen...'}</div>`;
  const halaman = () => `<div class="section"><div class="section-head"><h2>Pusat Unduhan</h2></div></div>` + (!siap ? status() : KATEGORI.map(k => {
    const isi = DOCS.filter(d => d.kategori === k);
    return `<div class="card"><h3>${k}</h3>${isi.map(d => `<p style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:8px"><span>${esc(d.judul)}</span><a class="btn btn-primary btn-sm" href="${esc(d.url)}" target="_blank" rel="noopener">Unduh</a></p>`).join('') || '<p>Belum ada dokumen.</p>'}</div>`;
  }).join(''));

  window.adminUnduhan = () => !siap ? status() : `
    <div class="section"><div class="section-head"><h2>Tambah Dokumen</h2></div></div>
    <div class="card">
      <p style="margin-bottom:10px">Semua dokumen di sini <b>bisa diunduh siapa saja</b>. Jangan unggah berkas berisi KTP, nomor rekening, atau data pribadi.</p>
      <div class="field"><label>Judul</label><input type="text" id="dcJudul"></div>
      <div class="field"><label>Kategori</label><select id="dcKat">${KATEGORI.map(k => `<option>${k}</option>`).join('')}</select></div>
      <div class="field"><label>Berkas (PDF/Word/Excel, maks. 10 MB)</label><input type="file" id="dcFile" accept=".pdf,.doc,.docx,.xls,.xlsx"></div>
      <div class="field"><label>atau tautan (mis. Google Drive)</label><input type="text" id="dcUrl" placeholder="https://..."></div>
      <button class="btn btn-primary btn-block" id="dcBtn" onclick="simpanDokumen()">Simpan Dokumen</button>
    </div>
    ${DOCS.map(d => `<div class="card"><h3>${esc(d.judul)}</h3><p>${esc(d.kategori)}</p><button class="btn btn-danger btn-sm" onclick="hapusDokumen('${d.id}')">Hapus</button></div>`).join('')}`;

  async function unggah(file) {
    if (file.size > 10 * 1024 * 1024) throw new Error('berkas lebih dari 10 MB');
    const token = await firebase.auth().currentUser.getIdToken();
    const s = await fetch('/api/sign-upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    if (!s.ok) throw new Error('izin unggah ditolak');
    const { cloud, apiKey, timestamp, folder, signature } = await s.json();
    const form = new FormData();
    Object.entries({ file, api_key: apiKey, timestamp, folder, signature }).forEach(([k, v]) => form.append(k, v));
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, { method: 'POST', body: form });
    if (!r.ok) throw new Error('unggah gagal');
    return (await r.json()).secure_url;
  }
  async function tulis(baru) {
    SAVED['docs-data'] = DOCS;
    await simpan('docs-data', baru, () => {});
    DOCS = baru; render();
  }
  window.simpanDokumen = async () => {
    const el = id => document.getElementById(id);
    const judul = el('dcJudul').value.trim(), kategori = el('dcKat').value, file = el('dcFile').files[0], tombol = el('dcBtn');
    let url = el('dcUrl').value.trim();
    if (!judul || (!file && !/^https:\/\//.test(url))) return toast('Isi judul, lalu pilih berkas atau tautan https');
    tombol.disabled = true; tombol.textContent = 'Menyimpan...';
    try {
      if (file) url = await unggah(file);
      await tulis([{ id: uid(), judul, kategori, url }, ...DOCS]);
      toast('Dokumen disimpan');
    } catch (e) { toast('Gagal: ' + e.message); tombol.disabled = false; tombol.textContent = 'Simpan Dokumen'; }
  };
  window.hapusDokumen = async id => {
    if (!confirm('Hapus dokumen ini dari daftar?')) return;
    await tulis(DOCS.filter(d => d.id !== id)); toast('Dokumen dihapus');
  };

  window.daftarDokumen = () => DOCS;

  /* ---------- Cadangan data ---------- */
  window.cadangkan = async () => {
    if (LOAD_FAILED || !siap) return toast('Data belum lengkap, muat ulang dulu');
    try {
      await loadMsg();
      const s = await db().get();
      const statistik = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
      unduhFile(`cadangan-knpi-${hari()}.json`, JSON.stringify({ dibuat: new Date().toISOString(), pengaturan: CFG, berita: NEWS, kegiatan: ACT, mitra: MITRA, dokumen: DOCS, aspirasi: await window.dataAspirasi(), pesan: MSG, statistik }, null, 2), 'application/json');
    } catch (e) { console.error(e); toast('Cadangan gagal dibuat'); }
  };

  /* ---------- Statistik ---------- */
  function catat(bagian) {
    try {
      if (page === 'admin' || localStorage.getItem('kc-admin')) return;
      const t = hari(), inc = firebase.firestore.FieldValue.increment;
      const baru = localStorage.getItem('kc-kunjung') !== t;
      const data = { halaman: inc(1), kunjungan: inc(baru ? 1 : 0) };
      if (BAGIAN.includes(bagian)) data[bagian] = inc(1);
      localStorage.setItem('kc-kunjung', t);
      db().doc(t).set(data, { merge: true }).catch(() => { if (baru) localStorage.removeItem('kc-kunjung'); });
    } catch (e) { /* statistik tidak boleh mengganggu aplikasi */ }
  }
  let BARIS = [];
  async function muatStatistik() {
    const kotak = document.getElementById('stat');
    try {
      const s = await db().where(firebase.firestore.FieldPath.documentId(), '>=', hari(29)).get();
      BARIS = s.docs.map(d => ({ tanggal: d.id, ...d.data() })).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
      const jml = (k, n) => BARIS.filter(b => b.tanggal >= hari(n - 1)).reduce((t, b) => t + (b[k] || 0), 0);
      const tabel = [['Kunjungan', 'kunjungan'], ['Tayangan', 'halaman'], ['Berita', 'berita'], ['Kegiatan', 'kegiatan'], ['Mitra', 'mitra'], ['Unduhan', 'unduhan']];
      kotak.innerHTML = `<table style="width:100%;font-size:12px;text-align:right;line-height:2"><tr><th></th><th>Hari ini</th><th>7 hari</th><th>30 hari</th></tr>${tabel.map(([l, k]) => `<tr><td style="text-align:left">${l}</td><td>${jml(k, 1)}</td><td>${jml(k, 7)}</td><td>${jml(k, 30)}</td></tr>`).join('')}</table>`;
    } catch (e) { console.error(e); kotak.textContent = 'Statistik gagal dimuat. Pastikan aturan Firestore sudah diperbarui.'; }
  }
  window.unduhStatistik = () => {
    const kolom = ['tanggal', 'kunjungan', 'halaman', ...BAGIAN];
    unduhFile(`statistik-knpi-${hari()}.csv`, '\ufeff' + [kolom.join(';'), ...BARIS.map(b => kolom.map(k => b[k] || 0).join(';'))].join('\n'), 'text/csv');
  };
  const ringkasanLama = adminRingkasan;
  window.adminRingkasan = () => ringkasanLama() + `
    <div class="section"><div class="section-head"><h2>Statistik Pengunjung</h2></div></div>
    <div class="card"><div id="stat">Memuat...</div><button class="btn btn-outline btn-sm" style="margin-top:10px" onclick="unduhStatistik()">Unduh laporan (CSV)</button></div>
    <div class="card"><h3>Cadangan Data</h3><p>Berkas ini memuat pesan dan nomor kontak pengunjung. Simpan di tempat pribadi.</p><button class="btn btn-primary btn-sm" style="margin-top:10px" onclick="cadangkan()">Unduh cadangan</button></div>`;

  /* ---------- Penyambung ke aplikasi ---------- */
  let terakhir = '';
  const renderLama = render;
  window.render = (...a) => {
    renderLama(...a);
    const v = document.getElementById('view');
    if (page === 'unduhan') v.innerHTML = halaman();
    if (page === 'beranda') v.insertAdjacentHTML('beforeend', `<div class="section"><button class="btn btn-outline btn-block" onclick="go('unduhan')">Pusat Unduhan Dokumen</button></div>`);
    document.querySelector('.ft-menu')?.insertAdjacentHTML('beforeend', `<button onclick="go('unduhan')">Unduhan</button>`);
    try { if (adminAuthed) localStorage.setItem('kc-admin', '1'); } catch (e) {}
    if (document.getElementById('stat')) muatStatistik();
    if (page !== terakhir) { terakhir = page; catat(page); }
  };
  [['openNews', 'berita'], ['openActivity', 'kegiatan'], ['openMitra', 'mitra']].forEach(([fn, bagian]) => {
    const asli = window[fn];
    window[fn] = id => { asli(id); catat(bagian); };
  });
  if (location.hash === '#unduhan') page = 'unduhan';
})();
