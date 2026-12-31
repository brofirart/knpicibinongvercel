// Foto tetap diperkecil di browser, lalu diunggah ke Cloudinary. Yang disimpan hanya URL-nya.
(() => {
  const kecilkan = resizeImage, persegi = resizeImageSquare;

  async function unggah(dataUrl) {
    try {
      toast('Mengunggah foto...');
      const token = await firebase.auth().currentUser.getIdToken();
      const s = await fetch('/api/sign-upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
      if (!s.ok) throw new Error('Tanda tangan ditolak: ' + s.status);
      const { cloud, apiKey, timestamp, folder, signature } = await s.json();

      const form = new FormData();
      Object.entries({ file: dataUrl, api_key: apiKey, timestamp, folder, signature })
        .forEach(([k, v]) => form.append(k, v));
      const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
      if (!r.ok) throw new Error('Unggah gagal: ' + r.status);
      const url = (await r.json()).secure_url;
      toast('Foto terunggah');
      return url;
    } catch (e) {
      console.error(e);
      toast('Foto gagal diunggah, coba lagi');
      throw e;
    }
  }

  window.resizeImage = async (...a) => unggah(await kecilkan(...a));
  window.resizeImageSquare = async (...a) => unggah(await persegi(...a));
})();
