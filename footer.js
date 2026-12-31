// Footer otomatis: datanya diambil dari pengaturan di panel admin.
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .ft{background:var(--primary-dark);color:rgba(255,255,255,.78);border-top:3px solid var(--accent);padding:28px 16px 18px;font-size:12.5px;line-height:1.6}
    .ft-in{max-width:1100px;margin:0 auto;display:grid;gap:22px}
    .ft h3{color:#fff;font-size:16px;margin:0 0 6px}
    .ft h4{color:var(--accent);font-size:12.5px;margin:0 0 6px}
    .ft p{margin:0}
    #logoBadge:has(img),.side-brand .logo-badge:has(img){background:none;border-radius:0}
    #logoBadge img,.side-brand .logo-badge img{object-fit:contain}
    .ft-logo{margin-bottom:10px;color:#fff;font-weight:800;font-size:22px}
    .ft-logo img{display:block;width:auto;height:auto;max-width:140px;max-height:80px}
    .ft a,.ft button{display:block;color:inherit;background:none;border:0;padding:3px 0;font:inherit;text-decoration:none;cursor:pointer;text-align:left;overflow-wrap:anywhere}
    .ft a:hover,.ft button:hover{color:#fff;text-decoration:underline}
    .ft-menu{display:grid;grid-template-columns:1fr 1fr;column-gap:12px}
    .ft-copy{max-width:1100px;margin:20px auto 0;padding-top:12px;border-top:1px solid rgba(255,255,255,.15);font-size:11.5px;text-align:center}
    body.has-footer .view{padding-bottom:24px}
    @media (min-width:768px){.ft-in{grid-template-columns:2fr 1fr 1.3fr}}
  `;
  document.head.appendChild(css);

  const ft = document.createElement('footer');
  ft.className = 'ft';
  document.getElementById('view').after(ft);

  const menu = [['tentang', 'Tentang'], ['berita', 'Berita'], ['kegiatan', 'Kegiatan'], ['mitra', 'Mitra'], ['kontak', 'Kontak']];

  function isi() {
    ft.hidden = page === 'admin';
    document.body.classList.toggle('has-footer', !ft.hidden);
    if (ft.hidden) return;
    const wa = (CFG.wa || '').replace(/\D/g, '');
    const ig = (CFG.ig || '').replace(/^@/, '');
    const luar = 'target="_blank" rel="noopener"';
    ft.innerHTML = `
      <div class="ft-in">
        <div><div class="ft-logo">${CFG.logo ? `<img src="${esc(CFG.logo)}" alt="Logo ${esc(CFG.orgName)}">` : esc(CFG.orgShort || 'KC')}</div><h3>${esc(CFG.orgName)}</h3><p>${esc(CFG.tagline)}</p><p>${esc(CFG.alamat)}</p></div>
        <div><h4>Menu</h4><div class="ft-menu">${menu.map(([id, label]) => `<button onclick="go('${id}')">${label}</button>`).join('')}</div></div>
        <div><h4>Hubungi Kami</h4>
          ${wa ? `<a href="https://wa.me/${wa}" ${luar}>WhatsApp: ${esc(CFG.telp || wa)}</a>` : ''}
          ${CFG.email ? `<a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>` : ''}
          ${ig ? `<a href="https://instagram.com/${encodeURIComponent(ig)}" ${luar}>Instagram: @${esc(ig)}</a>` : ''}
          ${CFG.fb ? `<a href="https://www.facebook.com/search/top?q=${encodeURIComponent(CFG.fb)}" ${luar}>Facebook: ${esc(CFG.fb)}</a>` : ''}
        </div>
      </div>
      <div class="ft-copy">© ${new Date().getFullYear()} ${esc(CFG.orgName)}. Hak cipta dilindungi.</div>`;
  }

  const renderLama = render;
  window.render = (...a) => { renderLama(...a); isi(); };
})();
