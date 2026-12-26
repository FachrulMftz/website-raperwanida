/**
 * Aplikasi utama – JavaScript murni, tanpa library & tanpa build.
 * Semua path relatif, sehingga berjalan di hosting/subfolder mana pun.
 * Halaman dikenali lewat <body data-page="...">.
 */
(function () {
  "use strict";
  var C = window.SITE_CONFIG;
  var S = C.sekolah;

  function ik(p) { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var IK_MAIL = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>';
  var IK_TEL = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>';
  var IK_PIN = '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>';
  /* ---------- Util ---------- */
  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function tanggal(iso) {
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }
  function db(path, opsi) {
    opsi = opsi || {};
    opsi.headers = Object.assign({ apikey: window.DB.key }, opsi.headers);
    opsi.cache = "no-store";
    return fetch(window.DB.url + "/rest/v1/" + path, opsi).then(function (r) {
      if (!r.ok) throw new Error("Database: " + r.status);
      return r;
    });
  }
  function getObj(n) {
    return db("konten?select=isi&nama=eq." + n).then(function (r) { return r.json(); })
      .then(function (d) { return d[0] ? d[0].isi : {}; });
  }
  function getJSON(n) { return getObj(n).then(function (d) { return d.items || []; }); }
  function aman(url) {
    // hanya izinkan http(s) dan path relatif
    return /^(https?:\/\/|assets\/|\.\/|\/)/i.test(url) ? url : "";
  }
  // Markdown ringan dari panel admin; semua teks di-escape dahulu
  function md(src) {
    function ln(t) {
      return esc(t)
        .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, a, u) { return aman(u) ? '<img loading="lazy" decoding="async" src="' + aman(u) + '" alt="' + a + '">' : ""; })
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, a, u) { return aman(u) ? '<a href="' + aman(u) + '">' + a + "</a>" : a; })
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
    }
    return String(src || "").replace(/\r/g, "").split(/\n{2,}/).map(function (b) {
      b = b.trim(); if (!b) return "";
      var m = b.match(/^(#{1,3})\s+(.*)$/);
      if (m) { var n = m[1].length + 1; return "<h" + n + ">" + ln(m[2]) + "</h" + n + ">"; }
      var L = b.split("\n");
      if (L.every(function (x) { return /^\s*[-*]\s+/.test(x); })) return "<ul>" + L.map(function (x) { return "<li>" + ln(x.replace(/^\s*[-*]\s+/, "")) + "</li>"; }).join("") + "</ul>";
      if (L.every(function (x) { return /^\s*\d+\.\s+/.test(x); })) return "<ol>" + L.map(function (x) { return "<li>" + ln(x.replace(/^\s*\d+\.\s+/, "")) + "</li>"; }).join("") + "</ol>";
      return "<p>" + L.map(ln).join("<br>") + "</p>";
    }).join("");
  }
  function urutTerbaru(arr) {
    return arr.slice().sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
  }

  /* ---------- Header & footer ---------- */
  var MENU = [
    ["index.html", "Beranda", "beranda"],
    ["profil.html", "Profil", "profil"],
    ["guru.html", "Guru", "guru"],
    ["berita.html", "Berita", "berita"],
    ["galeri.html", "Galeri", "galeri"],
    ["prestasi.html", "Prestasi", "prestasi"],
    ["kontak.html", "Kontak", "kontak"]
  ];

  function menuAktif() {
    var sb = C.sembunyi || [];
    var tetap = MENU.filter(function (m) { return sb.indexOf(m[2]) < 0; });
    var tambah = (C.halaman || []).filter(function (h) { return h.menu !== false && h.slug; })
      .sort(function (a, b) { return (a.urutan == null ? 999 : a.urutan) - (b.urutan == null ? 999 : b.urutan); }).map(function (h) {
      return ["halaman.html?h=" + encodeURIComponent(h.slug), h.judul, "halaman:" + h.slug];
    });
    return tetap.filter(function (m) { return m[2] !== "kontak"; }).concat(tambah, tetap.filter(function (m) { return m[2] === "kontak"; }));
  }

  function renderLayout() {
    var page = document.body.getAttribute("data-page");
    var kunci = page === "halaman" ? "halaman:" + (new URLSearchParams(location.search).get("h") || "") : page;
    var menu = menuAktif().map(function (m) {
      return '<li><a href="' + m[0] + '"' + (m[2] === kunci ? ' class="aktif" aria-current="page"' : "") + ">" + esc(m[1]) + "</a></li>";
    }).join("");

    var header = document.getElementById("site-header");
    if (header) {
      header.outerHTML =
        '<div class="info-bar"><div class="container">' + esc(C.runningText) + "</div></div>" +
        '<header class="site-header"><div class="container nav-wrap">' +
        '<a class="brand" href="index.html"><img src="assets/img/logo.png" alt="Logo ' + esc(S.nama) + '">' +
        "<div><small>" + esc(S.yayasan) + "</small><strong>" + esc(S.nama) + "</strong></div></a>" +
        '<button class="burger" aria-label="Buka menu" aria-expanded="false" id="burger"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>' +
        '<nav aria-label="Menu utama"><ul class="menu" id="menu">' + menu + "</ul></nav>" +
        "</div></header>";
    }

    var footer = document.getElementById("site-footer");
    if (footer) {
      var sos = [];
      if (C.sosmed.facebook) sos.push('<li><a href="' + esc(C.sosmed.facebook) + '" target="_blank" rel="noopener">Facebook</a></li>');
      if (C.sosmed.instagram) sos.push('<li><a href="' + esc(C.sosmed.instagram) + '" target="_blank" rel="noopener">Instagram</a></li>');
      if (C.sosmed.youtube) sos.push('<li><a href="' + esc(C.sosmed.youtube) + '" target="_blank" rel="noopener">YouTube</a></li>');
      if (C.sosmed.twitter) sos.push('<li><a href="' + esc(C.sosmed.twitter) + '" target="_blank" rel="noopener">Twitter / X</a></li>');

      footer.outerHTML =
        '<footer class="site-footer"><div class="container"><div class="foot-grid">' +
        "<div><h3>" + esc(S.nama) + "</h3><p>" + esc(S.yayasan) + "<br>NPSN: " + esc(S.npsn) + ", Akreditasi " + esc(S.akreditasi) + "</p>" +
        "<p>" + ik(IK_PIN) + esc(S.alamat) + "</p></div>" +
        "<div><h3>Menu</h3><ul>" + MENU.map(function (m) { return '<li><a href="' + m[0] + '">' + m[1] + "</a></li>"; }).join("") + "</ul></div>" +
        "<div><h3>Hubungi Kami</h3><ul>" +
        '<li>' + ik(IK_MAIL) + '<a href="mailto:' + esc(S.email) + '">' + esc(S.email) + "</a></li>" +
        '<li>' + ik(IK_TEL) + '<a href="tel:' + esc(S.telepon) + '">' + esc(S.telepon) + "</a></li>" +
        sos.join("") + "</ul></div></div>" +
        '<div class="copy">© ' + new Date().getFullYear() + " " + esc(S.yayasan) + " – " + esc(S.nama) + "</div></div></footer>" +
        '<a class="wa-float" target="_blank" rel="noopener" href="https://wa.me/' + esc(S.whatsapp) + '" aria-label="Chat WhatsApp"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>WhatsApp</a>';
    }

    var burger = $("#burger"), mn = $("#menu");
    if (burger && mn) {
      burger.addEventListener("click", function () {
        var open = mn.classList.toggle("buka");
        burger.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    document.querySelectorAll("[data-sekolah]").forEach(function (el) {
      var k = el.getAttribute("data-sekolah");
      if (S[k] != null) el.textContent = S[k];
    });
  }

  /* ---------- Kartu ---------- */
  function kartuBerita(b) {
    return '<article class="kartu"><img loading="lazy" src="' + esc(aman(b.gambar)) + '" alt="">' +
      '<div class="kartu-isi"><div class="meta"><span class="tag">' + esc(b.kategori) + "</span>" + tanggal(b.tanggal) + "</div>" +
      "<h3>" + esc(b.judul) + "</h3><p>" + esc(b.ringkasan) + "</p>" +
      '<a class="more" href="berita.html?slug=' + encodeURIComponent(b.slug) + '">Baca selengkapnya</a></div></article>';
  }
  function kartuGuru(g) {
    return '<article class="kartu guru-kartu"><img loading="lazy" src="' + esc(aman(g.foto)) + '" alt="Foto ' + esc(g.nama) + '">' +
      "<h3>" + esc(g.nama) + "</h3><p>" + esc(g.jabatan) + "</p></article>";
  }
  function itemGaleri(g) {
    return '<button class="galeri-item" data-src="' + esc(aman(g.gambar)) + '" data-cap="' + esc(g.judul) + '">' +
      '<img loading="lazy" src="' + esc(aman(g.gambar)) + '" alt="' + esc(g.judul) + '"><span>' + esc(g.judul) + "</span></button>";
  }
  function barisPrestasi(p) {
    return '<div class="baris"><div class="tgl"><b>' + esc(p.tahun) + "</b>" + esc(p.tingkat) + "</div>" +
      "<div><h3>" + esc(p.judul) + "</h3><p>" + esc(p.keterangan) + "</p>" +
      (aman(p.gambar) ? '<img loading="lazy" decoding="async" src="' + esc(aman(p.gambar)) + '" alt="' + esc(p.judul) + '" style="display:block;width:100%;max-width:360px;height:auto;border-radius:8px;margin-top:8px">' : "") +
      "</div></div>";
  }
  function barisAgenda(a) {
    var d = new Date(a.tanggal + "T00:00:00");
    var bln = isNaN(d) ? "" : d.toLocaleDateString("id-ID", { month: "short" });
    var hari = isNaN(d) ? "" : d.getDate();
    return '<div class="baris"><div class="tgl"><b>' + hari + "</b>" + bln + "</div>" +
      "<div><h3>" + esc(a.judul) + "</h3><p>" + esc(a.keterangan) + "</p></div></div>";
  }
  function tombol(teks, url) {
    var link = String(url || "").trim();
    if (/^[\w-]+\.html/.test(link)) link = "./" + link;
    return teks && aman(link) ? '<p><a class="btn btn-hijau" href="' + esc(aman(link)) + '">' + esc(teks) + "</a></p>" : "";
  }
  function kartuMenu(x) {
    return '<article class="kartu">' + (x.gambar ? '<img loading="lazy" src="' + esc(aman(x.gambar)) + '" alt="">' : "") +
      '<div class="kartu-isi"><div class="meta">' + (x.kategori ? '<span class="tag">' + esc(x.kategori) + "</span>" : "") + (x.tanggal ? tanggal(x.tanggal) : "") + "</div>" +
      "<h3>" + esc(x.judul) + "</h3>" + (x.deskripsi ? "<p>" + esc(x.deskripsi) + "</p>" : "") +
      (x.isi ? '<details class="isi-md"><summary>Baca selengkapnya</summary>' + md(x.isi) + "</details>" : "") +
      (x.foto || []).map(function (u) { return itemGaleri({ gambar: u, judul: x.judul }); }).join("") +
      tombol(x.tombol_teks, x.tombol_link) + "</div></article>";
  }
  function isi(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }
  function galat(id) { isi(id, '<p class="kosong">Data belum bisa dimuat. Muat ulang halaman, atau buka lewat server (bukan file://).</p>'); }

  /* ---------- Lightbox ---------- */
  function pasangLightbox() {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.innerHTML = '<button aria-label="Tutup"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><img loading="lazy" decoding="async" alt="">';
    document.body.appendChild(box);
    var img = box.querySelector("img");
    document.addEventListener("click", function (e) {
      var t = e.target.closest(".galeri-item");
      if (t) { img.src = t.getAttribute("data-src"); img.alt = t.getAttribute("data-cap"); box.classList.add("buka"); return; }
      if (e.target === box || e.target.tagName === "BUTTON" && box.contains(e.target)) box.classList.remove("buka");
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") box.classList.remove("buka"); });
  }

  /* ---------- Halaman ---------- */
  var HALAMAN = {
    beranda: function () {
      getJSON("berita").then(function (d) {
        isi("berita-terbaru", urutTerbaru(d).slice(0, C.beranda.berita).map(kartuBerita).join(""));
      }).catch(function () { galat("berita-terbaru"); });
      getJSON("prestasi").then(function (d) {
        isi("prestasi-list", d.slice(0, C.beranda.prestasi).map(barisPrestasi).join(""));
      }).catch(function () { galat("prestasi-list"); });
      getJSON("agenda").then(function (d) {
        isi("agenda-list", urutTerbaru(d).reverse().map(barisAgenda).join("") || '<p class="kosong">Belum ada agenda.</p>');
      }).catch(function () { galat("agenda-list"); });
      getJSON("galeri").then(function (d) {
        isi("galeri-list", d.slice(0, C.beranda.galeri).map(itemGaleri).join(""));
      }).catch(function () { galat("galeri-list"); });
      getJSON("guru").then(function (d) {
        var el = document.getElementById("stat-guru"); if (el) el.textContent = d.length;
      }).catch(function () {});
    },

    guru: function () {
      getJSON("guru").then(function (d) { isi("guru-list", d.map(kartuGuru).join("")); })
        .catch(function () { galat("guru-list"); });
    },

    galeri: function () {
      getJSON("galeri").then(function (d) { isi("galeri-list", d.map(itemGaleri).join("")); })
        .catch(function () { galat("galeri-list"); });
    },

    prestasi: function () {
      getJSON("prestasi").then(function (d) { isi("prestasi-list", d.map(barisPrestasi).join("")); })
        .catch(function () { galat("prestasi-list"); });
    },

    berita: function () {
      var slug = new URLSearchParams(location.search).get("slug");
      getJSON("berita").then(function (data) {
        data = urutTerbaru(data);
        if (slug) return detail(data, slug);
        daftar(data);
      }).catch(function () { galat("berita-list"); });

      function detail(data, s) {
        var b = data.filter(function (x) { return x.slug === s; })[0];
        $("#mode-daftar").hidden = true;
        var area = $("#mode-detail"); area.hidden = false;
        if (!b) { area.innerHTML = '<p class="kosong">Berita tidak ditemukan. <a href="berita.html">Kembali ke daftar</a></p>'; return; }
        document.title = b.judul + " – " + S.nama;
        area.innerHTML = '<article class="artikel isi-md"><p><a href="berita.html">Kembali ke semua berita</a></p>' +
          '<img class="foto-utama" loading="lazy" decoding="async" src="' + esc(aman(b.gambar)) + '" alt="">' +
          '<div class="meta"><span class="tag">' + esc(b.kategori) + "</span>" + tanggal(b.tanggal) + "</div>" +
          "<h1>" + esc(b.judul) + "</h1>" + md(Array.isArray(b.isi) ? b.isi.join("\n\n") : b.isi) + "</article>";
      }

      function daftar(data) {
        var hal = 1, kata = "", per = C.perHalaman;
        var cari = $("#cari-berita");
        function gambar() {
          var f = data.filter(function (b) {
            return (b.judul + " " + b.ringkasan + " " + b.kategori).toLowerCase().indexOf(kata) > -1;
          });
          var total = Math.max(1, Math.ceil(f.length / per));
          if (hal > total) hal = total;
          isi("berita-list", f.slice((hal - 1) * per, hal * per).map(kartuBerita).join("") ||
            '<p class="kosong">Tidak ada berita yang cocok.</p>');
          var tombol = "";
          for (var i = 1; i <= total && total > 1; i++) {
            tombol += '<button data-h="' + i + '"' + (i === hal ? ' class="aktif"' : "") + ">" + i + "</button>";
          }
          isi("paging", tombol);
        }
        cari.addEventListener("input", function () { kata = cari.value.toLowerCase().trim(); hal = 1; gambar(); });
        $("#paging").addEventListener("click", function (e) {
          var h = e.target.getAttribute("data-h");
          if (h) { hal = +h; gambar(); window.scrollTo({ top: 0, behavior: "smooth" }); }
        });
        gambar();
      }
    },

    profil: function () {
      getObj("profil").then(function (p) {
        var misi = (p.misi || []).map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("");
        isi("profil-isi", "<h2>Tentang Kami</h2>" + md(p.tentang) + (p.visi ? "<h3>Visi</h3><p>" + esc(p.visi) + "</p>" : "") + (misi ? "<h3>Misi</h3><ul>" + misi + "</ul>" : ""));
      }).catch(function () { galat("profil-isi"); });
    },
    halaman: function () {
      var s = new URLSearchParams(location.search).get("h");
      getJSON("halaman").then(function (d) {
        var h = d.filter(function (x) { return x.slug === s; })[0];
        if (!h) { isi("halaman-isi", '<p class="kosong">Halaman tidak ditemukan.</p>'); return; }
        document.title = h.judul + " – " + S.nama;
        $("#halaman-judul").textContent = h.judul;
        $("#halaman-deskripsi").textContent = h.deskripsi || "";
        var html = h.gambar ? '<img class="foto-utama" src="' + esc(aman(h.gambar)) + '" alt="">' : "";
        html += md(h.isi);
        if (h.foto && h.foto.length) html += '<div class="grid grid-3">' + h.foto.map(function (u) { return itemGaleri({ gambar: u, judul: h.judul }); }).join("") + "</div>";
        html += tombol(h.tombol_teks, h.tombol_link);
        isi("halaman-isi", html);
        if (h.kolom && h.kolom.length) {
          var wadah = $("#halaman-isi");
          wadah.classList.remove("artikel");
          getJSON("menu_" + (h.id || h.slug)).then(function (items) {
            wadah.insertAdjacentHTML("beforeend", items.length ? '<div class="grid grid-3">' + items.map(kartuMenu).join("") + "</div>" : '<p class="kosong">Belum ada data.</p>');
          }).catch(function () { wadah.insertAdjacentHTML("beforeend", '<p class="kosong">Data belum bisa dimuat.</p>'); });
        }
      }).catch(function () { galat("halaman-isi"); });
    },
    kontak: function () {
      var peta = $("#peta");
      if (peta) {
        var src = C.peta.embedUrl ||
          "https://www.openstreetmap.org/export/embed.html?bbox=" +
          [C.peta.lng - 0.01, C.peta.lat - 0.007, C.peta.lng + 0.01, C.peta.lat + 0.007].join("%2C") +
          "&layer=mapnik&marker=" + C.peta.lat + "%2C" + C.peta.lng;
        peta.src = src;
      }
      var form = $("#form-kontak"), status = $("#status-form");
      if (!form) return;
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var data = {};
        new FormData(form).forEach(function (v, k) { data[k] = v; });
        if (data.website) return; // honeypot anti-spam
        kirim(data).then(function (msg) {
          status.className = "pesan-status ok"; status.textContent = msg; form.reset();
        }).catch(function () {
          status.className = "pesan-status gagal";
          status.textContent = "Pesan belum terkirim. Silakan hubungi lewat WhatsApp atau email.";
        });
      });
    }
  };

  /* ---------- Buku tamu: disimpan ke database, dibaca di admin ---------- */
  function kirim(d) {
    return db("pesan", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama: d.nama, email: d.email, pesan: d.pesan }) })
      .then(function () { return "Terima kasih, pesan Anda sudah terkirim."; });
  }

  /* ---------- Mulai ---------- */
  /* ---------- Pengaturan dari panel admin (data/pengaturan.json) ---------- */
  function muatPengaturan() {
    return getObj("pengaturan")
      .catch(function () { return {}; })
      .then(function (p) {
        if (p.runningText) C.runningText = p.runningText;
        ["sekolah", "sosmed", "peta"].forEach(function (k) {
          if (p[k]) Object.keys(p[k]).forEach(function (x) { var v = p[k][x]; if (v != null && (k === "sosmed" || v !== "")) C[k][x] = v; });
        });
        C.sembunyi = p.sembunyi || [];
        C.sembunyi.forEach(function (k) {
          Array.prototype.forEach.call(document.querySelectorAll('[data-menu="' + k + '"]'), function (el) { el.remove(); });
        });
        var h = p.hero || {}, t = $("#hero-judul"), d = $("#hero-deskripsi");
        if (t && h.judul) t.textContent = h.judul;
        if (d && h.deskripsi) d.textContent = h.deskripsi;
      })
      .then(function () { return getJSON("halaman").catch(function () { return []; }); })
      .then(function (d) { C.halaman = d; });
  }

  document.addEventListener("DOMContentLoaded", function () {
    muatPengaturan().then(function () {
      renderLayout();
      document.title = document.title.replace("RA Perwanida 01 Salatiga", S.nama);
      var sub = $(".page-head p");
      if (sub) sub.textContent = sub.textContent.replace("RA Perwanida 01 Salatiga", S.nama);
      pasangLightbox();
      var page = document.body.getAttribute("data-page");
      if (HALAMAN[page]) HALAMAN[page]();
    });
  });
})();
