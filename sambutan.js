// Mempercantik bagian Sambutan Ketua: foto lebih besar, nama ketua, dan "Baca selengkapnya".
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .view .sambutan-wrap{flex-direction:column;align-items:stretch;gap:18px;padding:22px 18px;border-top:4px solid var(--accent)}
    .view .sambutan-wrap .sambutan-photo{order:-1;width:180px;margin:0 auto;text-align:center}
    .sambutan-nama{margin-top:10px;line-height:1.4}
    .sambutan-nama b{display:block;font-size:14px;color:var(--text)}
    .sambutan-nama span{font-size:11.5px;color:var(--muted)}
    .sambutan-isi{flex:1;min-width:0}
    .sambutan-isi::before{content:'“';display:block;height:30px;font:800 56px/1 Georgia,serif;color:var(--accent)}
    .view .sambutan-wrap .sambutan-text{font-size:13.5px;line-height:1.8}
    .sambutan-text.ringkas{max-height:9em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}
    .sambutan-lagi{margin-top:8px;padding:0;border:0;background:none;color:var(--primary);font:700 12.5px inherit;font-family:inherit;cursor:pointer}
    :root[data-mode="dark"] .sambutan-lagi{color:var(--accent)}
    @media (min-width:768px){
      .view .sambutan-wrap{flex-direction:row;gap:32px;padding:28px}
      .view .sambutan-wrap .sambutan-photo{width:240px;margin:0}
    }
  `;
  document.head.appendChild(css);

  function rapikan() {
    const wrap = document.querySelector('#view .sambutan-wrap');
    if (!wrap || wrap.querySelector('.sambutan-isi')) return;
    const teks = wrap.querySelector('.sambutan-text');
    const foto = wrap.querySelector('.sambutan-photo');

    // Nama diambil dari struktur organisasi: jabatan yang diawali "Ketua", bukan ketua bidang.
    const ketua = (CFG.struktur || []).find(p => /^ketua(?!\s*(bidang|bid\b|komisi|harian))/i.test((p.jabatan || '').trim()));
    if (ketua && ketua.name && !ketua.name.startsWith('(')) {
      foto.insertAdjacentHTML('beforeend', `<div class="sambutan-nama"><b>${esc(ketua.name)}</b><span>${esc(ketua.jabatan)}</span></div>`);
    }

    const isi = document.createElement('div');
    isi.className = 'sambutan-isi';
    teks.before(isi);
    isi.append(teks);

    teks.classList.add('ringkas');
    if (teks.scrollHeight <= teks.clientHeight + 4) { teks.classList.remove('ringkas'); return; }
    const tombol = document.createElement('button');
    tombol.className = 'sambutan-lagi';
    tombol.textContent = 'Baca selengkapnya';
    tombol.onclick = () => {
      tombol.textContent = teks.classList.toggle('ringkas') ? 'Baca selengkapnya' : 'Tutup';
    };
    isi.append(tombol);
  }

  const renderSebelumnya = render;
  window.render = (...a) => { renderSebelumnya(...a); rapikan(); };
})();
