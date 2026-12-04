// =========================================================================
// KONFIGURASI SUPABASE (Isi dengan URL & Anon Key Proyek Supabase Anda)
// =========================================================================
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

const isSupabaseConfigured =
  SUPABASE_URL !== 'https://YOUR_PROJECT_ID.supabase.co' && SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY';

const supabaseClient = isSupabaseConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// =========================================================================
// STATE & DATA SIMULASI AWAL (FALLBACK LOCALSTORAGE)
// =========================================================================
let currentUser = null; // { name, role: 'super_admin' | 'guru', kelas: 1..6 | null }
let currentTab = 'dashboard';

const DEFAULT_DB = {
  kepala_sekolah: {
    nama_lengkap: 'Drs. H. Ahmad Fauzi, M.Pd.',
    nip: '19680512 199403 1 008',
    pangkat_golongan: 'Pembina Tk. I / IV.b',
    periode_menjabat: '2024 - 2028',
    no_hp: '0812-3456-7890'
  },
  guru: [
    { id: 'g1', nama_lengkap: 'Siti Aminah, S.Pd.', nip_nuptk: '198501012010012011', jabatan: 'Wali Kelas 1', status_kepegawaian: 'PNS', email_login: 'guru1@sd.sch.id', kelas_ampu: 1, no_hp: '081311112222' },
    { id: 'g2', nama_lengkap: 'Budi Santoso, S.Pd.', nip_nuptk: '198704122014021003', jabatan: 'Wali Kelas 2', status_kepegawaian: 'PNS', email_login: 'guru2@sd.sch.id', kelas_ampu: 2, no_hp: '081311113333' },
    { id: 'g3', nama_lengkap: 'Rina Marlina, S.Pd.', nip_nuptk: '199008172019032009', jabatan: 'Wali Kelas 3', status_kepegawaian: 'PPPK', email_login: 'guru3@sd.sch.id', kelas_ampu: 3, no_hp: '081311114444' },
    { id: 'g4', nama_lengkap: 'Dedi Kurniawan, S.Pd.', nip_nuptk: '199102202020121005', jabatan: 'Wali Kelas 4', status_kepegawaian: 'PPPK', email_login: 'guru4@sd.sch.id', kelas_ampu: 4, no_hp: '081311115555' },
    { id: 'g5', nama_lengkap: 'Dewi Lestari, S.Pd.SD', nip_nuptk: '198611052011012014', jabatan: 'Wali Kelas 5', status_kepegawaian: 'PNS', email_login: 'guru5@sd.sch.id', kelas_ampu: 5, no_hp: '081311116666' },
    { id: 'g6', nama_lengkap: 'Novi Susanto, S.Pd.SD', nip_nuptk: '198809152015021002', jabatan: 'Wali Kelas 6', status_kepegawaian: 'PNS', email_login: 'guru6@sd.sch.id', kelas_ampu: 6, no_hp: '081311117777' }
  ],
  siswa: [
    { id: 's1', nis: '1001', nisn: '0181234501', nama_lengkap: 'Alya Putri Ramadhani', jenis_kelamin: 'P', kelas: 1, nama_wali: 'Hendra Wijaya', alamat: 'Dusun Krajan RT 01', status_aktif: true },
    { id: 's2', nis: '1002', nisn: '0171234502', nama_lengkap: 'Bagas Pratama', jenis_kelamin: 'L', kelas: 2, nama_wali: 'Supriyadi', alamat: 'Dusun Melati RT 02', status_aktif: true },
    { id: 's3', nis: '1003', nisn: '0161234503', nama_lengkap: 'Citra Kirana', jenis_kelamin: 'P', kelas: 3, nama_wali: 'Slamet Widodo', alamat: 'Dusun Mawar RT 03', status_aktif: true },
    { id: 's4', nis: '1004', nisn: '0151234504', nama_lengkap: 'Dimas Saputra', jenis_kelamin: 'L', kelas: 4, nama_wali: 'Joko Susilo', alamat: 'Dusun Kenanga RT 01', status_aktif: true },
    { id: 's5', nis: '1005', nisn: '0141234505', nama_lengkap: 'Erlangga Putra', jenis_kelamin: 'L', kelas: 5, nama_wali: 'Bambang Pamungkas', alamat: 'Dusun Anggrek RT 04', status_aktif: true },
    { id: 's6', nis: '1006', nisn: '0131234506', nama_lengkap: 'Fadhilah Khairunnisa', jenis_kelamin: 'P', kelas: 6, nama_wali: 'Agus Salim', alamat: 'Dusun Gadung RT 01', status_aktif: true },
    { id: 's7', nis: '1007', nisn: '0131234507', nama_lengkap: 'Galih Permana', jenis_kelamin: 'L', kelas: 6, nama_wali: 'Suryanto', alamat: 'Dusun Gadung RT 02', status_aktif: true }
  ],
  komite_sekolah: [
    { id: 'k1', nama_pengurus: 'H. Sutrisno, S.E.', jabatan_komite: 'Ketua Komite', unsur_perwakilan: 'Tokoh Masyarakat', no_hp: '081299990001', masa_bakti: '2024 - 2027' },
    { id: 'k2', nama_pengurus: 'Ir. Wahyu Hidayat', jabatan_komite: 'Sekretaris', unsur_perwakilan: 'Orang Tua Siswa', no_hp: '081299990002', masa_bakti: '2024 - 2027' },
    { id: 'k3', nama_pengurus: 'Hj. Sri Rahayu', jabatan_komite: 'Bendahara', unsur_perwakilan: 'Orang Tua Siswa', no_hp: '081299990003', masa_bakti: '2024 - 2027' }
  ],
  pekerjaan_ks: [
    { id: 'pks1', kategori: 'SK Pembagian Tugas', judul_kegiatan: 'SK Pembagian Tugas Mengajar Semester Genap', nomor_dokumen: '421.2/015/SD/2026', tanggal: '2026-01-05', keterangan: 'Penetapan wali kelas 1-6 dan guru mapel', link_dokumen: 'https://drive.google.com', status: 'Terlaksana' },
    { id: 'pks2', kategori: 'Rapat Komite', judul_kegiatan: 'Rapat Pleno Komite & Pengesahan RKAS', nomor_dokumen: '421.2/022/SD/2026', tanggal: '2026-02-10', keterangan: 'Persetujuan program peningkatan mutu literasi', link_dokumen: 'https://drive.google.com', status: 'Terlaksana' }
  ],
  supervisi_guru: [
    { id: 'sup1', nama_guru: 'Novi Susanto, S.Pd.SD', kelas: 6, tanggal_supervisi: '2026-11-12', skor_perencanaan: 92, skor_pelaksanaan: 90, skor_penilaian: 88, catatan_temuan: 'Modul ajar berbasis Kurikulum Merdeka sudah lengkap dan interaktif.', rekomendasi: 'Pertahankan pemanfaatan media digital di kelas.', status: 'Sudah Disupervisi' }
  ],
  presensi_siswa: [],
  perangkat_pembelajaran: [
    { id: 'pp1', guru_nama: 'Novi Susanto, S.Pd.SD', kelas: 6, jenis_dokumen: 'Modul Ajar', mata_pelajaran: 'Matematika', semester_ta: 'Genap 2026/2027', link_drive: 'https://drive.google.com', status_verifikasi: 'Sudah Diperiksa', catatan_ks: 'Sangat baik, sesuai CP terbaru.' },
    { id: 'pp2', guru_nama: 'Dewi Lestari, S.Pd.SD', kelas: 5, jenis_dokumen: 'ATP & Prota', mata_pelajaran: 'IPAS', semester_ta: 'Genap 2026/2027', link_drive: 'https://drive.google.com', status_verifikasi: 'Menunggu Pemeriksaan', catatan_ks: '-' }
  ],
  nilai_siswa: [
    { id: 'n1', siswa_id: 's6', kelas: 6, mata_pelajaran: 'Matematika', semester: 'Genap', tp1: 85, tp2: 88, tp3: 90, sumatif_lm: 86, sas: 89 },
    { id: 'n2', siswa_id: 's7', kelas: 6, mata_pelajaran: 'Matematika', semester: 'Genap', tp1: 80, tp2: 82, tp3: 84, sumatif_lm: 81, sas: 85 }
  ]
};

function getDB() {
  const saved = localStorage.getItem('smart_school_sd_db');
  if (!saved) {
    localStorage.setItem('smart_school_sd_db', JSON.stringify(DEFAULT_DB));
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  return JSON.parse(saved);
}

function saveDB(db) {
  localStorage.setItem('smart_school_sd_db', JSON.stringify(db));
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// =========================================================================
// AUTENTIKASI (SUPABASE LIVE & MODE SIMULASI)
// =========================================================================
document.getElementById('supabase-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!isSupabaseConfigured) {
    alert('Kunci API Supabase belum diisi di app.js. Gunakan tombol Simulasi Cepat di bawah atau isi SUPABASE_URL & SUPABASE_ANON_KEY terlebih dahulu.');
    return;
  }
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    alert('Login gagal: ' + error.message);
    return;
  }

  const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', data.user.id).single();
  if (profile) {
    startSession({
      name: profile.nama_lengkap,
      role: profile.role,
      kelas: profile.kelas_ampu,
      mode: 'Supabase Live'
    });
  }
});

function loginDemo(role, kelas) {
  const db = getDB();
  if (role === 'super_admin') {
    startSession({
      name: db.kepala_sekolah.nama_lengkap,
      role: 'super_admin',
      kelas: null,
      mode: 'Mode Simulasi'
    });
  } else {
    const guruObj = db.guru.find(g => g.kelas_ampu === kelas);
    startSession({
      name: guruObj ? guruObj.nama_lengkap : `Guru Kelas ${kelas}`,
      role: 'guru',
      kelas: kelas,
      mode: 'Mode Simulasi'
    });
  }
}

function startSession(user) {
  currentUser = user;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('mode-badge').textContent = user.mode;
  document.getElementById('user-name-display').textContent = user.name;
  document.getElementById('user-role-display').textContent =
    user.role === 'super_admin' ? 'Super Admin (Kepala Sekolah)' : `Admin Guru — Wali Kelas ${user.kelas}`;

  renderSidebar();
  navigate('dashboard');
}

function logout() {
  currentUser = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

// =========================================================================
// NAVIGASI SIDEBAR SESUAI PERAN (RBAC)
// =========================================================================
function renderSidebar() {
  const menuEl = document.getElementById('sidebar-menu');
  const menus = currentUser.role === 'super_admin'
    ? [
        { id: 'dashboard', label: 'Dashboard Sekolah', icon: 'layout-dashboard' },
        { id: 'master_data', label: 'Data Master Sekolah', icon: 'database' },
        { id: 'pekerjaan_ks', label: 'Pekerjaan Kepala Sekolah', icon: 'briefcase' },
        { id: 'supervisi_guru', label: 'Supervisi Guru', icon: 'clipboard-check' },
        { id: 'monitoring_guru', label: 'Monitoring Pekerjaan Guru', icon: 'eye' }
      ]
    : [
        { id: 'dashboard', label: `Dashboard Kelas ${currentUser.kelas}`, icon: 'layout-dashboard' },
        { id: 'siswa_kelas', label: `Data Siswa Kelas ${currentUser.kelas}`, icon: 'users' },
        { id: 'presensi_kelas', label: 'Presensi Harian & Rekap', icon: 'calendar-check' },
        { id: 'perangkat_kelas', label: 'Perangkat Pembelajaran', icon: 'folder-git-2' },
        { id: 'nilai_kelas', label: 'Daftar Nilai Siswa', icon: 'award' }
      ];

  menuEl.innerHTML = menus.map(m => `
    <button onclick="navigate('${m.id}')" id="nav-${m.id}"
      class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition hover:bg-slate-800 hover:text-white">
      <i data-lucide="${m.icon}" class="w-4 h-4 shrink-0"></i>
      <span class="font-medium">${m.label}</span>
    </button>
  `).join('');
  lucide.createIcons();
}

function navigate(tabId) {
  currentTab = tabId;
  document.querySelectorAll('#sidebar-menu button').forEach(b => b.classList.remove('tab-active'));
  const activeBtn = document.getElementById(`nav-${tabId}`);
  if (activeBtn) activeBtn.classList.add('tab-active');

  const titles = {
    dashboard: ['Dashboard Utama', 'Ringkasan statistik dan aktivitas terkini'],
    master_data: ['Data Master Sekolah', 'Kelola profil Kepala Sekolah, Guru, Siswa (Kelas 1–6), dan Komite Sekolah'],
    pekerjaan_ks: ['Pekerjaan & Administrasi Kepala Sekolah', 'Program kerja, SK pembagian tugas, dan agenda komite'],
    supervisi_guru: ['Supervisi Akademik Guru', 'Instrumen penilaian perencanaan, pelaksanaan, dan asesmen guru'],
    monitoring_guru: ['Monitoring Pekerjaan Guru', 'Pantau data siswa, presensi, tautan Drive perangkat ajar, dan nilai per kelas'],
    siswa_kelas: [`Manajemen Siswa Kelas ${currentUser.kelas}`, 'Tambah, ubah, dan kelola biodata siswa khusus kelas ampuan Anda'],
    presensi_kelas: [`Presensi Siswa Kelas ${currentUser.kelas}`, 'Pencatatan kehadiran harian (H/S/I/A) dan rekapitulasi'],
    perangkat_kelas: [`Perangkat Pembelajaran Kelas ${currentUser.kelas}`, 'Unggah tautan Google Drive Modul Ajar, ATP, Prota, dan Promes'],
    nilai_kelas: [`Daftar Nilai Kurikulum Merdeka — Kelas ${currentUser.kelas}`, 'Input nilai Formatif (TP), Sumatif, dan SAS dengan kalkulasi Nilai Akhir otomatis']
  };

  document.getElementById('page-title').textContent = titles[tabId][0];
  document.getElementById('page-subtitle').textContent = titles[tabId][1];

  const container = document.getElementById('main-content');
  if (tabId === 'dashboard') renderDashboard(container);
  else if (tabId === 'master_data') renderMasterData(container);
  else if (tabId === 'pekerjaan_ks') renderPekerjaanKS(container);
  else if (tabId === 'supervisi_guru') renderSupervisiGuru(container);
  else if (tabId === 'monitoring_guru') renderMonitoringGuru(container);
  else if (tabId === 'siswa_kelas') renderSiswaKelas(container, currentUser.kelas);
  else if (tabId === 'presensi_kelas') renderPresensiKelas(container, currentUser.kelas);
  else if (tabId === 'perangkat_kelas') renderPerangkatKelas(container, currentUser.kelas);
  else if (tabId === 'nilai_kelas') renderNilaiKelas(container, currentUser.kelas);

  lucide.createIcons();
}

// =========================================================================
// 1. DASHBOARD
// =========================================================================
function renderDashboard(el) {
  const db = getDB();
  if (currentUser.role === 'super_admin') {
    const perKelas = [1, 2, 3, 4, 5, 6].map(k => ({
      kelas: k,
      jumlah: db.siswa.filter(s => s.kelas === k).length
    }));

    el.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Siswa (Kelas 1–6)</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${db.siswa.length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Guru & Wali Kelas</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${db.guru.length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat Ajar Terunggah</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${db.perangkat_pembelajaran.length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Guru Disupervisi</p>
          <p class="text-3xl font-bold text-amber-600 mt-2">${db.supervisi_guru.length} / ${db.guru.length}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 class="text-sm font-bold text-slate-800 mb-4">Sebaran Jumlah Siswa Per Kelas</h3>
        <div class="grid grid-cols-2 md:grid-cols-6 gap-3">
          ${perKelas.map(item => `
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
              <span class="text-xs font-semibold text-slate-500">KELAS ${item.kelas}</span>
              <p class="text-2xl font-bold text-slate-800 mt-1">${item.jumlah}</p>
              <span class="text-[11px] text-emerald-600">Siswa Aktif</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    const k = currentUser.kelas;
    const siswaK = db.siswa.filter(s => s.kelas === k);
    const perangkatK = db.perangkat_pembelajaran.filter(p => p.kelas === k);
    const nilaiK = db.nilai_siswa.filter(n => n.kelas === k);

    el.innerHTML = `
      <div class="bg-emerald-900 text-white p-6 rounded-2xl shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="text-xs uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full font-semibold">Akses Terkunci: Khusus Kelas ${k}</span>
          <h2 class="text-xl font-bold mt-2">Selamat Datang, ${currentUser.name}</h2>
          <p class="text-xs text-emerald-100 mt-1">Anda dapat mengelola biodata siswa, presensi harian, link Google Drive perangkat ajar, dan daftar nilai untuk Kelas ${k}.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Siswa Kelas ${k}</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${siswaK.length} Siswa</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat Ajar (Drive)</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${perangkatK.length} Dokumen</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Data Nilai Terinput</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${nilaiK.length} Entri</p>
        </div>
      </div>
    `;
  }
}

// =========================================================================
// 2. DATA MASTER (SUPER ADMIN: KS, GURU, SISWA, KOMITE)
// =========================================================================
function renderMasterData(el) {
  const db = getDB();
  el.innerHTML = `
    <!-- PROFIL KEPALA SEKOLAH -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
        <i data-lucide="user-check" class="w-5 h-5 text-emerald-600"></i> Data Kepala Sekolah
      </h3>
      <form onsubmit="updateKS(event)" class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="text-xs font-semibold text-slate-600">Nama Lengkap & Gelar</label>
          <input id="ks-nama" value="${db.kepala_sekolah.nama_lengkap}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" required />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">NIP</label>
          <input id="ks-nip" value="${db.kepala_sekolah.nip}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Pangkat / Golongan</label>
          <input id="ks-pangkat" value="${db.kepala_sekolah.pangkat_golongan}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Periode Menjabat</label>
          <input id="ks-periode" value="${db.kepala_sekolah.periode_menjabat}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Nomor HP</label>
          <input id="ks-hp" value="${db.kepala_sekolah.no_hp}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div class="flex items-end">
          <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-semibold">Simpan Profil KS</button>
        </div>
      </form>
    </div>

    <!-- DATA GURU -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-base font-bold text-slate-800">Data Guru & Penugasan Kelas</h3>
      </div>
      <form onsubmit="addGuru(event)" class="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4 bg-slate-50 p-3 rounded-lg">
        <input id="g-nama" placeholder="Nama Guru & Gelar" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="g-nip" placeholder="NIP / NUPTK" class="px-3 py-2 border rounded-lg text-xs" />
        <input id="g-jabatan" placeholder="Jabatan (mis. Wali Kelas 4)" class="px-3 py-2 border rounded-lg text-xs" required />
        <select id="g-kelas" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Kelas Ampuan --</option>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}">Kelas ${k}</option>`).join('')}
        </select>
        <button type="submit" class="bg-slate-900 text-white rounded-lg text-xs font-semibold py-2">+ Tambah Guru</button>
      </form>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">Nama Guru</th>
              <th class="p-3">NIP/NUPTK</th>
              <th class="p-3">Jabatan</th>
              <th class="p-3">Kelas Ampu</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${db.guru.map(g => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${g.nama_lengkap}</td>
                <td class="p-3">${g.nip_nuptk || '-'}</td>
                <td class="p-3">${g.jabatan}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">Kelas ${g.kelas_ampu}</span></td>
                <td class="p-3 text-right">
                  <button onclick="deleteItem('guru', '${g.id}')" class="text-rose-600 hover:underline">Hapus</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- DATA KOMITE SEKOLAH -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Data Pengurus Komite Sekolah</h3>
      <form onsubmit="addKomite(event)" class="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4 bg-slate-50 p-3 rounded-lg">
        <input id="k-nama" placeholder="Nama Pengurus Komite" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="k-jabatan" placeholder="Jabatan (Ketua/Sekretaris)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="k-unsur" placeholder="Unsur Perwakilan" class="px-3 py-2 border rounded-lg text-xs" />
        <input id="k-hp" placeholder="No. HP" class="px-3 py-2 border rounded-lg text-xs" />
        <button type="submit" class="bg-slate-900 text-white rounded-lg text-xs font-semibold py-2">+ Tambah Komite</button>
      </form>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">Nama Pengurus</th>
              <th class="p-3">Jabatan</th>
              <th class="p-3">Unsur Perwakilan</th>
              <th class="p-3">No. HP</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${db.komite_sekolah.map(k => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${k.nama_pengurus}</td>
                <td class="p-3">${k.jabatan_komite}</td>
                <td class="p-3">${k.unsur_perwakilan || '-'}</td>
                <td class="p-3">${k.no_hp || '-'}</td>
                <td class="p-3 text-right">
                  <button onclick="deleteItem('komite_sekolah', '${k.id}')" class="text-rose-600 hover:underline">Hapus</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- DATA SELURUH SISWA (KELAS 1-6) -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Data Induk Seluruh Siswa (Kelas 1–6)</h3>
      <form onsubmit="addSiswa(event, null)" class="grid grid-cols-1 md:grid-cols-6 gap-2 mb-4 bg-slate-50 p-3 rounded-lg">
        <input id="s-nisn" placeholder="NISN" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="s-nama" placeholder="Nama Lengkap Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <select id="s-jk" class="px-3 py-2 border rounded-lg text-xs">
          <option value="L">Laki-laki (L)</option>
          <option value="P">Perempuan (P)</option>
        </select>
        <select id="s-kelas" class="px-3 py-2 border rounded-lg text-xs" required>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}">Kelas ${k}</option>`).join('')}
        </select>
        <input id="s-wali" placeholder="Nama Orang Tua/Wali" class="px-3 py-2 border rounded-lg text-xs" />
        <button type="submit" class="bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2">+ Tambah Siswa</button>
      </form>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">NISN</th>
              <th class="p-3">Nama Siswa</th>
              <th class="p-3">L/P</th>
              <th class="p-3">Kelas</th>
              <th class="p-3">Orang Tua/Wali</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${db.siswa.map(s => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3">${s.nisn}</td>
                <td class="p-3 font-semibold">${s.nama_lengkap}</td>
                <td class="p-3">${s.jenis_kelamin}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-slate-200 rounded font-semibold">Kelas ${s.kelas}</span></td>
                <td class="p-3">${s.nama_wali || '-'}</td>
                <td class="p-3 text-right">
                  <button onclick="deleteItem('siswa', '${s.id}')" class="text-rose-600 hover:underline">Hapus</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function updateKS(e) {
  e.preventDefault();
  const db = getDB();
  db.kepala_sekolah = {
    nama_lengkap: document.getElementById('ks-nama').value,
    nip: document.getElementById('ks-nip').value,
    pangkat_golongan: document.getElementById('ks-pangkat').value,
    periode_menjabat: document.getElementById('ks-periode').value,
    no_hp: document.getElementById('ks-hp').value
  };
  saveDB(db);
  showToast('Profil Kepala Sekolah diperbarui');
}

function addGuru(e) {
  e.preventDefault();
  const db = getDB();
  db.guru.push({
    id: 'g' + Date.now(),
    nama_lengkap: document.getElementById('g-nama').value,
    nip_nuptk: document.getElementById('g-nip').value,
    jabatan: document.getElementById('g-jabatan').value,
    kelas_ampu: parseInt(document.getElementById('g-kelas').value)
  });
  saveDB(db);
  showToast('Data guru ditambahkan');
  navigate('master_data');
}

function addKomite(e) {
  e.preventDefault();
  const db = getDB();
  db.komite_sekolah.push({
    id: 'k' + Date.now(),
    nama_pengurus: document.getElementById('k-nama').value,
    jabatan_komite: document.getElementById('k-jabatan').value,
    unsur_perwakilan: document.getElementById('k-unsur').value,
    no_hp: document.getElementById('k-hp').value
  });
  saveDB(db);
  showToast('Pengurus komite ditambahkan');
  navigate('master_data');
}

function deleteItem(collection, id) {
  const db = getDB();
  db[collection] = db[collection].filter(item => item.id !== id);
  saveDB(db);
  showToast('Data berhasil dihapus');
  navigate(currentTab);
}

// =========================================================================
// 3. PEKERJAAN KEPALA SEKOLAH (SUPER ADMIN)
// =========================================================================
function renderPekerjaanKS(el) {
  const db = getDB();
  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Tambah Agenda / Pekerjaan Manajerial Kepala Sekolah</h3>
      <form onsubmit="addPekerjaanKS(event)" class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pks-kat" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Program Kerja">Program Kerja Sekolah</option>
          <option value="SK Pembagian Tugas">SK Pembagian Tugas</option>
          <option value="Rapat Komite">Rapat Komite Sekolah</option>
          <option value="Evaluasi & Rapor Pendidikan">Evaluasi & Rapor Pendidikan</option>
        </select>
        <input id="pks-judul" placeholder="Judul Kegiatan / Dokumen" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="pks-nomor" placeholder="Nomor SK / Surat" class="px-3 py-2 border rounded-lg text-xs" />
        <input type="date" id="pks-tgl" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="pks-link" placeholder="Link Google Drive Arsip (opsional)" class="px-3 py-2 border rounded-lg text-xs" />
        <input id="pks-ket" placeholder="Catatan / Ringkasan Hasil" class="md:col-span-4 px-3 py-2 border rounded-lg text-xs" />
        <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">Simpan Agenda</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal</th>
            <th class="p-3">Kategori</th>
            <th class="p-3">Judul Kegiatan / SK</th>
            <th class="p-3">Nomor</th>
            <th class="p-3">Keterangan</th>
            <th class="p-3">Arsip</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${db.pekerjaan_ks.map(p => `
            <tr class="border-b hover:bg-slate-50">
              <td class="p-3">${p.tanggal}</td>
              <td class="p-3"><span class="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">${p.kategori}</span></td>
              <td class="p-3 font-semibold">${p.judul_kegiatan}</td>
              <td class="p-3">${p.nomor_dokumen || '-'}</td>
              <td class="p-3">${p.keterangan || '-'}</td>
              <td class="p-3">
                ${p.link_dokumen ? `<a href="${p.link_dokumen}" target="_blank" class="text-emerald-600 font-semibold underline">Buka Drive</a>` : '-'}
              </td>
              <td class="p-3 text-right">
                <button onclick="deleteItem('pekerjaan_ks', '${p.id}')" class="text-rose-600 hover:underline">Hapus</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addPekerjaanKS(e) {
  e.preventDefault();
  const db = getDB();
  db.pekerjaan_ks.unshift({
    id: 'pks' + Date.now(),
    kategori: document.getElementById('pks-kat').value,
    judul_kegiatan: document.getElementById('pks-judul').value,
    nomor_dokumen: document.getElementById('pks-nomor').value,
    tanggal: document.getElementById('pks-tgl').value,
    link_dokumen: document.getElementById('pks-link').value,
    keterangan: document.getElementById('pks-ket').value
  });
  saveDB(db);
  showToast('Pekerjaan Kepala Sekolah tersimpan');
  navigate('pekerjaan_ks');
}

// =========================================================================
// 4. SUPERVISI GURU (SUPER ADMIN)
// =========================================================================
function renderSupervisiGuru(el) {
  const db = getDB();
  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Input Hasil Supervisi Akademik Guru</h3>
      <form onsubmit="addSupervisi(event)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="sup-guru" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Guru yang Disupervisi --</option>
          ${db.guru.map(g => `<option value="${g.nama_lengkap}|${g.kelas_ampu}">${g.nama_lengkap} (Kelas ${g.kelas_ampu})</option>`).join('')}
        </select>
        <input type="date" id="sup-tgl" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p1" min="0" max="100" placeholder="Skor Perencanaan (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p2" min="0" max="100" placeholder="Skor Pelaksanaan (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p3" min="0" max="100" placeholder="Skor Asesmen/Nilai (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="sup-temuan" placeholder="Catatan Temuan Kelas" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="sup-rekom" placeholder="Rekomendasi Tindak Lanjut" class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">Simpan Supervisi</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal</th>
            <th class="p-3">Nama Guru</th>
            <th class="p-3">Kelas</th>
            <th class="p-3">Rata-Rata Skor</th>
            <th class="p-3">Catatan Temuan</th>
            <th class="p-3">Rekomendasi</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${db.supervisi_guru.map(s => {
            const avg = ((Number(s.skor_perencanaan) + Number(s.skor_pelaksanaan) + Number(s.skor_penilaian)) / 3).toFixed(1);
            return `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3">${s.tanggal_supervisi}</td>
                <td class="p-3 font-semibold">${s.nama_guru}</td>
                <td class="p-3">Kelas ${s.kelas}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">${avg}</span></td>
                <td class="p-3">${s.catatan_temuan}</td>
                <td class="p-3">${s.rekomendasi}</td>
                <td class="p-3 text-right">
                  <button onclick="deleteItem('supervisi_guru', '${s.id}')" class="text-rose-600 hover:underline">Hapus</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addSupervisi(e) {
  e.preventDefault();
  const [nama_guru, kelas] = document.getElementById('sup-guru').value.split('|');
  const db = getDB();
  db.supervisi_guru.unshift({
    id: 'sup' + Date.now(),
    nama_guru,
    kelas: parseInt(kelas),
    tanggal_supervisi: document.getElementById('sup-tgl').value,
    skor_perencanaan: document.getElementById('sup-p1').value,
    skor_pelaksanaan: document.getElementById('sup-p2').value,
    skor_penilaian: document.getElementById('sup-p3').value,
    catatan_temuan: document.getElementById('sup-temuan').value,
    rekomendasi: document.getElementById('sup-rekom').value
  });
  saveDB(db);
  showToast('Data supervisi guru berhasil dicatat');
  navigate('supervisi_guru');
}

// =========================================================================
// 5. MONITORING PEKERJAAN GURU (SUPER ADMIN MELIHAT & MEMERIKSA)
// =========================================================================
let monitorKelasFilter = 'ALL';

function renderMonitoringGuru(el) {
  const db = getDB();
  const perangkatList = monitorKelasFilter === 'ALL'
    ? db.perangkat_pembelajaran
    : db.perangkat_pembelajaran.filter(p => p.kelas === Number(monitorKelasFilter));

  const nilaiList = monitorKelasFilter === 'ALL'
    ? db.nilai_siswa
    : db.nilai_siswa.filter(n => n.kelas === Number(monitorKelasFilter));

  el.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-slate-600">Filter Kelas:</span>
        <select onchange="monitorKelasFilter = this.value; navigate('monitoring_guru')" class="px-3 py-1.5 border rounded-lg text-xs font-semibold">
          <option value="ALL" ${monitorKelasFilter === 'ALL' ? 'selected' : ''}>Semua Kelas (1–6)</option>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${Number(monitorKelasFilter) === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
        </select>
      </div>
      <span class="text-xs text-slate-500">Kepala Sekolah dapat membuka langsung tautan Google Drive perangkat ajar guru dan memberikan verifikasi.</span>
    </div>

    <!-- MONITOR PERANGKAT PEMBELAJARAN -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">1. Perangkat Pembelajaran Guru (Google Drive)</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Nama Guru</th>
            <th class="p-3">Jenis & Mapel</th>
            <th class="p-3">Tautan Google Drive</th>
            <th class="p-3">Status Verifikasi KS</th>
          </tr>
        </thead>
        <tbody>
          ${perangkatList.length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada perangkat pembelajaran yang diunggah.</td></tr>` :
            perangkatList.map(p => `
            <tr class="border-b hover:bg-slate-50">
              <td class="p-3 font-bold">Kelas ${p.kelas}</td>
              <td class="p-3">${p.guru_nama}</td>
              <td class="p-3">${p.jenis_dokumen} — <b>${p.mata_pelajaran}</b> (${p.semester_ta})</td>
              <td class="p-3">
                <a href="${p.link_drive}" target="_blank" rel="noopener noreferrer"
                   class="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-semibold transition">
                  <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka Link Drive
                </a>
              </td>
              <td class="p-3">
                <select onchange="verifikasiPerangkat('${p.id}', this.value)" class="px-2.5 py-1 border rounded-lg text-xs font-semibold ${p.status_verifikasi === 'Sudah Diperiksa' ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-amber-50 text-amber-700 border-amber-300'}">
                  <option value="Menunggu Pemeriksaan" ${p.status_verifikasi === 'Menunggu Pemeriksaan' ? 'selected' : ''}>Menunggu Pemeriksaan</option>
                  <option value="Sudah Diperiksa" ${p.status_verifikasi === 'Sudah Diperiksa' ? 'selected' : ''}>Sudah Diperiksa (Valid)</option>
                  <option value="Perlu Revisi" ${p.status_verifikasi === 'Perlu Revisi' ? 'selected' : ''}>Perlu Revisi</option>
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- MONITOR REKAP NILAI SISWA -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">2. Rekapitulasi Nilai Siswa Lintas Kelas</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3">Rata Formatif</th>
            <th class="p-3">Sumatif LM</th>
            <th class="p-3">SAS</th>
            <th class="p-3">Nilai Akhir</th>
          </tr>
        </thead>
        <tbody>
          ${nilaiList.map(n => {
            const siswaObj = db.siswa.find(s => s.id === n.siswa_id);
            const avgF = ((Number(n.tp1) + Number(n.tp2) + Number(n.tp3)) / 3).toFixed(1);
            const na = ((avgF * 0.4) + (Number(n.sumatif_lm) * 0.3) + (Number(n.sas) * 0.3)).toFixed(1);
            return `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${n.kelas}</td>
                <td class="p-3">${siswaObj ? siswaObj.nama_lengkap : 'Siswa'}</td>
                <td class="p-3">${n.mata_pelajaran}</td>
                <td class="p-3">${avgF}</td>
                <td class="p-3">${n.sumatif_lm}</td>
                <td class="p-3">${n.sas}</td>
                <td class="p-3 font-bold text-emerald-700">${na}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function verifikasiPerangkat(id, status) {
  const db = getDB();
  const item = db.perangkat_pembelajaran.find(p => p.id === id);
  if (item) item.status_verifikasi = status;
  saveDB(db);
  showToast(`Status perangkat diperbarui: ${status}`);
  navigate('monitoring_guru');
}

// =========================================================================
// 6. FITUR GURU: DATA SISWA KHUSUS KELASNYA
// =========================================================================
function renderSiswaKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Tambah Siswa Baru ke Kelas ${kelas}</h3>
      <form onsubmit="addSiswa(event, ${kelas})" class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-3 rounded-lg">
        <input id="s-nisn" placeholder="NISN Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="s-nama" placeholder="Nama Lengkap Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <select id="s-jk" class="px-3 py-2 border rounded-lg text-xs">
          <option value="L">Laki-laki (L)</option>
          <option value="P">Perempuan (P)</option>
        </select>
        <input id="s-wali" placeholder="Nama Orang Tua/Wali" class="px-3 py-2 border rounded-lg text-xs" />
        <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">+ Simpan Siswa Kelas ${kelas}</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">No</th>
            <th class="p-3">NISN</th>
            <th class="p-3">Nama Lengkap</th>
            <th class="p-3">L/P</th>
            <th class="p-3">Orang Tua/Wali</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${siswaKelas.map((s, idx) => `
            <tr class="border-b hover:bg-slate-50">
              <td class="p-3">${idx + 1}</td>
              <td class="p-3">${s.nisn}</td>
              <td class="p-3 font-semibold">${s.nama_lengkap}</td>
              <td class="p-3">${s.jenis_kelamin}</td>
              <td class="p-3">${s.nama_wali || '-'}</td>
              <td class="p-3 text-right">
                <button onclick="deleteItem('siswa', '${s.id}')" class="text-rose-600 hover:underline">Hapus</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addSiswa(e, lockedKelas) {
  e.preventDefault();
  const kelas = lockedKelas || parseInt(document.getElementById('s-kelas').value);
  const db = getDB();
  db.siswa.push({
    id: 's' + Date.now(),
    nisn: document.getElementById('s-nisn').value,
    nama_lengkap: document.getElementById('s-nama').value,
    jenis_kelamin: document.getElementById('s-jk').value,
    kelas: kelas,
    nama_wali: document.getElementById('s-wali').value,
    status_aktif: true
  });
  saveDB(db);
  showToast(`Siswa berhasil ditambahkan ke Kelas ${kelas}`);
  navigate(currentTab);
}

// =========================================================================
// 7. FITUR GURU: PRESENSI HARIAN & REKAP
// =========================================================================
function renderPresensiKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);
  const today = new Date().toISOString().split('T')[0];

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 class="text-sm font-bold text-slate-800">Input Presensi Harian — Kelas ${kelas}</h3>
          <p class="text-xs text-slate-500">Pilih status kehadiran untuk masing-masing siswa pada tanggal terpilih.</p>
        </div>
        <input type="date" id="presensi-tanggal" value="${today}" class="px-3 py-2 border rounded-lg text-xs font-semibold" />
      </div>

      <form onsubmit="simpanPresensi(event, ${kelas})">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-600 border-b">
                <th class="p-3">No</th>
                <th class="p-3">Nama Siswa</th>
                <th class="p-3">Status Kehadiran</th>
              </tr>
            </thead>
            <tbody>
              ${siswaKelas.map((s, idx) => `
                <tr class="border-b">
                  <td class="p-3">${idx + 1}</td>
                  <td class="p-3 font-semibold">${s.nama_lengkap}</td>
                  <td class="p-3 flex gap-4">
                    <label class="flex items-center gap-1 cursor-pointer"><input type="radio" name="abs-${s.id}" value="H" checked /> Hadir (H)</label>
                    <label class="flex items-center gap-1 cursor-pointer text-amber-600"><input type="radio" name="abs-${s.id}" value="S" /> Sakit (S)</label>
                    <label class="flex items-center gap-1 cursor-pointer text-blue-600"><input type="radio" name="abs-${s.id}" value="I" /> Izin (I)</label>
                    <label class="flex items-center gap-1 cursor-pointer text-rose-600"><input type="radio" name="abs-${s.id}" value="A" /> Alpa (A)</label>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex justify-end">
          <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg text-xs font-semibold">Simpan Presensi Hari Ini</button>
        </div>
      </form>
    </div>

    <!-- REKAP PRESENSI -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Rekapitulasi Kehadiran Siswa Kelas ${kelas}</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Nama Siswa</th>
            <th class="p-3 text-center">Hadir (H)</th>
            <th class="p-3 text-center">Sakit (S)</th>
            <th class="p-3 text-center">Izin (I)</th>
            <th class="p-3 text-center">Alpa (A)</th>
          </tr>
        </thead>
        <tbody>
          ${siswaKelas.map(s => {
            const recs = db.presensi_siswa.filter(p => p.siswa_id === s.id);
            const h = recs.filter(r => r.status === 'H').length;
            const sk = recs.filter(r => r.status === 'S').length;
            const iz = recs.filter(r => r.status === 'I').length;
            const al = recs.filter(r => r.status === 'A').length;
            return `
              <tr class="border-b">
                <td class="p-3 font-semibold">${s.nama_lengkap}</td>
                <td class="p-3 text-center font-bold text-emerald-600">${h}</td>
                <td class="p-3 text-center text-amber-600">${sk}</td>
                <td class="p-3 text-center text-blue-600">${iz}</td>
                <td class="p-3 text-center text-rose-600">${al}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function simpanPresensi(e, kelas) {
  e.preventDefault();
  const db = getDB();
  const tanggal = document.getElementById('presensi-tanggal').value;
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);

  siswaKelas.forEach(s => {
    const selected = document.querySelector(`input[name="abs-${s.id}"]:checked`).value;
    db.presensi_siswa = db.presensi_siswa.filter(p => !(p.siswa_id === s.id && p.tanggal === tanggal));
    db.presensi_siswa.push({ siswa_id: s.id, kelas, tanggal, status: selected });
  });

  saveDB(db);
  showToast(`Presensi Kelas ${kelas} tanggal ${tanggal} berhasil disimpan`);
  navigate('presensi_kelas');
}

// =========================================================================
// 8. FITUR GURU: PERANGKAT PEMBELAJARAN (LINK GOOGLE DRIVE)
// =========================================================================
function renderPerangkatKelas(el, kelas) {
  const db = getDB();
  const list = db.perangkat_pembelajaran.filter(p => p.kelas === kelas);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Unggah Tautan Google Drive Perangkat Pembelajaran (Kelas ${kelas})</h3>
      <form onsubmit="addPerangkat(event, ${kelas})" class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pp-jenis" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Modul Ajar / RPP">Modul Ajar / RPP</option>
          <option value="ATP (Alur Tujuan Pembelajaran)">ATP</option>
          <option value="Prota & Promes">Prota & Promes</option>
          <option value="KKTP & Asesmen">KKTP & Asesmen</option>
        </select>
        <input id="pp-mapel" placeholder="Mata Pelajaran (mis. IPAS)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="pp-sem" value="Genap 2026/2027" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="url" id="pp-link" placeholder="https://drive.google.com/..." class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">+ Kirim ke Kepala Sekolah</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Jenis Dokumen</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3">Semester / TA</th>
            <th class="p-3">Link Google Drive</th>
            <th class="p-3">Status Pemeriksaan KS</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(p => `
            <tr class="border-b hover:bg-slate-50">
              <td class="p-3 font-semibold">${p.jenis_dokumen}</td>
              <td class="p-3">${p.mata_pelajaran}</td>
              <td class="p-3">${p.semester_ta}</td>
              <td class="p-3">
                <a href="${p.link_drive}" target="_blank" class="text-blue-600 underline font-semibold">Lihat Tautan Drive</a>
              </td>
              <td class="p-3">
                <span class="px-2.5 py-1 rounded-full font-semibold ${p.status_verifikasi === 'Sudah Diperiksa' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                  ${p.status_verifikasi}
                </span>
              </td>
              <td class="p-3 text-right">
                <button onclick="deleteItem('perangkat_pembelajaran', '${p.id}')" class="text-rose-600 hover:underline">Hapus</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addPerangkat(e, kelas) {
  e.preventDefault();
  const db = getDB();
  db.perangkat_pembelajaran.unshift({
    id: 'pp' + Date.now(),
    guru_nama: currentUser.name,
    kelas: kelas,
    jenis_dokumen: document.getElementById('pp-jenis').value,
    mata_pelajaran: document.getElementById('pp-mapel').value,
    semester_ta: document.getElementById('pp-sem').value,
    link_drive: document.getElementById('pp-link').value,
    status_verifikasi: 'Menunggu Pemeriksaan'
  });
  saveDB(db);
  showToast('Tautan perangkat pembelajaran terkirim ke Kepala Sekolah');
  navigate('perangkat_kelas');
}

// =========================================================================
// 9. FITUR GURU: DAFTAR NILAI SISWA & EKSPOR EXCEL
// =========================================================================
function renderNilaiKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);
  const nilaiKelas = db.nilai_siswa.filter(n => n.kelas === kelas);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Input Nilai Siswa — Kelas ${kelas}</h3>
      <form onsubmit="addNilai(event, ${kelas})" class="grid grid-cols-1 md:grid-cols-8 gap-2 bg-slate-50 p-3 rounded-xl">
        <select id="n-siswa" class="md:col-span-2 px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Siswa Kelas ${kelas} --</option>
          ${siswaKelas.map(s => `<option value="${s.id}">${s.nama_lengkap}</option>`).join('')}
        </select>
        <select id="n-mapel" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Pendidikan Pancasila">Pend. Pancasila</option>
          <option value="Bahasa Indonesia">Bahasa Indonesia</option>
          <option value="Matematika">Matematika</option>
          <option value="IPAS">IPAS</option>
          <option value="Seni Budaya">Seni Budaya</option>
          <option value="PJOK">PJOK</option>
        </select>
        <input type="number" id="n-tp1" min="0" max="100" placeholder="TP 1" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp2" min="0" max="100" placeholder="TP 2" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp3" min="0" max="100" placeholder="TP 3" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-slm" min="0" max="100" placeholder="Sumatif LM" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-sas" min="0" max="100" placeholder="SAS" class="px-2 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="md:col-span-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2 mt-1">Simpan Nilai Siswa</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex justify-between items-center mb-3">
        <h3 class="text-sm font-bold text-slate-800">Daftar Nilai Kelas ${kelas}</h3>
        <button onclick="exportNilaiExcel(${kelas})" class="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
          Unduh Excel (.xlsx)
        </button>
      </div>
      <table id="tabel-nilai-export" class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3 text-center">TP 1</th>
            <th class="p-3 text-center">TP 2</th>
            <th class="p-3 text-center">TP 3</th>
            <th class="p-3 text-center">Sumatif LM</th>
            <th class="p-3 text-center">SAS</th>
            <th class="p-3 text-center">Nilai Akhir</th>
            <th class="p-3 text-right no-print">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${nilaiKelas.map(n => {
            const siswaObj = db.siswa.find(s => s.id === n.siswa_id);
            const avgF = (Number(n.tp1) + Number(n.tp2) + Number(n.tp3)) / 3;
            const na = ((avgF * 0.4) + (Number(n.sumatif_lm) * 0.3) + (Number(n.sas) * 0.3)).toFixed(1);
            return `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${siswaObj ? siswaObj.nama_lengkap : '-'}</td>
                <td class="p-3">${n.mata_pelajaran}</td>
                <td class="p-3 text-center">${n.tp1}</td>
                <td class="p-3 text-center">${n.tp2}</td>
                <td class="p-3 text-center">${n.tp3}</td>
                <td class="p-3 text-center">${n.sumatif_lm}</td>
                <td class="p-3 text-center">${n.sas}</td>
                <td class="p-3 text-center font-bold text-emerald-700">${na}</td>
                <td class="p-3 text-right no-print">
                  <button onclick="deleteItem('nilai_siswa', '${n.id}')" class="text-rose-600 hover:underline">Hapus</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addNilai(e, kelas) {
  e.preventDefault();
  const db = getDB();
  db.nilai_siswa.push({
    id: 'n' + Date.now(),
    siswa_id: document.getElementById('n-siswa').value,
    kelas: kelas,
    mata_pelajaran: document.getElementById('n-mapel').value,
    tp1: Number(document.getElementById('n-tp1').value),
    tp2: Number(document.getElementById('n-tp2').value),
    tp3: Number(document.getElementById('n-tp3').value),
    sumatif_lm: Number(document.getElementById('n-slm').value),
    sas: Number(document.getElementById('n-sas').value)
  });
  saveDB(db);
  showToast('Nilai siswa berhasil disimpan');
  navigate('nilai_kelas');
}

function exportNilaiExcel(kelas) {
  const table = document.getElementById('tabel-nilai-export');
  const wb = XLSX.utils.table_to_book(table, { sheet: `Nilai Kelas ${kelas}` });
  XLSX.writeFile(wb, `Daftar_Nilai_Kelas_${kelas}.xlsx`);
}

// Inisialisasi ikon awal saat halaman dimuat
lucide.createIcons();
