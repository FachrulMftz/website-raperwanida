/**
 * KONFIGURASI UTAMA WEBSITE
 * Semua pengaturan yang mungkin berubah ada di file ini.
 * Nilai di sini hanya cadangan; data diubah lewat admin/dashboard.html.
 */
window.SITE_CONFIG = {
  // Identitas sekolah (diambil dari panel admin lama)
  sekolah: {
    yayasan: "Yayasan Pendidikan Islam Al-Qayyuum",
    nama: "RA Perwanida 01",
    npsn: "69743337",
    jenjang: "RA",
    akreditasi: "A",
    alamat: "Jl. Srikandi No.12 Grogol, Kel. Dukuh, Kec. Sidomukti, Kota Salatiga, Jawa Tengah 50722",
    email: "raperonegrogol@gmail.com",
    telepon: "0265656565",
    whatsapp: "62265656565"
  },

  runningText:
    "Selamat Datang di Website Yayasan Pendidikan Islam Al-Qayyuum RA Perwanida 01 Salatiga",

  sosmed: {
    facebook: "https://www.facebook.com/luluk.s.r.5",
    youtube: "http://www.youtube.com/@RAPerwanida01",
    instagram: "https://www.instagram.com/ra_perwanida01",
    twitter: ""
  },

  // Titik peta (ubah bila perlu)
  peta: {
    lat: -7.3355,
    lng: 110.4776,
    embedUrl: "" // isi dengan URL "Embed a map" dari Google Maps jika ingin peta persis
  },

  // Jumlah item
  perHalaman: 6,
  beranda: { berita: 3, prestasi: 3, galeri: 12 }
};

/* === Database Supabase. Ganti HANYA nilai key di bawah ini === */
window.DB = {
  url: "https://ogjroyhyqgxxgykewkeh.supabase.co",
  key: "sb_publishable_yLn5YFTVmMCMS1XygXgFug_dElKpqxb"
};
