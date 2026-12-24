(function () {

"use strict";

/* guide.js. FLAGME Guide window: topics per feature, topic search, .md download. Opened from the topbar button, command palette, or Alt+G. Bilingual content follows the app language setting. */var TOPIK = {

id: [

{ id: "mulai", icon: "fa-compass", title: "Mulai & Topbar",

content: "<p>Masuk dengan <strong>kode tim</strong> yang tercetak di laptop host dan <strong>nama tampilan</strong> kamu. Semua orang dengan kode yang sama masuk ke ruang tim yang sama.</p><ul>" +

"<li><strong>Jam sistem, Timer, Fetch Web, Tools</strong> di baris atas membuka window masing-masing.</li>" +

"<li><strong>Status Terhubung</strong> dan jumlah <strong>ONLINE</strong>. klik angka online untuk membuka Peta LAN.</li>" +

"<li>Nama kamu bisa diganti kapan saja; tombol bahasa mengganti ID/EN; ikon lonceng menyalakan bunyi notifikasi; kaca pembesar membuka pencarian cepat; ikon matahari/bulan mengganti tema; ikon lampu menjaga layar tetap menyala.</li>" +

"<li>Banner <strong>offline</strong> berarti server host tidak terjangkau. data terakhir tetap terbaca, aplikasi mencoba menyambung lagi otomatis.</li><li>Tema terang/gelap dan bahasa tersimpan per perangkat; semua window (Timer, Fetch, Tools, Peta LAN, Panduan) bisa dibuka bersamaan.</li><li>Topbar menyusut di layar kecil. tombol yang jarang dipakai disembunyikan otomatis, sisanya tetap terjangkau dari pencarian cepat.</li></ul>" },

{ id: "alur", icon: "fa-flag", title: "Alur Lomba 10 Menit",

content: "<p>Urutan kerja yang disarankan sejak host menyala sampai submit.</p><ul>" +

"<li><strong>Menit 0–1:</strong> host menjalankan server, bagikan kode + alamat LAN; semua masuk, buat daftar soal di Papan Flag.</li>" +

"<li><strong>Menit 1–3:</strong> pasang timer lomba, bagi tugas (siapa fetch, siapa decode, siapa mencatat).</li>" +

"<li><strong>Saat soal dibuka:</strong> fetch/mirror target, unduh paket offline bila perlu; payload & repeater untuk web, decode/hash untuk teks.</li>" +

"<li><strong>Saat flag ketemu:</strong> tempel ke form, tulis cara menemukan, ubah status. menempel flag di chat juga memicu Smart Paste untuk cek cepat.</li>" +

"<li><strong>Terakhir:</strong> periksa Peringkat, unduh papan + chat sebagai bahan writeup.</li></ul>" },

{ id: "triage", icon: "fa-magnifying-glass", title: "Triage: Soal Minta Cek Apa?",

content: "<p>Langkah pertama bukan menebak alatnya, tapi mengenali jenis masukannya. Cocokkan bentuk soal dengan pintu masuk ini:</p><ul>" +

"<li><strong>URL / halaman / IP:port</strong> → Fetch Web dulu: header, cookie, komentar, dan source map memberi tahu permukaan serangnya.</li>" +

"<li><strong>Berkas misterius</strong> → Hex Viewer: magic bytes untuk jenis asli, lalu Strings, baru EXIF/LSB bila gambar.</li>" +

"<li><strong>Teks acak / panjang</strong> → Smart Decode: biarkan rantai dekoder bekerja; berhenti saat pola flag dikenali.</li>" +

"<li><strong>Hash hex</strong> → tab Hash untuk identifikasi, lalu Hash Cracker dengan wordlist + mutasi.</li>" +

"<li><strong>Token bertitik-titik</strong> → JWT: decode header/payload, cek alg, kid, dan exp sebelum menebak serangan.</li>" +

"<li><strong>Binari</strong> → magic + strings + simbol di Hex Viewer untuk memetakan fungsi, lalu catat titik masuknya di Papan.</li>" +

"<li><strong>Simpan aslinya:</strong> jangan timpa berkas/teks asli; salin dulu, catat langkahnya di catatan soal.</li></ul>" },

{ id: "chat", icon: "fa-comments", title: "Chat Tim",

content: "<p>Koordinasi utama tim. <code>Enter</code> kirim, <code>Shift+Enter</code> baris baru.</p><ul>" +

"<li>Arahkan kursor ke pesan untuk <strong>Balas</strong>, <strong>Sematkan</strong>, <strong>Sunting</strong>, <strong>Hapus</strong>, atau memberi reaksi.</li>" +

"<li>Pesan tersemat muncul sebagai papan di atas log chat. klik untuk lompat ke pesan itu.</li>" +

"<li>Kotak cari di atas chat menyaring pesan/nama (tombol × membersihkan).</li>" +

"<li><strong>Unduh .md</strong> menyimpan seluruh riwayat chat sebagai Markdown.</li>" +

"<li>Ikon mata di header chat menyalakan <strong>mode fokus chat</strong>. lihat topik Layout & Fokus.</li><li>Badge jumlah pesan baru muncul di tab Chat pada HP saat kamu sedang di Papan.</li><li>Teks yang ditempel (flag/hash/JWT/URL) memicu Smart Paste. lihat topik Pintasan.</li><li>Pesan fetch muncul sebagai kartu khusus yang bisa dibalas ke chat, dibuat soal, atau dibuka cerminnya.</li><li>Indikator mengetik menunjukkan siapa yang sedang menulis. hindari menabrak jawaban yang sama.</li></ul>" },

{ id: "papan", icon: "fa-flag", title: "Papan Flag",

content: "<p>Catat soal, flag, dan cara menemukannya. patokan skor tim.</p><ul>" +

"<li>Form atas: nama soal, nilai flag, kategori, poin (0 = bawaan kategori), dan catatan cara menemukan.</li>" +

"<li>Status tiap soal: <strong>baru → disubmit → benar/salah</strong>; status bisa diubah dari kartu soal.</li>" +

"<li>Filter berdasarkan status dan kategori, plus kotak cari soal/flag/catatan.</li>" +

"<li>Klik kartu untuk memuatnya kembali ke form (sunting/hapus).</li>" +

"<li><strong>Peringkat</strong> menunjukkan skor dan kontribusi tiap anggota; <strong>Unduh .md</strong> mengekspor papan.</li><li>Poin bawaan per kategori: Web/Pwn/Crypto/Reverse 100, Forensics/OSINT 75, Misc/Lainnya 50.</li><li>Flag berstatus benar menambah skor peringkat untuk pengirimnya.</li><li>Kartu yang baru diubah tim tersorot sesaat supaya perubahan tidak luput.</li></ul>" },

{ id: "timer", icon: "fa-clock", title: "Timer Lomba",

content: "<p>Satu timer yang sama tampil di semua layar tim.</p><ul>" +

"<li>Isi durasi <code>jam:menit</code> dari sekarang, atau pilih waktu selesai langsung, lalu <strong>Pasang timer</strong>.</li>" +

"<li>Label opsional tampil di depan hitung mundur pada chip Timer di topbar.</li>" +

"<li>Chip Timer menyala kuning saat sisa &lt;10 menit dan merah saat habis.</li>" +

"<li><strong>Hapus timer</strong> membersihkan timer untuk semua orang.</li><li>Saat waktu habis chip tetap menampilkan penanda habis sampai timer dihapus atau dipasang ulang.</li><li>Tidak mengikuti jam perangkat masing-masing: yang dihitung waktu selesai absolut dari server, jadi semua layar sinkron.</li></ul>" },

{ id: "fetch", icon: "fa-globe", title: "Fetch Web",

content: "<p>Ambil halaman target lewat laptop host (jembatan). browser anggota tim tidak perlu mengakses target langsung.</p><ul>" +

"<li>Isi alamat target, nama target, dan kaitkan ke soal. Atur pantau otomatis + interval, kedalaman jelajah, dan mode probe.</li>" +

"<li>Hasil per target: header respons, rantai redirect, pola flag yang ditemukan, baris baru sejak fetch terakhir, pratinjau teks, komentar HTML, formulir, tautan, dan source map.</li>" +

"<li><strong>Buka cermin</strong> membuka salinan interaktif halamannya; <strong>Jelajahi situs</strong> menyusuri direktori & berkas yang terindeks.</li>" +

"<li><strong>Paket offline (.zip)</strong> mengunduh seluruh salinan untuk dibuka tanpa jaringan.</li>" +

"<li>Wordlist kustom tersimpan di server: tempel & simpan, atau muat dari path berkas di laptop host.</li><li>Fetch biasa memanfaatkan cache (jawaban 304 = tidak berubah); tombol Fetch ulang memaksa mengambil versi terbaru.</li><li>Target yang gagal dijangkau ditandai di daftar target, bukan menggantung.</li><li>Mode probe wordlist Kali memakai daftar path umum bawaan; mode kustom memakai wordlist timmu yang tersimpan di server.</li></ul>" },

{ id: "toolsweb", icon: "fa-wrench", title: "Tools: Payload · Repeater · Regex · JWT · Diff",

content: "<p>Alat kerja web, semuanya lokal di browser/host. tidak ada yang menembak target otomatis.</p><ul>" +

"<li><strong>Payload</strong>: 1.428 payload bawaan per kategori termasuk varian bypass, klik untuk menyalin, tombol Repeater mengirimnya sebagai body. Payload kustom tim bisa ditambah/dihapus/import dari path server dan difavoritkan.</li>" +

"<li><strong>Repeater</strong>: susun method/URL/header/body, kirim lewat host, inspeksi status, header, dan rantai redirect responsnya.</li>" +

"<li><strong>Regex</strong>: uji pola terhadap teks dan lihat grup tangkapannya.</li>" +

"<li><strong>JWT</strong>: decode header/payload, periksa algoritma & masa berlaku, coba alg=none dan resign HS dengan kandidat secret.</li>" +

"<li><strong>Diff</strong>: bandingkan dua teks baris per baris.</li><li>Payload kustom tim tersimpan di server sehingga tampil untuk semua anggota tim.</li><li>Respons Repeater bisa langsung dipanen flag/endpoint-nya lewat Bug Hunter.</li><li>Placeholder seperti {{path}} pada payload diganti manual sebelum disalin atau dikirim.</li></ul>" },

{ id: "payloadtim", icon: "fa-bug", title: "Payload Tim & Varian Bypass",

content: "<p>Payload bawaan adalah titik awal. payload kustom tim biasanya yang memenangkan soal web.</p><ul>" +

"<li>Saring kategori + kata kunci, klik payload untuk menyalin, atau tombol Repeater untuk mengisinya sebagai body request.</li>" +

"<li><strong>Varian bypass</strong> dibuat otomatis untuk payload inti: encode ganda, komentar SQL <code>/**/</code>, pengganti spasi, dan trik filter umum lainnya.</li>" +

"<li><strong>Payload tim:</strong> tambah lewat form di tab Payload. tersimpan di server (<code>payloads_kustom.json</code>) dan tampil untuk semua anggota.</li>" +

"<li><strong>Impor dari path:</strong> ketik path berkas teks di laptop host, server membacanya menjadi daftar payload (satu per baris).</li>" +

"<li><strong>Favorit:</strong> tandai payload yang terbukti jalan supaya tidak tenggelam di 1.428 entri bawaan.</li></ul>" },

{ id: "repeater", icon: "fa-repeat", title: "Repeater & Inspeksi Respons",

content: "<p>Repeater mengirim satu request yang kamu susun sendiri lewat laptop host, lalu menampilkan responsnya untuk diinspeksi baris per baris.</p><ul>" +

"<li>Pilih method, isi URL target, header (satu per baris, format <code>Nama: nilai</code>), dan body mentah (form/JSON/teks).</li>" +

"<li>Cookie yang diterima server disimpan per target dan dipakai ulang pada fetch berikutnya. berguna untuk sesi login soal.</li>" +

"<li>Periksa baris status, header respons, dan rantai redirect untuk membedakan error server, filter, dan login yang kedaluwarsa.</li>" +

"<li>Butuh banyak request? Susun daftarnya di Bug Hunter lalu jalankan sendiri. Repeater hanya untuk satu request terarah.</li>" +

"<li>Gunakan hanya untuk target lomba yang diizinkan panitia.</li></ul>" },

{ id: "hash", icon: "fa-fingerprint", title: "Hash & Hash Cracker",

content: "<p>Identifikasi format hash, hitung hash dari teks, lalu retak dengan wordlist.</p><ul>" +

"<li>Tempel hash untuk dikenali jenisnya, atau ketik teks untuk di-hash (MD5/SHA-1/SHA-256/dll).</li>" +

"<li><strong>Hash Cracker</strong> berjalan di Web Worker supaya chat tidak lag: isi hash target, mode otomatis mengikuti panjang hash.</li>" +

"<li>Wordlist dari berkas .txt atau tempel langsung; aktifkan mutasi <strong>leet</strong>, <strong>+angka 0–99</strong>, <strong>+tahun 2020–26</strong>, atau <strong>kapital</strong> untuk memperluas kandidat.</li>" +

"<li>Progress terlihat selama proses; tombol Stop menghentikan kapan saja. Hasil yang ketemu ditampilkan menonjol.</li><li>Mode otomatis mengikuti panjang hash (32=MD5/NTLM, 40=SHA-1, 64=SHA-256).</li><li>Hash bcrypt (diawali $2) hanya dikenali formatnya di sini. cracker khusus MD5/SHA-1/SHA-256.</li></ul>" },

{ id: "decode", icon: "fa-lock-open", title: "Decode & Bug Hunter",

content: "<p>Dua workbench untuk teks tersembunyi dan request web.</p><ul>" +

"<li><strong>Smart Decode</strong>: tempel teks acak, dekoder mencoba rantai base64/hex/URL/ROT/dll sampai pola flag dikenali.</li>" +

"<li><strong>Encoder Suite</strong>: dua arah. Caesar/ROT47, Atbash, Vigenère, Affine, Rail Fence, Morse, Bacon, Polybius, DNA, biner/oktal/hex, Base58.</li>" +

"<li><strong>Bug Hunter. Request Lab</strong>: parse & sunting parameter request (form/JSON/raw/multipart), import/export cURL & raw, kirim ke Repeater.</li>" +

"<li><strong>Forge & Harvester</strong>: tempa payload per konteks + varian bypass; panen flag/endpoint rahasia dari respons.</li>" +

"<li><strong>Fuzz Planner</strong> menyusun daftar request dari wordlist (tidak menembak otomatis. unduh .txt lalu jalankan sendiri).</li><li>Hasil decode bisa disalin lalu ditempel kembali menjadi input untuk lapisan berikutnya.</li><li>Mode decode otomatis berhenti lebih awal saat pola flag dikenali, jadi rantai percobaan tidak jalan tanpa henti.</li></ul>" },

{ id: "lab", icon: "fa-magnifying-glass", title: "Crypto · Forensics · Pwn/Rev · Hex Viewer",

content: "<p>Analysis Lab untuk soal non-web, plus penampil hex.</p><ul>" +

"<li><strong>Crypto</strong>: alat bantu cipher klasik dan operasi XOR/byte secukupnya untuk soal kripto dasar.</li>" +

"<li><strong>Forensics</strong>: baca EXIF dari berkas lokal atau <strong>langsung dari URL</strong> (server mengunduhkan, browser yang mem-parse; GPS diubah ke koordinat desimal + tautan peta), dan ekstrak LSB dari gambar.</li>" +

"<li><strong>Hex Viewer</strong>: lihat berkas sebagai hex per-chunk, deteksi magic bytes, cari hex/teks dengan sorot, ekstrak Strings ASCII/UTF-16 yang bisa diklik untuk lompat, lalu kirim berkas yang sama ke LSB/EXIF.</li>" +

"<li><strong>Pwn/Rev</strong>: helper pemeriksaan binari awal untuk soal pwn dan reversing.</li><li>Hex Viewer memproses berkas per-chunk, jadi berkas besar tetap ringan ditangani.</li><li>EXIF dari URL dibatasi 2 MB dan memerlukan URL gambar langsung yang valid.</li><li>Urutan kerja yang aman: magic bytes dulu, lalu strings, baru LSB/EXIF bila berkasnya gambar.</li></ul>" },

{ id: "forensik2", icon: "fa-magnifying-glass", title: "Forensik Mendalam: EXIF, LSB & Hex",

content: "<p>Alur forensics yang rapi: kenali berkasnya dulu, baca metadata, baru gali isinya.</p><ul>" +

"<li><strong>EXIF</strong>: seret berkas gambar ke panel Forensik atau tempel URL gambar langsung. kamera, tanggal, dan GPS (desimal + tautan peta) tampil tanpa mengunduh manual. Batas URL 2 MB.</li>" +

"<li><strong>LSB</strong>: bit tersembunyi pada gambar dibuka lokal di browser; teks hasilnya bisa langsung dicek sebagai kandidat flag.</li>" +

"<li><strong>Hex Viewer</strong>: magic bytes memberi tahu jenis berkas sebenarnya; cari pola hex (spasi boleh: <code>de ad be ef</code>) atau teks, sorot byte temuannya.</li>" +

"<li><strong>Strings</strong>: tampilkan rentetan teks ASCII/UTF-16 dengan panjang minimum pilihan. klik entri untuk lompat dan menyorotnya di hex.</li>" +

"<li>Tombol <strong>Ke LSB/EXIF</strong> pada Hex Viewer mengirim berkas yang sama ke panel Forensik tanpa memilih ulang.</li></ul>" },

{ id: "webplay", icon: "fa-globe", title: "Playbook Web: Header, Cookie, Parameter & JWT",

content: "<p>For web challenges the attack surface is rarely a single point. inspect it in layers:</p><ul>" +

"<li><strong>Response first:</strong> status, security headers, Set-Cookie (Secure/HttpOnly/SameSite), HTML comments, and source maps in Fetch.</li>" +

"<li><strong>Parameters:</strong> map every parameter from URL & forms; note which reflect, which reach a database query, and which hit a file path.</li>" +

"<li><strong>Context decides the payload:</strong> inside a script tag, an attribute, a URL, a filename, and plain text are different contexts. Payload Forge groups them per context.</li>" +

"<li><strong>Auth/JWT:</strong> decode the token. alg=none, weak secrets (try the Hash Cracker), and kid/jku pointing at external files/URLs are classic paths.</li>" +

"<li><strong>Upload/download:</strong> check double extensions, traversal shapes, and whether attachments are fetched from manipulable paths.</li>" +

"<li><strong>One variable at a time:</strong> change a single thing per Repeater request and Diff the responses before concluding. never spam the server.</li></ul>" },

{ id: "cryptoplay", icon: "fa-lock", title: "Playbook Crypto: Decode, XOR & Kunci Lemah",

content: "<p>Separate three things before touching any tool: encoding reverses without a key, encryption needs one, hashes are one-way.</p><ul>" +

"<li><strong>Encoding:</strong> Smart Decode tries layered base64/hex/URL/ROT; the encoder suite reverses it when you already know the scheme.</li>" +

"<li><strong>XOR:</strong> single byte. try all 256 keys and keep the one yielding readable text; multi-byte. find the key length from repeating patterns.</li>" +

"<li><strong>Caesar/ROT:</strong> try all 25 shifts and score by letter frequency; Vigenère needs a key-length hint from the challenge text.</li>" +

"<li><strong>Small RSA:</strong> factoring a small n, tiny e, and common-modulus shapes are the classic basic-CTF doors.</li>" +

"<li><strong>Hash is not encryption:</strong> hashes are guessed (Hash Cracker + wordlist mutations) or found from context, never decrypted.</li></ul>" },

{ id: "forplay", icon: "fa-magnifying-glass", title: "Playbook Forensics: Berkas, Metadata & Jejak Digital",

content: "<p>Forensics is care work: examine evidence without altering it.</p><ul>" +

"<li><strong>True type first:</strong> magic bytes in the Hex Viewer are more honest than the file extension.</li>" +

"<li><strong>Metadata:</strong> EXIF gives camera, timestamps, and GPS; cross-check file times against the challenge chat/log story.</li>" +

"<li><strong>Strings:</strong> filter ASCII/UTF-16 runs at a chosen minimum length. URLs, paths, and hidden notes often surface here.</li>" +

"<li><strong>Nested archives:</strong> note the layer count, extract one layer at a time into fresh files, never overwrite originals.</li>" +

"<li><strong>LSB/stego:</strong> only after visual and metadata checks come up clean; turn GPS coordinates into a map link for location context.</li>" +

"<li><strong>Chain of evidence:</strong> record the original file hash and your steps in the challenge notes before concluding.</li></ul>" },

{ id: "revplay", icon: "fa-bug", title: "Playbook Reverse & Pwn: dari Strings ke Titik Masuk",

content: "<p>The browser tools here are light mappers. they complement your local lab, they do not replace a debugger.</p><ul>" +

"<li><strong>Identify:</strong> magic bytes, ELF/PE header architecture, and strings revealing known libraries and functions.</li>" +

"<li><strong>Map symbols:</strong> function names and error strings in Strings usually point at key checks or hidden menus.</li>" +

"<li><strong>Find the input:</strong> note exactly what format the program expects (number, fixed string, menu choice) on the Board before touching any exploit.</li>" +

"<li><strong>Basic pwn:</strong> identify protections from file metadata, safe input length, and offset patterns. real exploitation stays in your challenge/lab machine.</li>" +

"<li><strong>Key reversing:</strong> hunt the compare that decides right vs wrong and record the important constants you spot in hex.</li></ul>" },

{ id: "osintplay", icon: "fa-compass", title: "Playbook OSINT: Jejak Publik di dalam Data",

content: "<p>OSINT on this offline network means mining evidence already present in pages, files, and metadata.</p><ul>" +

"<li><strong>Domain/IP:</strong> Fetch Web shows server headers and the redirect chain. record exactly what the response proves.</li>" +

"<li><strong>Usernames & links:</strong> harvest them from HTML comments, source maps, and page text before concluding an identity.</li>" +

"<li><strong>EXIF location:</strong> GPS in challenge images is a location clue. copy the decimal coordinates into your notes.</li>" +

"<li><strong>Ordered timestamps</strong> in metadata and chat help build a timeline; separate facts from guesses in your notes.</li>" +

"<li><strong>Sources first, conclusions last:</strong> every OSINT claim should point at evidence a teammate can reopen.</li></ul>" },

{ id: "miscplay", icon: "fa-lightbulb", title: "Playbook Misc: Encoding Berantai & Teka-Teki Data",

content: "<p>Misc challenges usually chain the tools you already have. in the right order.</p><ul>" +

"<li><strong>Encoding chains:</strong> Smart Decode handles mixed layers; when it stalls, copy its last output and paste it again as the next input.</li>" +

"<li><strong>QR/barcodes in images:</strong> inspect the file in the Hex Viewer and EXIF first. data often hides in metadata, not the picture.</li>" +

"<li><strong>Esolangs & Morse:</strong> the encoder suite covers Morse/Bacon/Polybius/DNA; for other esolangs, copy the text into notes and work it offline.</li>" +

"<li><strong>Clean vs dirty data:</strong> for big-data challenges, filter with Regex/Diff before reading everything.</li>" +

"<li><strong>Format traps:</strong> tell visible text apart from real bytes in the Hex Viewer (double spaces, invisible characters).</li></ul>" },

{ id: "window", icon: "fa-table-columns", title: "Window, Taskbar & Virtual Desktop",

content: "<p>Timer, Fetch Web, Tools, Peta LAN, dan Panduan membuka sebagai <strong>window melayang</strong>. chat tetap bisa dipakai di belakangnya.</p><ul>" +

"<li><strong>Geser</strong>: seret titlebar, atau <code>Alt</code>+drag badan window. <strong>Resize</strong>: tarik sudut kanan-bawah, atau <code>Alt+Shift</code>+drag. <strong>Snap</strong>: seret ke tepi layar. ghost hijau menunjukkan area tujuan sebelum dilepas.</li>" +

"<li><strong>Double-click titlebar</strong> memaksimalkan/mengembalikan ukuran. Tombol <strong>pin</strong> membuat window selalu di atas; <strong>minus</strong> minimize; <strong>×</strong> menutup dengan animasi.</li>" +

"<li><strong>Pill taskbar di bawah</strong>: chip membesar ala Dock saat kursor mendekat. Klik chip = fokus/pulihkan, klik chip aktif = minimize, <strong>×</strong> pada chip menghapus window itu. Chip Timer tetap muncul selama timer lomba jalan.</li>" +

"<li><strong>Virtual desktop 1·2·3</strong> ada di kiri pill: tiap window milik desktop-nya sendiri, pindah dengan animasi slidefade; <code>Alt+1/2/3</code> berpindah cepat, posisi tiap window diingat.</li><li>Pindah desktop tidak menutup window. isinya tetap berjalan di desktop asalnya, cukup klik segmen atau chip-nya.</li><li>Dialog modal (Decode, Palette, Peringkat, Nama) selalu berada di atas semua window melayang.</li><li>Window yang hilang cukup dicari dari chip-nya di pill taskbar. klik chip selalu membawanya kembali ke depan.</li></ul>" },

{ id: "layout", icon: "fa-eye", title: "Layout, Fokus Chat & Scratchpad",

content: "<p>Tiga cara mengatur layar utama, semuanya beranimasi Hyprland.</p><ul>" +

"<li><strong>Tombol layout</strong> di header Chat/Papan (desktop): <strong>Split</strong> ⇄ Chat penuh ⇄ Papan penuh. Panel bertransisi FLIP, dan gap antar-panel hilang saat satu panel penuh (<em>smart gaps</em>).</li>" +

"<li>Di HP, layout memakai tab Chat/Papan. geser (swipe) kiri-kanan di header panel untuk berpindah.</li>" +

"<li><strong>Mode fokus chat</strong>: ikon mata di header chat, <code>Alt+F</code> untuk masuk/keluar, <code>Esc</code> keluar. Semua UI lain memantul keluar dan hanya chat yang tersisa melebar.</li>" +

"<li><strong>Scratchpad Tools</strong>: klik tombol Tools saat Tools aktif (atau <code>Alt+T</code>) menyembunyikan Tools ke bawah layar dan memunculkannya lagi secepat kedipan.</li><li>Mode layout terakhir diingat per perangkat dan pulih otomatis saat halaman dimuat ulang.</li><li>Mode fokus chat ikut menyembunyikan pill taskbar. chip window-mu muncul kembali setelah keluar fokus.</li><li>Tombol layout yang sama ada di header Chat dan Papan; keduanya mengontrol mode yang sama.</li></ul>" },

{ id: "sentuh", icon: "fa-compass", title: "Sentuhan & Gestur (HP)",

content: "<p>Di layar sentuh semua window tetap bisa digerakkan. magnify taskbar memang khusus mouse.</p><ul>" +

"<li>Geser window dengan menyeret titlebar pakai satu jari; ketuk dua kali titlebar untuk maximize/pulihkan.</li>" +

"<li>Geser (swipe) kiri-kanan di header panel untuk berpindah tab Chat/Papan.</li>" +

"<li>Chip pill taskbar: ketuk untuk fokus/pulihkan, ketuk <strong>×</strong> untuk menghapus window itu.</li>" +

"<li>Area bawah layar menghormati safe-area (notch/gesture bar), jadi pill taskbar tidak tertutup gesture bar.</li>" +

"<li>Keluar mode fokus chat di HP lewat ikon mata yang sama (tidak ada tombol Esc).</li></ul>" },

{ id: "cepat", icon: "fa-lightbulb", title: "Smart Paste, Peta LAN & Pintasan",

content: "<p>Aksi cepat tanpa membuka Tools manual.</p><ul>" +

"<li><strong>Smart Paste</strong>: tempel flag/hash/JWT/URL/base64/hex ke kotak chat atau input flag. popup aksi muncul: isi form flag, cari di papan, buka tab Hash/JWT, buka Fetch, atau Smart Decode.</li>" +

"<li><strong>Peta LAN</strong>: klik angka ONLINE di opsbar untuk melihat semua perangkat tim yang sedang terhubung (host di tengah, node berdenyut bila baru aktif). murni dari koneksi aktif, bukan pemindaian.</li>" +

"<li><strong>Pintasan</strong>: <code>Ctrl+K</code> pencarian cepat · <code>Ctrl+P</code> Payload · <code>Ctrl+E</code> Repeater · <code>Ctrl+Shift+F</code> Regex · <code>Ctrl+Shift+J</code> JWT · <code>Ctrl+Shift+H</code> Hash · <code>Ctrl+Shift+D</code> Diff · <code>Ctrl+Shift+C</code> Crypto · <code>Ctrl+Shift+Y</code> Forensik · <code>Alt+P</code> Pwn/Rev · <code>Alt+W</code> Bug Hunter · <code>Alt+D</code> Decode · <code>Alt+F</code> fokus chat · <code>Alt+T</code> scratchpad Tools · <code>Alt+1/2/3</code> virtual desktop · <code>Alt+G</code> panduan ini · <code>Esc</code> tutup teratas.</li><li>Smart Paste hanya membaca teks yang benar-benar kamu tempel. clipboard tidak pernah dibaca sebelum paste.</li><li>Popup Smart Paste menutup dengan Esc atau klik di luar popup.</li><li>Pintasan Ctrl/Alt tetap jalan meski kamu sedang mengetik. tapi fokus ketikanmu tidak dicuri diam-diam (stay-focused).</li></ul>" },

{ id: "offline", icon: "fa-lock", title: "Offline, Data & Bantuan",

content: "<p>FLAGME berjalan 100% offline di satu jaringan lokal.</p><ul>" +

"<li>Seluruh UI, ikon, payload, dan wordlist tertanam dalam satu berkas. tidak ada CDN atau font dari internet. Internet hanya disentuh fitur Fetch/Repeater/EXIF-URL ke target yang <strong>kamu</strong> masukkan sendiri.</li>" +

"<li>Data (chat, flag, fetch, timer, payload kustom) tersimpan di folder data host dan dicadangkan berkala.</li>" +

"<li><strong>Kode salah?</strong> Cek kode yang tercetak di banner server pada laptop host.</li>" +

"<li><strong>Banner offline?</strong> Pastikan laptop host menjalankan server dan semua perangkat di Wi-Fi yang sama.</li>" +

"<li><strong>Window tidak terlihat?</strong> Klik chip-nya di pill taskbar (atau pindah desktop dengan <code>Alt+1/2/3</code>) untuk memulihkannya.</li><li>Cadangan chat & flag dibuat berkala di folder cadangan/ dalam folder data host.</li><li>Membersihkan cache browser tidak menghapus data tim. sumber kebenaran selalu di laptop host.</li></ul>" },

{ id: "keamanan", icon: "fa-lock", title: "Keamanan & Etika LAN",

content: "<p>Ruang tim ini hanya seaman kode yang kamu pegang.</p><ul>" +

"<li>Kode tim setara kata sandi ruang: jangan bagikan keluar tim dan jangan tempel di chat publik.</li>" +

"<li>Bagikan alamat hanya lewat jaringan lomba (Wi-Fi yang sama). server memang dirancang untuk LAN, bukan internet.</li>" +

"<li>Fetch & Repeater hanya untuk target soal yang diizinkan panitia; payload tidak pernah ditembakkan otomatis oleh aplikasi.</li>" +

"<li>Tidak ada telemetri: satu-satunya trafik luar adalah ke target yang kamu ketik sendiri.</li>" +

"<li>Bila kode diduga bocor, minta host mengganti kode dan restart server. data tersimpan tetap utuh.</li></ul>" },

{ id: "faq", icon: "fa-lightbulb", title: "FAQ & Troubleshooting",

content: "<p>Masalah yang paling sering muncul dan cara mengatasinya.</p><ul>" +

"<li><strong>Kode ditolak?</strong> Ketik ulang persis seperti di banner server pada laptop host (huruf besar).</li>" +

"<li><strong>Banner offline terus?</strong> Pastikan server di host sedang jalan dan semua perangkat di Wi-Fi yang sama; alamatnya http://IP-host:8000.</li>" +

"<li><strong>Window tidak terlihat?</strong> Klik chip-nya di pill taskbar, atau pindah desktop dengan Alt+1/2/3 lalu klik chip window itu.</li>" +

"<li><strong>Fetch gagal?</strong> Cek alamat & port target, dan pastikan target bisa dijangkau dari laptop host (bukan dari HP kamu).</li>" +

"<li><strong>Tombol tidak berubah bahasa?</strong> Muat ulang halaman setelah mengganti bahasa agar semua label ikut berganti.</li>" +

"<li><strong>Timer tidak ada di pill?</strong> Chip Timer di pill hanya tampil selama timer berjalan. pasang dari tombol Timer di topbar.</li></ul>" }

],

en: [

{ id: "mulai", icon: "fa-compass", title: "Getting Started & Top Bar",

content: "<p>Sign in with the <strong>team code</strong> printed on the host laptop and your <strong>display name</strong>. Everyone with the same code enters the same team room.</p><ul>" +

"<li><strong>System clock, Timer, Fetch Web, Tools</strong> in the top bar each open their own window.</li>" +

"<li><strong>Connected status</strong> and the <strong>ONLINE</strong> count. click the online number to open the LAN Map.</li>" +

"<li>Rename yourself anytime; the language button toggles ID/EN; the bell enables sound; the magnifier opens quick search; sun/moon switches theme; the lamp keeps the screen awake.</li>" +

"<li>An <strong>offline banner</strong> means the host server is unreachable. the last data stays readable and the app reconnects automatically.</li><li>Light/dark theme and language are saved per device; every window (Timer, Fetch, Tools, LAN Map, Guide) can be open at once.</li><li>The top bar compacts on small screens. rarely used buttons hide automatically, the rest stays reachable from quick search.</li></ul>" },

{ id: "alur", icon: "fa-flag", title: "10-Minute Contest Flow",

content: "<p>A suggested working order from host startup to submission.</p><ul>" +

"<li><strong>Minute 0–1:</strong> the host starts the server, share the code + LAN address; everyone joins, list challenges on the Flag Board.</li>" +

"<li><strong>Minute 1–3:</strong> set the contest timer, split jobs (who fetches, who decodes, who notes).</li>" +

"<li><strong>When a challenge opens:</strong> fetch/mirror the target, grab the offline package if needed; payloads & repeater for web, decode/hash for text.</li>" +

"<li><strong>When a flag is found:</strong> paste it into the form, write how you found it, update its status. pasting a flag in chat also triggers Smart Paste for a quick check.</li>" +

"<li><strong>Finally:</strong> check the Leaderboard, download board + chat as writeup material.</li></ul>" },

{ id: "triage", icon: "fa-magnifying-glass", title: "Triage: What Is This Challenge Asking You to Check?",

content: "<p>The first step is not guessing the tool, but recognising the kind of input you were given. Match the challenge shape to the right door:</p><ul>" +

"<li><strong>URL / page / IP:port</strong> → Fetch Web first: headers, cookies, comments, and source maps reveal the attack surface.</li>" +

"<li><strong>Mystery file</strong> → Hex Viewer: magic bytes for the true type, then Strings, then EXIF/LSB for images.</li>" +

"<li><strong>Scrambled / long text</strong> → Smart Decode: let the decoder chain work; it stops once a flag pattern is recognised.</li>" +

"<li><strong>Hex hash</strong> → the Hash tab to identify it, then the Hash Cracker with a wordlist + mutations.</li>" +

"<li><strong>Dotted token</strong> → JWT: decode header/payload, check alg, kid, and exp before guessing the attack.</li>" +

"<li><strong>Binary</strong> → magic + strings + symbols in the Hex Viewer to map functions, then note entry points on the Board.</li>" +

"<li><strong>Keep the original:</strong> never overwrite the source file/text; copy it first and log steps in the challenge notes.</li></ul>" },

{ id: "chat", icon: "fa-comments", title: "Team Chat",

content: "<p>The team's main coordination channel. <code>Enter</code> sends, <code>Shift+Enter</code> adds a new line.</p><ul>" +

"<li>Hover a message to <strong>Reply</strong>, <strong>Pin</strong>, <strong>Edit</strong>, <strong>Delete</strong>, or react to it.</li>" +

"<li>A pinned message appears as a board above the chat log. click it to jump to that message.</li>" +

"<li>The search box above the chat filters messages/names (× clears it).</li>" +

"<li><strong>Download .md</strong> saves the whole chat history as Markdown.</li>" +

"<li>The eye icon in the chat header toggles <strong>focus chat mode</strong>. see the Layout & Focus topic.</li><li>An unread-count badge appears on the Chat tab on phones while you are on the Board.</li><li>Pasted text (flag/hash/JWT/URL) triggers Smart Paste. see the Shortcuts topic.</li><li>Fetch messages appear as special cards you can reply from, turn into challenges, or open the mirror from.</li><li>A typing indicator shows who is writing. avoid duplicating the same answer.</li></ul>" },

{ id: "papan", icon: "fa-flag", title: "Flag Board",

content: "<p>Track challenges, flags, and how you found them. the team's scoreboard basis.</p><ul>" +

"<li>Top form: challenge name, flag value, category, points (0 = category default), and how-you-found-it notes.</li>" +

"<li>Each challenge status: <strong>new → submitted → correct/wrong</strong>; changeable from its card.</li>" +

"<li>Filter by status and category, plus a search box for challenge/flag/notes.</li>" +

"<li>Click a card to load it back into the form (edit/delete).</li>" +

"<li><strong>Leaderboard</strong> shows each member's score and contributions; <strong>Download .md</strong> exports the board.</li><li>Default points per category: Web/Pwn/Crypto/Reverse 100, Forensics/OSINT 75, Misc/Other 50.</li><li>A correct flag adds leaderboard score to its submitter.</li><li>Cards changed by teammates flash briefly so updates do not slip by unnoticed.</li></ul>" },

{ id: "timer", icon: "fa-clock", title: "Contest Timer",

content: "<p>One shared timer shown on every team screen.</p><ul>" +

"<li>Enter a duration <code>hours:minutes</code> from now, or pick an end time, then <strong>Set timer</strong>.</li>" +

"<li>An optional label appears before the countdown on the top-bar Timer chip.</li>" +

"<li>The Timer chip turns amber under 10 minutes left and red when it expires.</li>" +

"<li><strong>Clear timer</strong> removes it for everyone.</li><li>When time expires the chip keeps showing the expired state until the timer is cleared or set again.</li><li>It does not follow each device clock: it counts down to an absolute server end time, so every screen stays in sync.</li></ul>" },

{ id: "fetch", icon: "fa-globe", title: "Fetch Web",

content: "<p>Pull target pages through the host laptop (bridge). team browsers never touch targets directly.</p><ul>" +

"<li>Enter a target address, name, and linked challenge. Set auto-watch + interval, crawl depth, and probe mode.</li>" +

"<li>Per-target results: response headers, redirect chain, spotted flag patterns, new lines since the last fetch, text preview, HTML comments, forms, links, and source maps.</li>" +

"<li><strong>Open mirror</strong> shows an interactive copy of the page; <strong>Crawl site</strong> walks indexed directories & files.</li>" +

"<li><strong>Offline package (.zip)</strong> downloads the whole copy to open without a network.</li>" +

"<li>Custom wordlists live on the server: paste & save, or load from a file path on the host laptop.</li><li>A normal fetch reuses cache (a 304 reply means unchanged); the Fetch again button forces the latest version.</li><li>Unreachable targets are marked in the target list instead of hanging forever.</li><li>The Kali wordlist probe mode uses a built-in common-path list; custom mode uses your team wordlist stored on the server.</li></ul>" },

{ id: "toolsweb", icon: "fa-wrench", title: "Tools: Payload · Repeater · Regex · JWT · Diff",

content: "<p>Web workbenches, all local in browser/host. nothing fires at targets automatically.</p><ul>" +

"<li><strong>Payloads</strong>: 1,428 built-in payloads by category including bypass variants; click to copy, the Repeater button sends one as the body. Team custom payloads can be added/deleted/imported from a server path and favourited.</li>" +

"<li><strong>Repeater</strong>: compose method/URL/headers/body, send through the host, inspect status, headers, and redirect chain.</li>" +

"<li><strong>Regex</strong>: test a pattern against text and view capture groups.</li>" +

"<li><strong>JWT</strong>: decode header/payload, check algorithm & expiry, try alg=none and HS re-signing with candidate secrets.</li>" +

"<li><strong>Diff</strong>: compare two texts line by line.</li><li>Team custom payloads are stored on the server, so they appear for every member.</li><li>Repeater responses can be harvested for flags/endpoints straight from Bug Hunter.</li><li>Placeholders like {{path}} in payloads are replaced manually before copying or sending.</li></ul>" },

{ id: "payloadtim", icon: "fa-bug", title: "Team Payloads & Bypass Variants",

content: "<p>Built-in payloads are the starting point. team custom payloads are usually what win web challenges.</p><ul>" +

"<li>Filter by category + keyword, click a payload to copy it, or use its Repeater button to load it as a request body.</li>" +

"<li><strong>Bypass variants</strong> are generated automatically for core payloads: double encoding, SQL comments <code>/**/</code>, space substitutes, and other common filter tricks.</li>" +

"<li><strong>Team payloads:</strong> add them from the Payload tab form. stored on the server (<code>payloads_kustom.json</code>) and visible to every member.</li>" +

"<li><strong>Import from path:</strong> type a text file path on the host laptop and the server reads it into a payload list (one per line).</li>" +

"<li><strong>Favourites:</strong> star payloads that proved to work so they do not drown in 1,428 built-in entries.</li></ul>" },

{ id: "repeater", icon: "fa-repeat", title: "Repeater & Response Inspection",

content: "<p>The Repeater sends one hand-built request through the host laptop, then shows the response for line-by-line inspection.</p><ul>" +

"<li>Pick a method, fill the target URL, headers (one per line, <code>Name: value</code>), and a raw body (form/JSON/text).</li>" +

"<li>Cookies the server receives are stored per target and reused on later fetches. handy for logged-in challenge sessions.</li>" +

"<li>Check the status line, response headers, and redirect chain to tell server errors from filters and expired logins.</li>" +

"<li>Need many requests? Assemble the list in Bug Hunter and run it yourself. the Repeater is for single targeted requests.</li>" +

"<li>Use it only against organiser-approved challenge targets.</li></ul>" },

{ id: "hash", icon: "fa-fingerprint", title: "Hash & Hash Cracker",

content: "<p>Identify hash formats, hash text, then crack with a wordlist.</p><ul>" +

"<li>Paste a hash to identify its format, or type text to hash it (MD5/SHA-1/SHA-256/etc.).</li>" +

"<li>The <strong>Hash Cracker</strong> runs in a Web Worker so chat never lags: enter the target hash, mode auto-detects from its length.</li>" +

"<li>Wordlist from a .txt file or paste it directly; enable <strong>leet</strong>, <strong>+numbers 0–99</strong>, <strong>+years 2020–26</strong>, or <strong>capitalise</strong> mutations to widen candidates.</li>" +

"<li>Progress is shown live; Stop halts anytime. A found plaintext is highlighted.</li><li>Auto mode follows the hash length (32=MD5/NTLM, 40=SHA-1, 64=SHA-256).</li><li>bcrypt hashes (starting with $2) are only format-identified here. the cracker covers MD5/SHA-1/SHA-256.</li></ul>" },

{ id: "decode", icon: "fa-lock-open", title: "Decode & Bug Hunter",

content: "<p>Two workbenches for hidden text and web requests.</p><ul>" +

"<li><strong>Smart Decode</strong>: paste scrambled text and the decoder tries base64/hex/URL/ROT chains until a flag pattern is recognised.</li>" +

"<li><strong>Encoder Suite</strong>: bidirectional. Caesar/ROT47, Atbash, Vigenère, Affine, Rail Fence, Morse, Bacon, Polybius, DNA, binary/octal/hex, Base58.</li>" +

"<li><strong>Bug Hunter. Request Lab</strong>: parse & edit request params (form/JSON/raw/multipart), import/export cURL & raw, send to Repeater.</li>" +

"<li><strong>Forge & Harvester</strong>: craft payloads per context with bypass variants; harvest flags/secrets from responses.</li>" +

"<li><strong>Fuzz Planner</strong> builds request lists from a wordlist (never fires automatically. download the .txt and run it yourself).</li><li>Decode output can be copied and pasted back as input for the next layer.</li><li>Auto-decode stops early once a flag pattern is recognised, so trial chains never loop forever.</li></ul>" },

{ id: "lab", icon: "fa-magnifying-glass", title: "Crypto · Forensics · Pwn/Rev · Hex Viewer",

content: "<p>The Analysis Lab for non-web challenges, plus a hex viewer.</p><ul>" +

"<li><strong>Crypto</strong>: classic cipher helpers and byte/XOR operations for basic crypto challenges.</li>" +

"<li><strong>Forensics</strong>: read EXIF from a local file or <strong>directly from a URL</strong> (the server downloads it, the browser parses it; GPS becomes decimal coordinates + map link), and extract image LSBs.</li>" +

"<li><strong>Hex Viewer</strong>: inspect files as chunked hex, magic-byte detection, hex/text search with highlight, clickable ASCII/UTF-16 Strings, then send the same file to LSB/EXIF.</li>" +

"<li><strong>Pwn/Rev</strong>: starter binary inspection helpers for pwn and reversing challenges.</li><li>The Hex Viewer processes files in chunks, so large files stay light to handle.</li><li>EXIF from URL is capped at 2 MB and needs a valid direct image URL.</li><li>A safe order of attack: magic bytes first, then strings, then LSB/EXIF for images.</li></ul>" },

{ id: "forensik2", icon: "fa-magnifying-glass", title: "Deep Forensics: EXIF, LSB & Hex",

content: "<p>A tidy forensics flow: identify the file first, read its metadata, then dig into its contents.</p><ul>" +

"<li><strong>EXIF</strong>: drop an image into the Forensics panel or paste a direct image URL. camera, dates, and GPS (decimal + map link) appear without a manual download. URL cap is 2 MB.</li>" +

"<li><strong>LSB</strong>: hidden image bits are extracted locally in the browser; the resulting text can be checked as a flag candidate right away.</li>" +

"<li><strong>Hex Viewer</strong>: magic bytes reveal the file's true type; search hex patterns (spaces allowed: <code>de ad be ef</code>) or plain text with byte highlighting.</li>" +

"<li><strong>Strings</strong>: list printable ASCII/UTF-16 runs at a chosen minimum length. click an entry to jump to and highlight it in hex.</li>" +

"<li>The Hex Viewer's <strong>Send to LSB/EXIF</strong> button hands the same file to the Forensics panel without re-picking it.</li></ul>" },

{ id: "webplay", icon: "fa-globe", title: "Web Playbook: Headers, Cookies, Parameters & JWT",

content: "<p>For web challenges the attack surface is rarely a single point. inspect it in layers:</p><ul>" +

"<li><strong>Response first:</strong> status, security headers, Set-Cookie (Secure/HttpOnly/SameSite), HTML comments, and source maps in Fetch.</li>" +

"<li><strong>Parameters:</strong> map every parameter from URL & forms; note which reflect, which reach a database query, and which hit a file path.</li>" +

"<li><strong>Context decides the payload:</strong> inside a script tag, an attribute, a URL, a filename, and plain text are different contexts. Payload Forge groups them per context.</li>" +

"<li><strong>Auth/JWT:</strong> decode the token. alg=none, weak secrets (try the Hash Cracker), and kid/jku pointing at external files/URLs are classic paths.</li>" +

"<li><strong>Upload/download:</strong> check double extensions, traversal shapes, and whether attachments are fetched from manipulable paths.</li>" +

"<li><strong>One variable at a time:</strong> change a single thing per Repeater request and Diff the responses before concluding. never spam the server.</li></ul>" },

{ id: "cryptoplay", icon: "fa-lock", title: "Crypto Playbook: Decode, XOR & Weak Keys",

content: "<p>Separate three things before touching any tool: encoding reverses without a key, encryption needs one, hashes are one-way.</p><ul>" +

"<li><strong>Encoding:</strong> Smart Decode tries layered base64/hex/URL/ROT; the encoder suite reverses it when you already know the scheme.</li>" +

"<li><strong>XOR:</strong> single byte. try all 256 keys and keep the one yielding readable text; multi-byte. find the key length from repeating patterns.</li>" +

"<li><strong>Caesar/ROT:</strong> try all 25 shifts and score by letter frequency; Vigenère needs a key-length hint from the challenge text.</li>" +

"<li><strong>Small RSA:</strong> factoring a small n, tiny e, and common-modulus shapes are the classic basic-CTF doors.</li>" +

"<li><strong>Hash is not encryption:</strong> hashes are guessed (Hash Cracker + wordlist mutations) or found from context, never decrypted.</li></ul>" },

{ id: "forplay", icon: "fa-magnifying-glass", title: "Forensics Playbook: Files, Metadata & Digital Traces",

content: "<p>Forensics is care work: examine evidence without altering it.</p><ul>" +

"<li><strong>True type first:</strong> magic bytes in the Hex Viewer are more honest than the file extension.</li>" +

"<li><strong>Metadata:</strong> EXIF gives camera, timestamps, and GPS; cross-check file times against the challenge chat/log story.</li>" +

"<li><strong>Strings:</strong> filter ASCII/UTF-16 runs at a chosen minimum length. URLs, paths, and hidden notes often surface here.</li>" +

"<li><strong>Nested archives:</strong> note the layer count, extract one layer at a time into fresh files, never overwrite originals.</li>" +

"<li><strong>LSB/stego:</strong> only after visual and metadata checks come up clean; turn GPS coordinates into a map link for location context.</li>" +

"<li><strong>Chain of evidence:</strong> record the original file hash and your steps in the challenge notes before concluding.</li></ul>" },

{ id: "revplay", icon: "fa-bug", title: "Reverse & Pwn Playbook: from Strings to Entry Points",

content: "<p>The browser tools here are light mappers. they complement your local lab, they do not replace a debugger.</p><ul>" +

"<li><strong>Identify:</strong> magic bytes, ELF/PE header architecture, and strings revealing known libraries and functions.</li>" +

"<li><strong>Map symbols:</strong> function names and error strings in Strings usually point at key checks or hidden menus.</li>" +

"<li><strong>Find the input:</strong> note exactly what format the program expects (number, fixed string, menu choice) on the Board before touching any exploit.</li>" +

"<li><strong>Basic pwn:</strong> identify protections from file metadata, safe input length, and offset patterns. real exploitation stays in your challenge/lab machine.</li>" +

"<li><strong>Key reversing:</strong> hunt the compare that decides right vs wrong and record the important constants you spot in hex.</li></ul>" },

{ id: "osintplay", icon: "fa-compass", title: "OSINT Playbook: Public Traces Hidden in Data",

content: "<p>OSINT on this offline network means mining evidence already present in pages, files, and metadata.</p><ul>" +

"<li><strong>Domain/IP:</strong> Fetch Web shows server headers and the redirect chain. record exactly what the response proves.</li>" +

"<li><strong>Usernames & links:</strong> harvest them from HTML comments, source maps, and page text before concluding an identity.</li>" +

"<li><strong>EXIF location:</strong> GPS in challenge images is a location clue. copy the decimal coordinates into your notes.</li>" +

"<li><strong>Ordered timestamps</strong> in metadata and chat help build a timeline; separate facts from guesses in your notes.</li>" +

"<li><strong>Sources first, conclusions last:</strong> every OSINT claim should point at evidence a teammate can reopen.</li></ul>" },

{ id: "miscplay", icon: "fa-lightbulb", title: "Misc Playbook: Chained Encodings & Data Puzzles",

content: "<p>Misc challenges usually chain the tools you already have. in the right order.</p><ul>" +

"<li><strong>Encoding chains:</strong> Smart Decode handles mixed layers; when it stalls, copy its last output and paste it again as the next input.</li>" +

"<li><strong>QR/barcodes in images:</strong> inspect the file in the Hex Viewer and EXIF first. data often hides in metadata, not the picture.</li>" +

"<li><strong>Esolangs & Morse:</strong> the encoder suite covers Morse/Bacon/Polybius/DNA; for other esolangs, copy the text into notes and work it offline.</li>" +

"<li><strong>Clean vs dirty data:</strong> for big-data challenges, filter with Regex/Diff before reading everything.</li>" +

"<li><strong>Format traps:</strong> tell visible text apart from real bytes in the Hex Viewer (double spaces, invisible characters).</li></ul>" },

{ id: "window", icon: "fa-table-columns", title: "Windows, Taskbar & Virtual Desktops",

content: "<p>Timer, Fetch Web, Tools, LAN Map, and this Guide open as <strong>floating windows</strong>. chat stays usable behind them.</p><ul>" +

"<li><strong>Move</strong>: drag the title bar, or <code>Alt</code>+drag anywhere on the window. <strong>Resize</strong>: pull the bottom-right corner, or <code>Alt+Shift</code>+drag. <strong>Snap</strong>: drag to a screen edge. a ghost previews the target area before you release.</li>" +

"<li><strong>Double-click the title bar</strong> maximises/restores. The <strong>pin</strong> button keeps a window on top; <strong>minus</strong> minimises; <strong>×</strong> closes with animation.</li>" +

"<li>The <strong>pill taskbar</strong> at the bottom: chips magnify like a Dock near your cursor. Click a chip to focus/restore, click the active chip to minimise, the chip <strong>×</strong> deletes that window. The Timer chip stays while the contest timer runs.</li>" +

"<li><strong>Virtual desktops 1·2·3</strong> live on the pill's left segment: each window belongs to one desktop, switching plays a slidefade animation; <code>Alt+1/2/3</code> switches fast, every window remembers its place.</li><li>Switching desktops never closes windows. they keep running on their own desktop; click its segment or chip.</li><li>Modal dialogs (Decode, Palette, Leaderboard, Name) always sit above floating windows.</li><li>A lost window is always one chip-click away on the pill taskbar. clicking its chip brings it back to front.</li></ul>" },

{ id: "layout", icon: "fa-eye", title: "Layout, Focus Chat & Scratchpad",

content: "<p>Three ways to arrange the main screen, all animated Hyprland-style.</p><ul>" +

"<li>The <strong>layout button</strong> in the Chat/Board headers (desktop) cycles <strong>Split</strong> ⇄ full Chat ⇄ full Board. Panels FLIP smoothly, and gaps vanish in single-panel modes (<em>smart gaps</em>).</li>" +

"<li>On phones the layout maps to the Chat/Board tabs. swipe left/right on a panel header to switch.</li>" +

"<li><strong>Focus chat mode</strong>: the eye icon in the chat header, <code>Alt+F</code> to toggle, <code>Esc</code> to exit. All other UI bounces away and only the enlarged chat remains.</li>" +

"<li><strong>Tools scratchpad</strong>: clicking the Tools button while Tools is active (or <code>Alt+T</code>) hides Tools to the bottom of the screen and brings it back in a blink.</li><li>Your last layout mode is remembered per device and restored on reload.</li><li>Focus chat mode also hides the pill taskbar. your window chips return when you exit focus.</li><li>The same layout button lives in both the Chat and Board headers; both control the same mode.</li></ul>" },

{ id: "sentuh", icon: "fa-compass", title: "Touch & Gestures (Phones)",

content: "<p>On touch screens every window can still be moved. taskbar magnification is mouse-only by design.</p><ul>" +

"<li>Drag a window by its title bar with one finger; double-tap the title bar to maximise/restore.</li>" +

"<li>Swipe left/right on a panel header to switch between the Chat/Board tabs.</li>" +

"<li>Pill taskbar chips: tap to focus/restore, tap <strong>×</strong> to delete that window.</li>" +

"<li>The bottom area respects safe areas (notch/gesture bar), so the pill taskbar is never hidden under the gesture bar.</li>" +

"<li>Exit focus chat on a phone with the same eye icon (there is no Esc key).</li></ul>" },

{ id: "cepat", icon: "fa-lightbulb", title: "Smart Paste, LAN Map & Shortcuts",

content: "<p>Quick actions without manually opening Tools.</p><ul>" +

"<li><strong>Smart Paste</strong>: paste a flag/hash/JWT/URL/base64/hex into chat or the flag input. a popup offers fill-flag-form, find-on-board, open the Hash/JWT tab, open Fetch, or Smart Decode.</li>" +

"<li><strong>LAN Map</strong>: click the ONLINE number in the ops bar to see every connected team device (host in the middle, pulsing nodes for recently active). from live connections only, never a scan.</li>" +

"<li><strong>Shortcuts</strong>: <code>Ctrl+K</code> quick search · <code>Ctrl+P</code> Payloads · <code>Ctrl+E</code> Repeater · <code>Ctrl+Shift+F</code> Regex · <code>Ctrl+Shift+J</code> JWT · <code>Ctrl+Shift+H</code> Hash · <code>Ctrl+Shift+D</code> Diff · <code>Ctrl+Shift+C</code> Crypto · <code>Ctrl+Shift+Y</code> Forensics · <code>Alt+P</code> Pwn/Rev · <code>Alt+W</code> Bug Hunter · <code>Alt+D</code> Decode · <code>Alt+F</code> focus chat · <code>Alt+T</code> Tools scratchpad · <code>Alt+1/2/3</code> virtual desktops · <code>Alt+G</code> this guide · <code>Esc</code> closes the topmost window.</li><li>Smart Paste only reads text you actually paste. it never reads the clipboard before a paste.</li><li>The Smart Paste popup closes with Esc or a click outside it.</li><li>Ctrl/Alt shortcuts keep working while you type. but your typing focus is never silently stolen (stay-focused).</li></ul>" },

{ id: "offline", icon: "fa-lock", title: "Offline, Data & Help",

content: "<p>FLAGME runs 100% offline on one local network.</p><ul>" +

"<li>All UI, icons, payloads, and wordlists are embedded in a single file. no CDN or webfonts. The internet is only touched by Fetch/Repeater/EXIF-URL toward targets <strong>you</strong> enter.</li>" +

"<li>Data (chat, flags, fetch, timer, custom payloads) is stored in the host's data folder and backed up periodically.</li>" +

"<li><strong>Wrong code?</strong> Check the code printed in the server banner on the host laptop.</li>" +

"<li><strong>Offline banner?</strong> Make sure the host runs the server and every device is on the same Wi-Fi.</li>" +

"<li><strong>Missing window?</strong> Click its chip on the pill taskbar (or switch desktops with <code>Alt+1/2/3</code>) to bring it back.</li><li>Periodic chat & flag backups are kept in a cadangan/ folder inside the host data folder.</li><li>Clearing browser cache never deletes team data. the host laptop is always the source of truth.</li></ul>" },

{ id: "keamanan", icon: "fa-lock", title: "LAN Security & Etiquette",

content: "<p>This team room is only as safe as the code you hold.</p><ul>" +

"<li>The team code is a room password: never share it outside the team or paste it into public chats.</li>" +

"<li>Share the address only over the contest network (the same Wi-Fi). the server is designed for LAN, not the internet.</li>" +

"<li>Fetch & Repeater are only for organiser-approved challenge targets; the app never fires payloads automatically.</li>" +

"<li>There is no telemetry: the only outbound traffic is to targets you type yourself.</li>" +

"<li>If the code may have leaked, ask the host to change it and restart the server. stored data survives.</li></ul>" },

{ id: "faq", icon: "fa-lightbulb", title: "FAQ & Troubleshooting",

content: "<p>The most common hiccups and how to fix them.</p><ul>" +

"<li><strong>Code rejected?</strong> Re-type it exactly as printed in the server banner on the host laptop (uppercase).</li>" +

"<li><strong>Offline banner keeps showing?</strong> Make sure the host runs the server and every device is on the same Wi-Fi; its address is http://host-IP:8000.</li>" +

"<li><strong>A window is missing?</strong> Click its chip on the pill taskbar, or switch desktops with Alt+1/2/3 then click that window chip.</li>" +

"<li><strong>Fetch fails?</strong> Check the target address & port, and that the target is reachable from the host laptop (not from your phone).</li>" +

"<li><strong>Labels did not switch language?</strong> Reload the page after switching language so every label follows.</li>" +

"<li><strong>No Timer chip on the pill?</strong> The pill Timer chip only shows while a timer runs. set one from the Timer button in the top bar.</li></ul>" }

]

};

function language() {

try { return localStorage.getItem("language") === "en" ? "en" : "id"; } catch (e) { return "id"; }

}

function textUi(k) {

var dictionary = {

search: { id: "Cari topik", en: "Search topics" },

searchPh: { id: "mis. fetch, hex, pin…", en: "e.g. fetch, hex, pin…" },

download: { id: "Unduh .md", en: "Download .md" },

tour: { id: "Mulai tur", en: "Start tour" }

};

return dictionary[k][language()];

}

function refreshLanguage() {

var dlg = el("dlgGuide");

if (!dlg) return;

var h2 = dlg.querySelector("h2");

if (h2) h2.textContent = language() === "en" ? "Guide" : "Panduan";

var searchQuery = el("guideSearch");

if (searchQuery) {

searchQuery.placeholder = textUi("searchPh");

var lab = searchQuery.closest(".field") ? searchQuery.closest(".field").querySelector("label") : null;

if (lab) lab.textContent = textUi("search");

}

var ut = el("guideUnduhTeks");

if (ut) ut.textContent = textUi("download");

var utTur = el("guideTurTeks");

if (utTur) utTur.textContent = textUi("tour");

renderNav(searchQuery ? searchQuery.value : "");

renderContent(activeTopic);

}

function list() { return TOPIK[language()]; }

function el(id) { return document.getElementById(id); }

var activeTopic = null;

try { activeTopic = localStorage.getItem("guideTopic"); } catch (e) {}

function makeDialog() {

if (el("dlgGuide")) return;

var dlg = document.createElement("dialog");

dlg.id = "dlgGuide";

dlg.style.width = "min(880px,calc(100vw - 16px))";

dlg.innerHTML =

'<div class="dialog-content">' +

"<h2>Panduan</h2>" +

'<div class="guide-top">' +

'<div class="field guide-search"><label for="guideCari">Cari topik</label><input id="guideSearch" type="text" placeholder="mis. fetch, hex, pin…" autocomplete="off"></div>' +

'<div class="guide-download-row"><button id="guideTurBtn" class="btn-small btn-lime" type="button"><i class="fa-solid fa-compass" aria-hidden="true"></i><span id="guideTurTeks">Mulai tur</span></button><button id="guideUnduh" class="btn-small" type="button"><i class="fa-solid fa-download" aria-hidden="true"></i><span id="guideUnduhTeks">Unduh .md</span></button></div>' +

"</div>" +

'<div class="guide-skeleton">' +

'<nav class="guide-nav" id="guideNav" aria-label="Topik panduan"></nav>' +

'<article class="guide-content" id="guideKonten"></article>' +

"</div>" +

"</div>";

document.body.appendChild(dlg);

}

function renderNav(filter) {

var nav = el("guideNav");

if (!nav) return;

nav.innerHTML = "";

var q = (filter || "").toLowerCase();

list().forEach(function (topik) {

var matches = !q || topik.title.toLowerCase().includes(q) ||

topik.content.replace(/<[^>]+>/g, " ").toLowerCase().includes(q);

if (!matches) return;

var b = document.createElement("button");

b.type = "button";

b.className = "guide-topic" + (topik.id === activeTopic ? " active" : "");

b.setAttribute("data-topik", topik.id);

b.innerHTML = '<i class="fa-solid ' + topik.icon + '" aria-hidden="true"></i><span></span>';

b.querySelector("span").textContent = topik.title;

b.addEventListener("click", function () { renderContent(topik.id); });

nav.appendChild(b);

});

}

function renderContent(id) {

var topik = list().find(function (t) { return t.id === id; }) || list()[0];

if (!topik) return;

activeTopic = topik.id;

try { localStorage.setItem("guideTopic", topik.id); } catch (e) {}

var contentEl = el("guideKonten");

if (contentEl) {

contentEl.scrollTop = 0;

contentEl.innerHTML = "<h3>" + topik.title + "</h3>" + topik.content;

contentEl.classList.remove("anim");

void contentEl.offsetWidth;

contentEl.classList.add("anim");

}

var nav = el("guideNav");

if (nav) {

Array.from(nav.querySelectorAll(".guide-topic")).forEach(function (b) {

b.classList.toggle("active", b.getAttribute("data-topic") === topik.id);

});

}

}

function markdown() {

var rowEl = ["# Panduan FLAGME", ""];

list().forEach(function (topik) {

rowEl.push("## " + topik.title, "");

var tmp = document.createElement("div");

tmp.innerHTML = topik.content;

Array.from(tmp.childNodes).forEach(function (n) {

if (n.nodeType === 3) {

var t = n.textContent.trim();

if (t) rowEl.push(t, "");

} else if (n.tagName === "P") {

rowEl.push(n.textContent.trim(), "");

} else if (n.tagName === "UL") {

Array.from(n.querySelectorAll("li")).forEach(function (li) {

rowEl.push("- " + li.textContent.trim());

});

rowEl.push("");

}

});

});

return rowEl.join("\n");

}

function init() {

makeDialog();

if (activeTopic && !list().some(function (t) { return t.id === activeTopic; })) activeTopic = null;

refreshLanguage();

var searchQuery = el("guideSearch");

if (searchQuery) {

searchQuery.addEventListener("input", function () { renderNav(searchQuery.value); });

}

var unduh = el("guideUnduh");

if (unduh) {

unduh.addEventListener("click", function () {

var blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });

var a = document.createElement("a");

a.href = URL.createObjectURL(blob);

a.download = "panduan-flagme.md";

document.body.appendChild(a);

a.click();

a.remove();

setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);

});

}

var btn = el("guideButton");

if (btn) btn.addEventListener("click", function () {

if (window.openWindow) window.openWindow("dlgGuide");

});

var tb = el("languageButton");

if (tb) tb.addEventListener("click", function () { setTimeout(refreshLanguage, 80); });

document.addEventListener("keydown", function (e) {

if (!e.altKey || !e.key || e.key.toLowerCase() !== "g") return;

var adaModal = false;

document.querySelectorAll("dialog").forEach(function (d) {

try { if (d.matches(":modal")) adaModal = true; } catch (err) {}

});

if (adaModal || document.body.classList.contains("focus-chat")) return;

e.preventDefault();

if (window.openWindow) window.openWindow("dlgGuide");

});

}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);

else init();

})();
