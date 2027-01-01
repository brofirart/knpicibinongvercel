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
      .muncul{animation:naik .5s ease backwards}
      .hero{background-size:160% 160%;animation:kilau 9s ease-in-out infinite alternate}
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

  // Kerangka foto, zoom foto, dan logo mitra bergeser otomatis
  const F = ':is(.card-news,.list-card,.card-mitra,.gitem)';
  document.head.insertAdjacentHTML('beforeend', `<style>
    ${F}{overflow:hidden}
    ${F} img{background:linear-gradient(90deg,var(--surface-2) 25%,var(--surface) 50%,var(--surface-2) 75%);background-size:200% 100%;transition:scale .4s}
    ${F} img.memuat{animation:sk 1.3s linear infinite}
    @media (hover:hover){${F}:hover img{scale:1.09}}
    ${F}:active img{scale:1.09}
    .hscroll.geser-mitra{display:flex;overflow-x:auto;scroll-behavior:smooth}
    .geser-mitra .card-mitra.hs{min-width:max(132px,22%);max-width:max(132px,22%)}
    @media (prefers-reduced-motion:reduce){${F} img{transition:none;scale:none!important;animation:none!important}}
  </style>`);
  let sentuh = 0;
  ['pointerdown', 'wheel', 'touchmove'].forEach(n => document.addEventListener(n, e => {
    if (e.target.closest?.('.geser-mitra')) sentuh = Date.now();
  }, { passive: true }));
  setInterval(() => {
    const el = document.querySelector('.geser-mitra');
    if (!el || diam || document.hidden || el.matches(':hover') || Date.now() - sentuh < 6000 || document.querySelector('.overlay.open')) return;
    if (el.scrollWidth - el.clientWidth < 10) return;
    const langkah = el.firstElementChild.offsetWidth + 11;
    el.scrollLeft = el.scrollLeft >= el.scrollWidth - el.clientWidth - 5 ? 0 : el.scrollLeft + langkah;
  }, 2500);
  function siapkanFoto() {
    document.querySelector('#view .card-mitra.hs')?.parentElement.classList.add('geser-mitra');
    document.querySelectorAll('#view img, #overlayDetail img').forEach(img => {
      if (img.complete) return;
      img.classList.add('memuat');
      img.onload = img.onerror = () => img.classList.remove('memuat');
    });
  }

  let terakhir = '';
  const renderLama = render;
  window.render = (...a) => {
    renderLama(...a);
    const v = document.getElementById('view');
    if (page === 'beranda') teksBerjalan(v);
    siapkanFoto();
    if (page === terakhir) return; // animasi hanya saat pindah halaman
    terakhir = page;
    if (diam || page === 'admin') return;
    v.querySelectorAll('.stat b').forEach(hitung);
    if (pengamat) v.querySelectorAll(':scope > *:not(.jalan)').forEach(el => { el.style.opacity = '0'; pengamat.observe(el); });
  };
  // Efek timbul, menu aktif, riak sentuhan, garis gulir, dan tombol ke atas
  const T = ':is(.card,.list-card,.card-news,.card-mitra,.stat,.dash-stat,.gitem,.chip,.btn,.navbtn,.admin-item,.share-item)';
  document.head.insertAdjacentHTML('beforeend', `<style>
    ${T}{transition:translate .2s,scale .15s,box-shadow .2s;-webkit-tap-highlight-color:transparent}
    @media (hover:hover){${T}:hover{translate:0 -4px;box-shadow:0 10px 24px rgba(8,40,100,.22)}}
    ${T}:active{translate:0 -4px;scale:.97;box-shadow:0 10px 24px rgba(8,40,100,.28)}
    .navbtn.active,.chip.active,.admin-item.active{translate:0 -3px;box-shadow:0 6px 16px rgba(0,0,0,.22)}
    .navbtn.active svg{animation:lompat .45s ease}
    @keyframes lompat{40%{translate:0 -5px;scale:1.2}}
    .riak{position:fixed;width:16px;height:16px;margin:-8px;border-radius:50%;background:rgba(255,196,37,.55);pointer-events:none;z-index:9999;animation:riak .5s ease-out forwards}
    @keyframes riak{to{scale:6;opacity:0}}
    #garis{position:fixed;top:0;left:0;height:3px;width:100%;background:#ffc425;transform-origin:0 50%;scale:0 1;z-index:9999;pointer-events:none}
    #keatas{position:fixed;right:16px;bottom:calc(88px + env(safe-area-inset-bottom,0px));width:42px;height:42px;border:0;border-radius:50%;background:var(--primary);color:#fff;font-size:20px;box-shadow:0 6px 16px rgba(0,0,0,.3);opacity:0;visibility:hidden;translate:0 12px;transition:.25s;z-index:40;cursor:pointer}
    #keatas.tampil{opacity:1;visibility:visible;translate:0 0}
    @media (prefers-reduced-motion:reduce){${T},#keatas{transition:none}.navbtn.active svg,.riak{animation:none;display:revert}.riak{display:none}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="garis"></div><button id="keatas" aria-label="Kembali ke atas">↑</button>');
  const garis = document.getElementById('garis'), keatas = document.getElementById('keatas');
  let penggulung = document.scrollingElement;
  document.addEventListener('scroll', e => {
    const el = e.target === document ? document.scrollingElement : e.target;
    if (el.scrollHeight - el.clientHeight < 100 || el.closest?.('.overlay')) return;
    penggulung = el;
    garis.style.scale = `${el.scrollTop / (el.scrollHeight - el.clientHeight)} 1`;
    keatas.classList.toggle('tampil', el.scrollTop > 400);
  }, { capture: true, passive: true });
  keatas.onclick = () => penggulung.scrollTo({ top: 0, behavior: diam ? 'auto' : 'smooth' });
  document.addEventListener('pointerdown', e => {
    if (diam || !e.target.closest(T)) return;
    const r = document.createElement('span');
    r.className = 'riak'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.append(r); setTimeout(() => r.remove(), 550);
  });
  document.addEventListener('touchstart', () => {}, { passive: true }); // agar efek :active jalan di iPhone

  // bila halaman sudah tampil sebelum file ini termuat, gambar ulang
  if (!document.querySelector('#view .sk')) render(); // .sk = data masih dimuat
})();
