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

  // PNG berukuran kecil (logo) tetap PNG agar latar transparannya tidak menjadi hitam.
  async function kecilkanPng(file, maxDim) {
    const img = await createImageBitmap(file);
    const skala = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * skala);
    canvas.height = Math.round(img.height * skala);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }

  window.resizeImage = async (file, maxDim = 900, quality) => unggah(
    file.type === 'image/png' && maxDim <= 300 ? await kecilkanPng(file, maxDim) : await kecilkan(file, maxDim, quality));
  window.resizeImageSquare = async (...a) => unggah(await persegi(...a));
})();
