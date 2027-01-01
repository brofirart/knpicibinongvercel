// Aspirasi Pemuda dan Pencarian
(() => {
  const STATUS = { menunggu: 'Menunggu', diterima: 'Diterima', diproses: 'Diproses', selesai: 'Selesai' };
  const PUBLIK = ['diterima', 'diproses', 'selesai'];
  const kol = () => _fbDb.collection('aspirasi');
  const kontak = () => _fbDb.collection('aspirasi_kontak');
  const el = id => document.getElementById(id);
  const urut = s => s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.waktu?.seconds || 0) - (a.waktu?.seconds || 0));
  const publik = async () => urut(await kol().where('status', 'in', PUBLIK).get());
  const tgl = a => a.waktu ? new Date(a.waktu.seconds * 1000).toLocaleDateString('id-ID') : '';
  const judul = t => `<div class="section"><div class="section-head"><h2>${t}</h2></div></div>`;
  const kartu = a => `<div class="card"><span class="badge">${STATUS[a.status] || ''}</span><h3>${esc(a.judul)}</h3><p style="white-space:pre-line">${esc(a.isi)}</p><p style="font-size:11px">${esc(a.nama || 'Anonim')} · ${tgl(a)}</p>${a.tanggapan ? `<p style="margin-top:8px"><b>Tanggapan:</b> ${esc(a.tanggapan)}</p>` : ''}</div>`;

  /* ---------- Halaman aspirasi ---------- */
  const halamanAspirasi = () => judul('Aspirasi Pemuda') + `
    <div class="card">
      <p style="margin-bottom:10px">Usulan tampil setelah disetujui admin. Jangan tulis data pribadi di judul atau isi.</p>
      <div class="field"><label>Nama (boleh kosong)</label><input type="text" id="asNama" maxlength="60"></div>
      <div class="field"><label>No. WhatsApp (opsional, hanya dilihat admin)</label><input type="text" id="asWa" maxlength="20"></div>
      <div class="field"><label>Judul</label><input type="text" id="asJudul" maxlength="100"></div>
      <div class="field"><label>Isi usulan</label><textarea id="asIsi" rows="5" maxlength="1000"></textarea></div>
      <button class="btn btn-primary btn-block" id="asKirim" onclick="kirimAspirasi()">Kirim Aspirasi</button>
    </div><div id="asDaftar"><div class="empty">Memuat aspirasi...</div></div>`;
  async function isiDaftar() {
    const kotak = el('asDaftar');
    try { kotak.innerHTML = (await publik()).map(kartu).join('') || '<div class="empty">Belum ada aspirasi yang ditampilkan.</div>'; }
    catch (e) { console.error(e); kotak.innerHTML = '<div class="empty">Aspirasi gagal dimuat.</div>'; }
  }
  window.kirimAspirasi = async () => {
    const [nama, wa, j, isi] = ['asNama', 'asWa', 'asJudul', 'asIsi'].map(i => el(i).value.trim());
    if (j.length < 3 || isi.length < 10) return toast('Judul minimal 3 huruf, isi minimal 10 huruf');
    if (Date.now() - (+localStorage.getItem('kc-asp') || 0) < 60000) return toast('Tunggu satu menit sebelum mengirim lagi');
    const tombol = el('asKirim'); tombol.disabled = true;
    try {
      const ref = kol().doc(), batch = _fbDb.batch();
      batch.set(ref, { nama, judul: j, isi, status: 'menunggu', waktu: firebase.firestore.FieldValue.serverTimestamp() });
      if (wa) batch.set(kontak().doc(ref.id), { wa });
      await batch.commit();
      localStorage.setItem('kc-asp', Date.now());
      ['asJudul', 'asIsi'].forEach(i => el(i).value = '');
      toast('Terkirim. Menunggu persetujuan admin');
    } catch (e) { console.error(e); toast('Gagal mengirim, coba lagi'); }
    tombol.disabled = false;
  };

  /* ---------- Panel admin ---------- */
  window.adminAspirasi = () => judul('Kelola Aspirasi') + '<div id="asAdmin"><div class="empty">Memuat...</div></div>';
  async function isiAdmin() {
    const kotak = el('asAdmin');
    try {
      const [data, k] = await Promise.all([kol().get().then(urut), kontak().get()]);
      const wa = Object.fromEntries(k.docs.map(d => [d.id, d.data().wa]));
      kotak.innerHTML = data.map(a => `<div class="card"><h3>${esc(a.judul)}</h3><p style="white-space:pre-line">${esc(a.isi)}</p>
        <p style="font-size:11px">${esc(a.nama || 'Anonim')} · ${esc(wa[a.id] || 'tanpa nomor')} · ${tgl(a)}</p>
        <div class="field"><label>Status</label><select id="st-${a.id}">${Object.entries(STATUS).map(([v, l]) => `<option value="${v}"${v === a.status ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>Tanggapan (tampil ke publik)</label><textarea id="tg-${a.id}" rows="2">${esc(a.tanggapan || '')}</textarea></div>
        <button class="btn btn-primary btn-sm" onclick="simpanAspirasi('${a.id}')">Simpan</button> <button class="btn btn-danger btn-sm" onclick="hapusAspirasi('${a.id}')">Hapus</button></div>`).join('') || '<div class="empty">Belum ada aspirasi.</div>';
    } catch (e) { console.error(e); kotak.innerHTML = '<div class="empty">Gagal memuat. Pastikan aturan Firestore sudah diperbarui.</div>'; }
  }
  window.simpanAspirasi = async id => {
    try { await kol().doc(id).update({ status: el('st-' + id).value, tanggapan: el('tg-' + id).value.trim() }); toast('Tersimpan'); }
    catch (e) { console.error(e); toast('Gagal menyimpan'); }
  };
  window.hapusAspirasi = async id => {
    if (!confirm('Hapus aspirasi ini? Tindakan ini tidak bisa dibatalkan.')) return;
    try { await kol().doc(id).delete(); await kontak().doc(id).delete(); toast('Dihapus'); isiAdmin(); }
    catch (e) { console.error(e); toast('Gagal menghapus'); }
  };
  window.dataAspirasi = async () => {
    const k = await kontak().get(), wa = Object.fromEntries(k.docs.map(d => [d.id, d.data().wa]));
    return urut(await kol().get()).map(a => ({ ...a, wa: wa[a.id] || '' }));
  };

  /* ---------- Pencarian ---------- */
  let sumber = [];
  const polos = x => Object.entries(x).filter(([k]) => !['id', 'image', 'photos', 'url', 'waktu', 'status'].includes(k))
    .map(([, v]) => typeof v === 'string' ? v : '').join(' ').replace(/<[^>]*>|&nbsp;/g, ' ').toLowerCase();
  async function siapkanCari() {
    const buat = (jenis, daftar, aksi) => daftar.map(x => ({ jenis, nama: x.title || x.name || x.judul, teks: polos(x), aksi: aksi(x) }));
    const klik = fn => x => `<button class="btn btn-outline btn-sm" onclick="${fn}('${esc(x.id)}')">Buka</button>`;
    sumber = [
      ...buat('Berita', NEWS, klik('openNews')), ...buat('Kegiatan', ACT, klik('openActivity')), ...buat('Mitra', MITRA, klik('openMitra')),
      ...buat('Dokumen', window.daftarDokumen?.() || [], x => `<a class="btn btn-outline btn-sm" href="${esc(x.url)}" target="_blank" rel="noopener">Unduh</a>`)
    ];
    try { sumber.push(...buat('Aspirasi', await publik(), () => `<button class="btn btn-outline btn-sm" onclick="go('aspirasi')">Lihat</button>`)); } catch (e) { console.error(e); }
    if (el('cariKata')) cari();
  }
  window.cari = () => {
    const kata = el('cariKata').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hasil = kata.join('').length < 2 ? null : sumber.filter(s => kata.every(k => s.teks.includes(k)));
    el('cariHasil').innerHTML = !hasil ? '<div class="empty">Ketik minimal 2 huruf.</div>'
      : hasil.slice(0, 30).map(s => `<div class="card"><span class="badge">${s.jenis}</span><h3>${esc(s.nama)}</h3>${s.aksi}</div>`).join('') || '<div class="empty">Tidak ditemukan.</div>';
  };
  const halamanCari = () => judul('Pencarian') + '<div class="card"><input type="text" id="cariKata" placeholder="Cari berita, kegiatan, dokumen..." oninput="cari()" style="width:100%;padding:12px;font-size:16px"></div><div id="cariHasil"><div class="empty">Ketik minimal 2 huruf.</div></div>';

  /* ---------- Penyambung ---------- */
  const renderLama = render;
  window.render = (...a) => {
    renderLama(...a);
    const v = el('view');
    if (page === 'aspirasi') { v.innerHTML = halamanAspirasi(); isiDaftar(); }
    if (page === 'cari') { v.innerHTML = halamanCari(); siapkanCari(); el('cariKata').focus(); }
    if (page === 'beranda') v.insertAdjacentHTML('afterbegin', `<div style="display:flex;gap:8px;margin:12px 16px 0"><button class="btn btn-outline" style="flex:1" onclick="go('cari')">🔍 Cari</button><button class="btn btn-primary" style="flex:1" onclick="go('aspirasi')">💬 Aspirasi</button></div>`);
    document.querySelector('.ft-menu')?.insertAdjacentHTML('beforeend', `<button onclick="go('cari')">Cari</button><button onclick="go('aspirasi')">Aspirasi</button>`);
    if (['cari', 'aspirasi', 'unduhan'].includes(page)) v.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm" style="margin:12px 16px 0" onclick="kembali()">← Kembali</button>');
    if (el('asAdmin')) isiAdmin();
  };
  if (['#aspirasi', '#cari'].includes(location.hash)) page = location.hash.slice(1);

  /* ---------- Tombol Kembali: tiap pindah halaman dicatat di riwayat ---------- */
  const goLama = go;
  window.go = p => {
    if (history.state?.detail) { // tutup detail dulu, baru pindah
      addEventListener('popstate', () => setTimeout(() => window.go(p)), { once: true });
      return closeOverlay();
    }
    if (p !== page) history.pushState({ hal: p, n: (history.state?.n || 0) + 1 }, '', '/');
    goLama(p);
  };
  window.kembali = () => history.state?.n ? history.back() : window.go('beranda');
  addEventListener('popstate', e => {
    if (e.state?.detail || e.state?.lb) return;
    const tujuan = e.state?.hal || 'beranda';
    if (tujuan !== page) goLama(tujuan);
  });
  if (!history.state) history.replaceState({ hal: page, n: 0 }, '');
  /* ---------- Detail digulir seperti halaman biasa, agar bisa screenshot panjang ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
    html,body{height:auto;min-height:100%}
    html,body{scrollbar-width:auto}
    html::-webkit-scrollbar,body::-webkit-scrollbar{display:block;width:3px}
    html::-webkit-scrollbar-thumb{background:rgba(120,130,150,.5)}
    body.baca{height:auto;overflow:visible}
    body.baca .topbar,body.baca .view,body.baca .bottomnav,body.baca .ft{display:none}
    body.baca .phone .overlay.open{position:static;transform:none;transition:none;min-height:100vh}
    body.baca .overlay-body{flex:none;overflow:visible}
    body.baca .overlay-head{z-index:5}
    body.baca .phone{overflow-x:clip}
    @media (prefers-reduced-motion:no-preference){body.baca .phone .overlay.open{animation:meluncur .28s ease backwards}}
    @keyframes meluncur{from{transform:translateX(100%)}}
  </style>`);
  const lapisan = el('overlayDetail');
  let posisi = 0;
  history.scrollRestoration = 'manual';
  new MutationObserver(() => {
    const buka = lapisan.classList.contains('open');
    if (buka === document.body.classList.contains('baca')) return;
    if (buka) posisi = window.scrollY;
    document.body.classList.toggle('baca', buka);
    window.scrollTo({ top: buka ? 0 : posisi, behavior: 'instant' });
  }).observe(lapisan, { attributes: true, attributeFilter: ['class'] });

  if (!document.querySelector('#view .sk')) render();
})();
