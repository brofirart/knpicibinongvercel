// Animasi ringan: teks berjalan, muncul saat digulir, angka menghitung, efek tekan
(() => {
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.head.insertAdjacentHTML('beforeend', `<style>
    .jalan{display:flex;align-items:center;gap:10px;margin:10px 16px 0;padding:8px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--border);font-size:12px}
    .jalan>b{flex-shrink:0;color:var(--primary)}
    .jalan-kotak{overflow:hidden;flex:1;white-space:nowrap}
    .jalan-isi{display:inline-flex;animation:geser linear infinite}
    .jalan:hover .jalan-isi,.jalan:active .jalan-isi{animation-play-state:paused}
    .jalan button{background:none;border:0;color:inherit;font:inherit;padding:0 24px 0 0;cursor:pointer}
    @keyframes geser{to{transform:translateX(-50%)}}
    @media (prefers-reduced-motion:no-preference){
      .muncul{animation:naik .5s ease both}
      .hero{background-size:160% 160%;animation:kilau 9s ease-in-out infinite alternate}
      .btn{transition:transform .15s}.btn:active{transform:scale(.95)}
    }
    @media (prefers-reduced-motion:reduce){.jalan-isi{animation:none}.jalan-kotak{overflow-x:auto}}
    @keyframes naik{from{opacity:0;transform:translateY(16px)}}
    @keyframes kilau{to{background-position:100% 100%}}
  </style>`);

  function teksBerjalan(v) {
    const daftar = [...NEWS.slice(0, 3).map(n => ['openNews', n]), ...ACT.slice(0, 2).map(a => ['openActivity', a])];
    if (!daftar.length) return;
    const isi = daftar.map(([fn, x]) => `<button onclick="${fn}('${esc(x.id)}')">• ${esc(x.title)}</button>`).join('');
    v.insertAdjacentHTML('afterbegin', `<div class="jalan"><b>Info</b><div class="jalan-kotak"><div class="jalan-isi">${isi}${diam ? '' : isi}</div></div></div>`);
    const el = v.querySelector('.jalan-isi');
    el.style.animationDuration = Math.max(15, el.scrollWidth / 100) + 's';
  }

  function hitung(el) {
    const m = el.textContent.trim().match(/^(\d+)(\D*)$/);
    if (!m || /^(19|20)\d\d$/.test(m[0])) return; // tahun tidak dihitung
    const mulai = performance.now();
    const langkah = t => {
      const p = Math.max(0, Math.min((t - mulai) / 900, 1));
      el.textContent = Math.round(m[1] * p) + m[2];
      if (p < 1) requestAnimationFrame(langkah);
    };
    requestAnimationFrame(langkah);
  }

  const pengamat = 'IntersectionObserver' in window && new IntersectionObserver(daftar => daftar.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.style.opacity = '';
    e.target.classList.add('muncul');
    pengamat.unobserve(e.target);
  }));

  let terakhir = '';
  const renderLama = render;
  window.render = (...a) => {
    renderLama(...a);
    const v = document.getElementById('view');
    if (page === 'beranda') teksBerjalan(v);
    if (page === terakhir) return; // animasi hanya saat pindah halaman
    terakhir = page;
    if (diam || page === 'admin') return;
    v.querySelectorAll('.stat b').forEach(hitung);
    if (pengamat) v.querySelectorAll(':scope > *:not(.jalan)').forEach(el => { el.style.opacity = '0'; pengamat.observe(el); });
  };
  // bila halaman sudah tampil sebelum file ini termuat, gambar ulang
  if (document.getElementById('view').children.length) render();
})();
