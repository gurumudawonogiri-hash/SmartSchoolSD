// =========================================================================
// KONFIGURASI SUPABASE (Isi dengan URL & Anon Key Proyek Supabase Anda)
// =========================================================================
const SUPABASE_URL = 'https://irfhbkknldsnzxnrbish.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlyZmhia2tubGRzbnp4bnJiaXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMjk0ODYsImV4cCI6MjExMTkwNTQ4Nn0.1E_w7jAFP5iBzThoDR1W7O1nlgl8E6jNxJPiA5ff2Qc';

const isSupabaseConfigured =
  SUPABASE_URL !== 'https://irfhbkknldsnzxnrbish.supabase.co/rest/v1/' && SUPABASE_ANON_KEY !== 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlyZmhia2tubGRzbnp4bnJiaXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMjk0ODYsImV4cCI6MjExMTkwNTQ4Nn0.1E_w7jAFP5iBzThoDR1W7O1nlgl8E6jNxJPiA5ff2Qc';

const supabaseClient = isSupabaseConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// =========================================================================
// STATE & DATA SIMULASI AWAL
// =========================================================================
let currentUser = null;
// Struktur currentUser:
// { name, role: 'super_admin' | 'guru', jenis_guru: 'wali_kelas' | 'mapel_pjok' | 'mapel_agama', kelas: 1..6 | null, mapel: string | null, agama: string | null, mode }

let currentTab = 'dashboard';
let selectedMapelKelas = 1; // Filter kelas aktif khusus Guru PJOK & Guru Agama

const DEFAULT_DB = {
  kepala_sekolah: {
    nama_lengkap: 'Drs. H. Ahmad Fauzi, M.Pd.',
    nip: '19680512 199403 1 008',
    pangkat_golongan: 'Pembina Tk. I / IV.b',
    periode_menjabat: '2024 - 2028',
    no_hp: '0812-3456-7890'
  },
  guru: [
    { id: 'g1', nama_lengkap: 'Siti Aminah, S.Pd.', nip_nuptk: '198501012010012011', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 1', kelas_ampu: 1, mapel_ampu: null, agama_ampu: null },
    { id: 'g2', nama_lengkap: 'Budi Santoso, S.Pd.', nip_nuptk: '198704122014021003', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 2', kelas_ampu: 2, mapel_ampu: null, agama_ampu: null },
    { id: 'g3', nama_lengkap: 'Rina Marlina, S.Pd.', nip_nuptk: '199008172019032009', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 3', kelas_ampu: 3, mapel_ampu: null, agama_ampu: null },
    { id: 'g4', nama_lengkap: 'Dedi Kurniawan, S.Pd.', nip_nuptk: '199102202020121005', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 4', kelas_ampu: 4, mapel_ampu: null, agama_ampu: null },
    { id: 'g5', nama_lengkap: 'Dewi Lestari, S.Pd.SD', nip_nuptk: '198611052011012014', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 5', kelas_ampu: 5, mapel_ampu: null, agama_ampu: null },
    { id: 'g6', nama_lengkap: 'Novi Susanto, S.Pd.SD', nip_nuptk: '198809152015021002', jenis_guru: 'wali_kelas', jabatan: 'Wali Kelas 6', kelas_ampu: 6, mapel_ampu: null, agama_ampu: null },
    { id: 'g7', nama_lengkap: 'Rizky Pratama, S.Pd.Or', nip_nuptk: '199205102019031004', jenis_guru: 'mapel_pjok', jabatan: 'Guru Mapel PJOK (Kelas 1–6)', kelas_ampu: null, mapel_ampu: 'PJOK', agama_ampu: null },
    { id: 'g8', nama_lengkap: 'Ustadz Muhammad Yusuf, S.Pd.I', nip_nuptk: '198903122015021007', jenis_guru: 'mapel_agama', jabatan: 'Guru Pend. Agama Islam', kelas_ampu: null, mapel_ampu: 'Pendidikan Agama Islam', agama_ampu: 'Islam' },
    { id: 'g9', nama_lengkap: 'Debora Kristiani, S.Pd.K', nip_nuptk: '199307212020122008', jenis_guru: 'mapel_agama', jabatan: 'Guru Pend. Agama Kristen', kelas_ampu: null, mapel_ampu: 'Pendidikan Agama Kristen', agama_ampu: 'Kristen' }
  ],
  siswa: [
    { id: 's1', nisn: '0181234501', nama_lengkap: 'Alya Putri Ramadhani', jenis_kelamin: 'P', agama: 'Islam', kelas: 1, nama_wali: 'Hendra Wijaya' },
    { id: 's2', nisn: '0181234502', nama_lengkap: 'Samuel Wijaya', jenis_kelamin: 'L', agama: 'Kristen', kelas: 1, nama_wali: 'Daniel Wijaya' },
    { id: 's3', nisn: '0171234503', nama_lengkap: 'Bagas Pratama', jenis_kelamin: 'L', agama: 'Islam', kelas: 2, nama_wali: 'Supriyadi' },
    { id: 's4', nisn: '0161234504', nama_lengkap: 'Maria Fransiska', jenis_kelamin: 'P', agama: 'Katolik', kelas: 3, nama_wali: 'Yohanes Budi' },
    { id: 's5', nisn: '0151234505', nama_lengkap: 'I Made Arya Putra', jenis_kelamin: 'L', agama: 'Hindu', kelas: 4, nama_wali: 'I Wayan Sudarma' },
    { id: 's6', nisn: '0141234506', nama_lengkap: 'Erlangga Putra', jenis_kelamin: 'L', agama: 'Islam', kelas: 5, nama_wali: 'Bambang Pamungkas' },
    { id: 's7', nisn: '0131234507', nama_lengkap: 'Fadhilah Khairunnisa', jenis_kelamin: 'P', agama: 'Islam', kelas: 6, nama_wali: 'Agus Salim' },
    { id: 's8', nisn: '0131234508', nama_lengkap: 'Kevin Christian', jenis_kelamin: 'L', agama: 'Kristen', kelas: 6, nama_wali: 'Andreas Setiawan' }
  ],
  komite_sekolah: [
    { id: 'k1', nama_pengurus: 'H. Sutrisno, S.E.', jabatan_komite: 'Ketua Komite', unsur_perwakilan: 'Tokoh Masyarakat', no_hp: '081299990001' },
    { id: 'k2', nama_pengurus: 'Ir. Wahyu Hidayat', jabatan_komite: 'Sekretaris', unsur_perwakilan: 'Orang Tua Siswa', no_hp: '081299990002' },
    { id: 'k3', nama_pengurus: 'Hj. Sri Rahayu', jabatan_komite: 'Bendahara', unsur_perwakilan: 'Orang Tua Siswa', no_hp: '081299990003' }
  ],
  pekerjaan_ks: [
    { id: 'pks1', kategori: 'SK Pembagian Tugas', judul_kegiatan: 'SK Pembagian Tugas Wali Kelas & Guru Mapel', nomor_dokumen: '421.2/015/SD/2026', tanggal: '2026-01-05', keterangan: 'Penetapan wali kelas 1-6, guru PJOK, dan guru Agama', link_dokumen: 'https://drive.google.com' }
  ],
  supervisi_guru: [
    { id: 'sup1', nama_guru: 'Novi Susanto, S.Pd.SD', keterangan_ampu: 'Wali Kelas 6', tanggal_supervisi: '2026-11-12', skor_perencanaan: 92, skor_pelaksanaan: 90, skor_penilaian: 88, catatan_temuan: 'Modul ajar lengkap.', rekomendasi: 'Pertahankan.' }
  ],
  presensi_siswa: [],
  perangkat_pembelajaran: [
    { id: 'pp1', guru_nama: 'Novi Susanto, S.Pd.SD', kelas: 6, jenis_dokumen: 'Modul Ajar', mata_pelajaran: 'Matematika', semester_ta: 'Genap 2026/2027', link_drive: 'https://drive.google.com', status_verifikasi: 'Sudah Diperiksa' },
    { id: 'pp2', guru_nama: 'Rizky Pratama, S.Pd.Or', kelas: 4, jenis_dokumen: 'ATP & Modul Ajar', mata_pelajaran: 'PJOK', semester_ta: 'Genap 2026/2027', link_drive: 'https://drive.google.com', status_verifikasi: 'Menunggu Pemeriksaan' },
    { id: 'pp3', guru_nama: 'Ustadz Muhammad Yusuf, S.Pd.I', kelas: 6, jenis_dokumen: 'Modul Ajar PAI', mata_pelajaran: 'Pendidikan Agama Islam', semester_ta: 'Genap 2026/2027', link_drive: 'https://drive.google.com', status_verifikasi: 'Sudah Diperiksa' }
  ],
  nilai_siswa: [
    { id: 'n1', siswa_id: 's7', kelas: 6, mata_pelajaran: 'Matematika', tp1: 85, tp2: 88, tp3: 90, sumatif_lm: 86, sas: 89 },
    { id: 'n2', siswa_id: 's7', kelas: 6, mata_pelajaran: 'PJOK', tp1: 90, tp2: 88, tp3: 92, sumatif_lm: 89, sas: 90 },
    { id: 'n3', siswa_id: 's7', kelas: 6, mata_pelajaran: 'Pendidikan Agama Islam', tp1: 92, tp2: 94, tp3: 90, sumatif_lm: 91, sas: 93 },
    { id: 'n4', siswa_id: 's8', kelas: 6, mata_pelajaran: 'Pendidikan Agama Kristen', tp1: 88, tp2: 90, tp3: 89, sumatif_lm: 87, sas: 91 }
  ]
};

function getDB() {
  const saved = localStorage.getItem('smart_school_sd_v2_db');
  if (!saved) {
    localStorage.setItem('smart_school_sd_v2_db', JSON.stringify(DEFAULT_DB));
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  return JSON.parse(saved);
}

function saveDB(db) {
  localStorage.setItem('smart_school_sd_v2_db', JSON.stringify(db));
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// =========================================================================
// AUTENTIKASI (SUPABASE LIVE & SIMULASI)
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
  if (error) return alert('Login gagal: ' + error.message);

  const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', data.user.id).single();
  if (profile) {
    startSession({
      name: profile.nama_lengkap,
      role: profile.role,
      jenis_guru: profile.jenis_guru,
      kelas: profile.kelas_ampu,
      mapel: profile.mapel_ampu,
      agama: profile.agama_ampu,
      mode: 'Supabase Live'
    });
  }
});

function loginDemo(type, param = null) {
  const db = getDB();
  if (type === 'super_admin') {
    startSession({
      name: db.kepala_sekolah.nama_lengkap,
      role: 'super_admin',
      jenis_guru: null,
      kelas: null,
      mapel: null,
      agama: null,
      mode: 'Mode Simulasi'
    });
  } else if (type === 'wali_kelas') {
    const g = db.guru.find(item => item.jenis_guru === 'wali_kelas' && item.kelas_ampu === param);
    startSession({
      name: g ? g.nama_lengkap : `Wali Kelas ${param}`,
      role: 'guru',
      jenis_guru: 'wali_kelas',
      kelas: param,
      mapel: null,
      agama: null,
      mode: 'Mode Simulasi'
    });
  } else if (type === 'mapel_pjok') {
    const g = db.guru.find(item => item.jenis_guru === 'mapel_pjok');
    selectedMapelKelas = 1;
    startSession({
      name: g ? g.nama_lengkap : 'Guru PJOK SD',
      role: 'guru',
      jenis_guru: 'mapel_pjok',
      kelas: null,
      mapel: 'PJOK',
      agama: null,
      mode: 'Mode Simulasi'
    });
  }
}

function loginDemoAgama() {
  const agama = document.getElementById('demo-agama-select').value;
  const db = getDB();
  const g = db.guru.find(item => item.jenis_guru === 'mapel_agama' && item.agama_ampu === agama);
  selectedMapelKelas = 1;
  startSession({
    name: g ? g.nama_lengkap : `Guru Pend. Agama ${agama}`,
    role: 'guru',
    jenis_guru: 'mapel_agama',
    kelas: null,
    mapel: `Pendidikan Agama ${agama}`,
    agama: agama,
    mode: 'Mode Simulasi'
  });
}

function startSession(user) {
  currentUser = user;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('mode-badge').textContent = user.mode;
  document.getElementById('user-name-display').textContent = user.name;

  let roleLabel = 'Super Admin (Kepala Sekolah)';
  if (user.role === 'guru') {
    if (user.jenis_guru === 'wali_kelas') roleLabel = `Wali Kelas ${user.kelas}`;
    else if (user.jenis_guru === 'mapel_pjok') roleLabel = `Guru Mapel PJOK (Kelas 1–6)`;
    else if (user.jenis_guru === 'mapel_agama') roleLabel = `Guru ${user.mapel} (Khusus Siswa ${user.agama})`;
  }
  document.getElementById('user-role-display').textContent = roleLabel;

  renderSidebar();
  navigate('dashboard');
}

function logout() {
  currentUser = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

// =========================================================================
// NAVIGASI SIDEBAR SESUAI PERAN (KS, WALI KELAS, GURU PJOK, GURU AGAMA)
// =========================================================================
function renderSidebar() {
  const menuEl = document.getElementById('sidebar-menu');
  let menus = [];

  if (currentUser.role === 'super_admin') {
    menus = [
      { id: 'dashboard', label: 'Dashboard Sekolah', icon: 'layout-dashboard' },
      { id: 'master_data', label: 'Data Master Sekolah', icon: 'database' },
      { id: 'pekerjaan_ks', label: 'Pekerjaan Kepala Sekolah', icon: 'briefcase' },
      { id: 'supervisi_guru', label: 'Supervisi Guru', icon: 'clipboard-check' },
      { id: 'monitoring_guru', label: 'Monitoring Pekerjaan Guru', icon: 'eye' }
    ];
  } else if (currentUser.jenis_guru === 'wali_kelas') {
    menus = [
      { id: 'dashboard', label: `Dashboard Kelas ${currentUser.kelas}`, icon: 'layout-dashboard' },
      { id: 'siswa_kelas', label: `Data Siswa Kelas ${currentUser.kelas}`, icon: 'users' },
      { id: 'presensi_kelas', label: 'Presensi Harian & Rekap', icon: 'calendar-check' },
      { id: 'perangkat_kelas', label: 'Perangkat Pembelajaran', icon: 'folder-git-2' },
      { id: 'nilai_kelas', label: 'Daftar Nilai Siswa', icon: 'award' }
    ];
  } else {
    // Guru Mapel PJOK atau Guru Mapel Agama
    menus = [
      { id: 'dashboard', label: `Dashboard ${currentUser.mapel}`, icon: 'layout-dashboard' },
      { id: 'siswa_mapel', label: currentUser.jenis_guru === 'mapel_agama' ? `Daftar Siswa (${currentUser.agama})` : 'Daftar Siswa Kelas 1–6', icon: 'users' },
      { id: 'perangkat_mapel', label: `Perangkat Ajar ${currentUser.mapel}`, icon: 'folder-git-2' },
      { id: 'nilai_mapel', label: `Input Nilai ${currentUser.mapel}`, icon: 'award' }
    ];
  }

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
    dashboard: ['Dashboard Utama', 'Ringkasan statistik dan aktivitas sesuai hak akses'],
    master_data: ['Data Master Sekolah', 'Kelola Kepala Sekolah, Wali Kelas, Guru Mapel PJOK/Agama, Siswa, dan Komite'],
    pekerjaan_ks: ['Pekerjaan & Administrasi Kepala Sekolah', 'Program kerja, SK pembagian tugas, dan agenda komite'],
    supervisi_guru: ['Supervisi Akademik Guru', 'Instrumen penilaian perencanaan, pelaksanaan, dan asesmen guru'],
    monitoring_guru: ['Monitoring Pekerjaan Guru', 'Pantau perangkat ajar Drive dan daftar nilai lintas kelas & mapel'],
    siswa_kelas: [`Manajemen Siswa Kelas ${currentUser.kelas}`, 'Kelola biodata & agama siswa khusus kelas ampuan Anda'],
    presensi_kelas: [`Presensi Siswa Kelas ${currentUser.kelas}`, 'Pencatatan kehadiran harian (H/S/I/A) dan rekapitulasi'],
    perangkat_kelas: [`Perangkat Pembelajaran Kelas ${currentUser.kelas}`, 'Unggah tautan Google Drive perangkat ajar kelas Anda'],
    nilai_kelas: [`Daftar Nilai Siswa — Kelas ${currentUser.kelas}`, 'Input nilai seluruh mata pelajaran untuk siswa di kelas Anda'],
    siswa_mapel: [`Daftar Peserta Didik — ${currentUser.mapel}`, currentUser.jenis_guru === 'mapel_agama' ? `Menampilkan khusus siswa beragama ${currentUser.agama} per kelas` : 'Daftar siswa aktif Kelas 1–6 untuk mata pelajaran PJOK'],
    perangkat_mapel: [`Perangkat Pembelajaran — ${currentUser.mapel}`, 'Unggah tautan Google Drive Modul Ajar, ATP, Prota/Promes per jenjang kelas'],
    nilai_mapel: [`Daftar Nilai ${currentUser.mapel}`, currentUser.jenis_guru === 'mapel_agama' ? `Input nilai khusus siswa beragama ${currentUser.agama} per kelas` : 'Input nilai PJOK per kelas (Kelas 1–6)']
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
  else if (tabId === 'siswa_mapel') renderSiswaMapel(container);
  else if (tabId === 'perangkat_mapel') renderPerangkatMapel(container);
  else if (tabId === 'nilai_mapel') renderNilaiMapel(container);

  lucide.createIcons();
}

// Helper untuk memfilter siswa khusus Guru Mapel (PJOK vs Agama)
function getFilteredSiswaForMapel(db, kelas) {
  let list = db.siswa.filter(s => s.kelas === Number(kelas));
  if (currentUser.jenis_guru === 'mapel_agama') {
    list = list.filter(s => s.agama === currentUser.agama);
  }
  return list;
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
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Guru (Wali & Mapel)</p>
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
  } else if (currentUser.jenis_guru === 'wali_kelas') {
    const k = currentUser.kelas;
    const siswaK = db.siswa.filter(s => s.kelas === k);
    const perangkatK = db.perangkat_pembelajaran.filter(p => p.kelas === k);
    const nilaiK = db.nilai_siswa.filter(n => n.kelas === k);
    el.innerHTML = `
      <div class="bg-emerald-900 text-white p-6 rounded-2xl shadow-md">
        <span class="text-xs uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full font-semibold">Akses Wali Kelas ${k}</span>
        <h2 class="text-xl font-bold mt-2">Selamat Datang, ${currentUser.name}</h2>
        <p class="text-xs text-emerald-100 mt-1">Anda dapat mengelola biodata siswa, presensi harian, perangkat pembelajaran, dan daftar nilai khusus untuk Kelas ${k}.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Siswa Kelas ${k}</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${siswaK.length} Siswa</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat Ajar Kelas ${k}</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${perangkatK.length} Dokumen</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Entri Nilai Kelas ${k}</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${nilaiK.length} Data</p>
        </div>
      </div>
    `;
  } else {
    // Dashboard Guru Mapel PJOK atau Agama
    const targetSiswa = currentUser.jenis_guru === 'mapel_agama'
      ? db.siswa.filter(s => s.agama === currentUser.agama)
      : db.siswa;
    const perangkatMapel = db.perangkat_pembelajaran.filter(p => p.mata_pelajaran === currentUser.mapel);
    const nilaiMapel = db.nilai_siswa.filter(n => n.mata_pelajaran === currentUser.mapel);

    el.innerHTML = `
      <div class="bg-slate-900 text-white p-6 rounded-2xl shadow-md">
        <span class="text-xs uppercase tracking-wider bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full font-semibold">
          Guru Mata Pelajaran: ${currentUser.mapel}
        </span>
        <h2 class="text-xl font-bold mt-2">Selamat Datang, ${currentUser.name}</h2>
        <p class="text-xs text-slate-300 mt-1">
          ${currentUser.jenis_guru === 'mapel_agama'
            ? `Sistem otomatis menampilkan dan mengunci penilaian khusus untuk siswa beragama <b>${currentUser.agama}</b> dari Kelas 1 sampai Kelas 6.`
            : 'Anda dapat mengunggah perangkat ajar PJOK dan menginput nilai PJOK untuk seluruh kelas (Kelas 1–6).'}
        </p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Peserta Didik Ampuan</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${targetSiswa.length} Siswa</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat ${currentUser.mapel}</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${perangkatMapel.length} Dokumen</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Data Nilai Terinput</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${nilaiMapel.length} Nilai</p>
        </div>
      </div>
    `;
  }
}

// =========================================================================
// 2. DATA MASTER (SUPER ADMIN: KS, GURU WALI/MAPEL, SISWA + AGAMA, KOMITE)
// =========================================================================
function renderMasterData(el) {
  const db = getDB();
  el.innerHTML = `
    <!-- PROFIL KEPALA SEKOLAH -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Data Kepala Sekolah</h3>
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

    <!-- DATA GURU (WALI KELAS, PJOK, AGAMA) -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Data Guru (Wali Kelas, Guru Olahraga & Guru Agama)</h3>
      <form onsubmit="addGuru(event)" class="grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 bg-slate-50 p-3 rounded-lg">
        <input id="g-nama" placeholder="Nama Guru & Gelar" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="g-nip" placeholder="NIP / NUPTK" class="px-3 py-2 border rounded-lg text-xs" />
        <select id="g-jenis" onchange="toggleFormGuruFields()" class="px-3 py-2 border rounded-lg text-xs font-semibold" required>
          <option value="wali_kelas">Wali Kelas (1–6)</option>
          <option value="mapel_pjok">Guru Mapel PJOK</option>
          <option value="mapel_agama">Guru Mapel Agama</option>
        </select>
        <select id="g-kelas" class="px-3 py-2 border rounded-lg text-xs">
          ${[1,2,3,4,5,6].map(k => `<option value="${k}">Kelas ${k}</option>`).join('')}
        </select>
        <select id="g-agama" class="hidden px-3 py-2 border rounded-lg text-xs">
          <option value="Islam">Agama Islam</option>
          <option value="Kristen">Agama Kristen</option>
          <option value="Katolik">Agama Katolik</option>
          <option value="Hindu">Agama Hindu</option>
          <option value="Buddha">Agama Buddha</option>
          <option value="Khonghucu">Agama Khonghucu</option>
        </select>
        <button type="submit" class="bg-slate-900 text-white rounded-lg text-xs font-semibold py-2">+ Tambah Guru</button>
      </form>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">Nama Guru</th>
              <th class="p-3">NIP/NUPTK</th>
              <th class="p-3">Kategori</th>
              <th class="p-3">Penugasan</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${db.guru.map(g => {
              let tugas = g.jenis_guru === 'wali_kelas' ? `Wali Kelas ${g.kelas_ampu}` : g.mapel_ampu;
              return `
                <tr class="border-b hover:bg-slate-50">
                  <td class="p-3 font-semibold">${g.nama_lengkap}</td>
                  <td class="p-3">${g.nip_nuptk || '-'}</td>
                  <td class="p-3">${g.jenis_guru === 'wali_kelas' ? 'Wali Kelas' : 'Guru Mapel'}</td>
                  <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">${tugas}</span></td>
                  <td class="p-3 text-right">
                    <button onclick="deleteItem('guru', '${g.id}')" class="text-rose-600 hover:underline">Hapus</button>
                  </td>
                </tr>
              `;
            }).join('')}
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

    <!-- DATA SELURUH SISWA (KELAS 1-6 + AGAMA) -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Data Induk Seluruh Siswa (Kelas 1–6)</h3>
      <form onsubmit="addSiswa(event, null)" class="grid grid-cols-1 md:grid-cols-7 gap-2 mb-4 bg-slate-50 p-3 rounded-lg">
        <input id="s-nisn" placeholder="NISN" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="s-nama" placeholder="Nama Lengkap Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <select id="s-jk" class="px-3 py-2 border rounded-lg text-xs">
          <option value="L">Laki-laki (L)</option>
          <option value="P">Perempuan (P)</option>
        </select>
        <select id="s-agama" class="px-3 py-2 border rounded-lg text-xs font-semibold">
          <option value="Islam">Islam</option>
          <option value="Kristen">Kristen</option>
          <option value="Katolik">Katolik</option>
          <option value="Hindu">Hindu</option>
          <option value="Buddha">Buddha</option>
          <option value="Khonghucu">Khonghucu</option>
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
              <th class="p-3">Agama</th>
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
                <td class="p-3"><span class="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-medium">${s.agama}</span></td>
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

function toggleFormGuruFields() {
  const jenis = document.getElementById('g-jenis').value;
  const kelasEl = document.getElementById('g-kelas');
  const agamaEl = document.getElementById('g-agama');

  if (jenis === 'wali_kelas') {
    kelasEl.classList.remove('hidden');
    agamaEl.classList.add('hidden');
  } else if (jenis === 'mapel_agama') {
    kelasEl.classList.add('hidden');
    agamaEl.classList.remove('hidden');
  } else {
    kelasEl.classList.add('hidden');
    agamaEl.classList.add('hidden');
  }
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
  const jenis = document.getElementById('g-jenis').value;
  const kelasVal = jenis === 'wali_kelas' ? parseInt(document.getElementById('g-kelas').value) : null;
  const agamaVal = jenis === 'mapel_agama' ? document.getElementById('g-agama').value : null;
  const mapelVal = jenis === 'mapel_pjok' ? 'PJOK' : (jenis === 'mapel_agama' ? `Pendidikan Agama ${agamaVal}` : null);
  const jabatanVal = jenis === 'wali_kelas' ? `Wali Kelas ${kelasVal}` : `Guru ${mapelVal}`;

  db.guru.push({
    id: 'g' + Date.now(),
    nama_lengkap: document.getElementById('g-nama').value,
    nip_nuptk: document.getElementById('g-nip').value,
    jenis_guru: jenis,
    jabatan: jabatanVal,
    kelas_ampu: kelasVal,
    mapel_ampu: mapelVal,
    agama_ampu: agamaVal
  });
  saveDB(db);
  showToast('Data guru berhasil ditambahkan');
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
// 3. PEKERJAAN KEPALA SEKOLAH & SUPERVISI (SUPER ADMIN)
// =========================================================================
function renderPekerjaanKS(el) {
  const db = getDB();
  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Tambah Agenda / Pekerjaan Kepala Sekolah</h3>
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
        <input id="pks-link" placeholder="Link Google Drive Arsip" class="px-3 py-2 border rounded-lg text-xs" />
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
            <th class="p-3">Judul Kegiatan</th>
            <th class="p-3">Nomor</th>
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
              <td class="p-3">${p.link_dokumen ? `<a href="${p.link_dokumen}" target="_blank" class="text-emerald-600 font-semibold underline">Buka Drive</a>` : '-'}</td>
              <td class="p-3 text-right"><button onclick="deleteItem('pekerjaan_ks', '${p.id}')" class="text-rose-600 hover:underline">Hapus</button></td>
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

function renderSupervisiGuru(el) {
  const db = getDB();
  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Input Hasil Supervisi Akademik Guru (Wali Kelas & Guru Mapel)</h3>
      <form onsubmit="addSupervisi(event)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="sup-guru" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Guru yang Disupervisi --</option>
          ${db.guru.map(g => {
            const ket = g.jenis_guru === 'wali_kelas' ? `Wali Kelas ${g.kelas_ampu}` : g.mapel_ampu;
            return `<option value="${g.nama_lengkap}|${ket}">${g.nama_lengkap} (${ket})</option>`;
          }).join('')}
        </select>
        <input type="date" id="sup-tgl" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p1" min="0" max="100" placeholder="Skor Perencanaan (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p2" min="0" max="100" placeholder="Skor Pelaksanaan (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="number" id="sup-p3" min="0" max="100" placeholder="Skor Asesmen/Nilai (0-100)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="sup-temuan" placeholder="Catatan Temuan" class="px-3 py-2 border rounded-lg text-xs" required />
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
            <th class="p-3">Tugas Ampuan</th>
            <th class="p-3">Rata-Rata Skor</th>
            <th class="p-3">Catatan & Rekomendasi</th>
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
                <td class="p-3">${s.keterangan_ampu}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">${avg}</span></td>
                <td class="p-3">${s.catatan_temuan} — <i>${s.rekomendasi}</i></td>
                <td class="p-3 text-right"><button onclick="deleteItem('supervisi_guru', '${s.id}')" class="text-rose-600 hover:underline">Hapus</button></td>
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
  const [nama_guru, keterangan_ampu] = document.getElementById('sup-guru').value.split('|');
  const db = getDB();
  db.supervisi_guru.unshift({
    id: 'sup' + Date.now(),
    nama_guru,
    keterangan_ampu,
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
// 4. MONITORING PEKERJAAN GURU (SUPER ADMIN)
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
      <span class="text-xs text-slate-500">Mencakup unggahan dan nilai dari Wali Kelas, Guru PJOK, dan Guru Agama.</span>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">1. Perangkat Pembelajaran Guru (Google Drive)</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Nama Guru</th>
            <th class="p-3">Dokumen & Mapel</th>
            <th class="p-3">Link Google Drive</th>
            <th class="p-3">Status Verifikasi</th>
          </tr>
        </thead>
        <tbody>
          ${perangkatList.map(p => `
            <tr class="border-b hover:bg-slate-50">
              <td class="p-3 font-bold">Kelas ${p.kelas}</td>
              <td class="p-3">${p.guru_nama}</td>
              <td class="p-3">${p.jenis_dokumen} — <b>${p.mata_pelajaran}</b></td>
              <td class="p-3">
                <a href="${p.link_drive}" target="_blank" class="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg font-semibold">
                  <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka Drive
                </a>
              </td>
              <td class="p-3">
                <select onchange="verifikasiPerangkat('${p.id}', this.value)" class="px-2 py-1 border rounded text-xs font-semibold">
                  <option value="Menunggu Pemeriksaan" ${p.status_verifikasi === 'Menunggu Pemeriksaan' ? 'selected' : ''}>Menunggu Pemeriksaan</option>
                  <option value="Sudah Diperiksa" ${p.status_verifikasi === 'Sudah Diperiksa' ? 'selected' : ''}>Sudah Diperiksa</option>
                  <option value="Perlu Revisi" ${p.status_verifikasi === 'Perlu Revisi' ? 'selected' : ''}>Perlu Revisi</option>
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">2. Rekapitulasi Nilai Siswa (Wali Kelas, PJOK & Agama)</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Agama</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3 text-center">Nilai Akhir</th>
          </tr>
        </thead>
        <tbody>
          ${nilaiList.map(n => {
            const sObj = db.siswa.find(s => s.id === n.siswa_id);
            const avgF = (Number(n.tp1) + Number(n.tp2) + Number(n.tp3)) / 3;
            const na = ((avgF * 0.4) + (Number(n.sumatif_lm) * 0.3) + (Number(n.sas) * 0.3)).toFixed(1);
            return `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${n.kelas}</td>
                <td class="p-3">${sObj ? sObj.nama_lengkap : '-'}</td>
                <td class="p-3">${sObj ? sObj.agama : '-'}</td>
                <td class="p-3 font-semibold">${n.mata_pelajaran}</td>
                <td class="p-3 text-center font-bold text-emerald-700">${na}</td>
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
  showToast(`Status diperbarui: ${status}`);
  navigate('monitoring_guru');
}

// =========================================================================
// 5. MODUL WALI KELAS (SISWA + AGAMA, PRESENSI, PERANGKAT, NILAI)
// =========================================================================
function renderSiswaKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Tambah Siswa Baru ke Kelas ${kelas}</h3>
      <form onsubmit="addSiswa(event, ${kelas})" class="grid grid-cols-1 md:grid-cols-6 gap-2.5 bg-slate-50 p-3 rounded-lg">
        <input id="s-nisn" placeholder="NISN Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="s-nama" placeholder="Nama Lengkap Siswa" class="px-3 py-2 border rounded-lg text-xs" required />
        <select id="s-jk" class="px-3 py-2 border rounded-lg text-xs">
          <option value="L">Laki-laki (L)</option>
          <option value="P">Perempuan (P)</option>
        </select>
        <select id="s-agama" class="px-3 py-2 border rounded-lg text-xs font-semibold">
          <option value="Islam">Islam</option>
          <option value="Kristen">Kristen</option>
          <option value="Katolik">Katolik</option>
          <option value="Hindu">Hindu</option>
          <option value="Buddha">Buddha</option>
          <option value="Khonghucu">Khonghucu</option>
        </select>
        <input id="s-wali" placeholder="Nama Orang Tua/Wali" class="px-3 py-2 border rounded-lg text-xs" />
        <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">+ Simpan Siswa</button>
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
            <th class="p-3">Agama</th>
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
              <td class="p-3"><span class="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-medium">${s.agama}</span></td>
              <td class="p-3">${s.nama_wali || '-'}</td>
              <td class="p-3 text-right"><button onclick="deleteItem('siswa', '${s.id}')" class="text-rose-600 hover:underline">Hapus</button></td>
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
    agama: document.getElementById('s-agama').value,
    kelas: kelas,
    nama_wali: document.getElementById('s-wali').value
  });
  saveDB(db);
  showToast(`Siswa ditambahkan ke Kelas ${kelas}`);
  navigate(currentTab);
}

function renderPresensiKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);
  const today = new Date().toISOString().split('T')[0];

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 class="text-sm font-bold text-slate-800">Input Presensi Harian — Kelas ${kelas}</h3>
        <input type="date" id="presensi-tanggal" value="${today}" class="px-3 py-2 border rounded-lg text-xs font-semibold" />
      </div>
      <form onsubmit="simpanPresensi(event, ${kelas})">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">Nama Siswa</th>
              <th class="p-3">Status Kehadiran</th>
            </tr>
          </thead>
          <tbody>
            ${siswaKelas.map(s => `
              <tr class="border-b">
                <td class="p-3 font-semibold">${s.nama_lengkap}</td>
                <td class="p-3 flex gap-4">
                  <label class="flex items-center gap-1"><input type="radio" name="abs-${s.id}" value="H" checked /> Hadir (H)</label>
                  <label class="flex items-center gap-1 text-amber-600"><input type="radio" name="abs-${s.id}" value="S" /> Sakit (S)</label>
                  <label class="flex items-center gap-1 text-blue-600"><input type="radio" name="abs-${s.id}" value="I" /> Izin (I)</label>
                  <label class="flex items-center gap-1 text-rose-600"><input type="radio" name="abs-${s.id}" value="A" /> Alpa (A)</label>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="mt-4 flex justify-end">
          <button type="submit" class="bg-emerald-600 text-white px-5 py-2 rounded-lg text-xs font-semibold">Simpan Presensi</button>
        </div>
      </form>
    </div>
  `;
}

function simpanPresensi(e, kelas) {
  e.preventDefault();
  const db = getDB();
  const tanggal = document.getElementById('presensi-tanggal').value;
  db.siswa.filter(s => s.kelas === kelas).forEach(s => {
    const selected = document.querySelector(`input[name="abs-${s.id}"]:checked`).value;
    db.presensi_siswa = db.presensi_siswa.filter(p => !(p.siswa_id === s.id && p.tanggal === tanggal));
    db.presensi_siswa.push({ siswa_id: s.id, kelas, tanggal, status: selected });
  });
  saveDB(db);
  showToast('Presensi harian tersimpan');
}

function renderPerangkatKelas(el, kelas) {
  const db = getDB();
  const list = db.perangkat_pembelajaran.filter(p => p.kelas === kelas);
  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Unggah Link Google Drive Perangkat Pembelajaran (Kelas ${kelas})</h3>
      <form onsubmit="addPerangkat(event, ${kelas}, null)" class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pp-jenis" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Modul Ajar / RPP">Modul Ajar / RPP</option>
          <option value="ATP">ATP</option>
          <option value="Prota & Promes">Prota & Promes</option>
        </select>
        <input id="pp-mapel" placeholder="Mata Pelajaran" class="px-3 py-2 border rounded-lg text-xs" required />
        <input id="pp-sem" value="Genap 2026/2027" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="url" id="pp-link" placeholder="https://drive.google.com/..." class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2">+ Kirim ke KS</button>
      </form>
    </div>
    ${renderTablePerangkat(list)}
  `;
}

function renderNilaiKelas(el, kelas) {
  const db = getDB();
  const siswaKelas = db.siswa.filter(s => s.kelas === kelas);
  const nilaiKelas = db.nilai_siswa.filter(n => n.kelas === kelas);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Input Nilai Siswa — Kelas ${kelas}</h3>
      <form onsubmit="addNilai(event, ${kelas}, null)" class="grid grid-cols-1 md:grid-cols-8 gap-2 bg-slate-50 p-3 rounded-xl">
        <select id="n-siswa" class="md:col-span-2 px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Siswa Kelas ${kelas} --</option>
          ${siswaKelas.map(s => `<option value="${s.id}">${s.nama_lengkap} (${s.agama})</option>`).join('')}
        </select>
        <select id="n-mapel" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Pendidikan Pancasila">Pend. Pancasila</option>
          <option value="Bahasa Indonesia">Bahasa Indonesia</option>
          <option value="Matematika">Matematika</option>
          <option value="IPAS">IPAS</option>
          <option value="Seni Budaya">Seni Budaya</option>
        </select>
        <input type="number" id="n-tp1" min="0" max="100" placeholder="TP 1" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp2" min="0" max="100" placeholder="TP 2" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp3" min="0" max="100" placeholder="TP 3" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-slm" min="0" max="100" placeholder="Sumatif LM" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-sas" min="0" max="100" placeholder="SAS" class="px-2 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="md:col-span-8 bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2 mt-1">Simpan Nilai</button>
      </form>
    </div>
    ${renderTableNilai(db, nilaiKelas, `Kelas_${kelas}`)}
  `;
}

// =========================================================================
// 6. MODUL GURU MAPEL OLAHRAGA (PJOK) & GURU AGAMA SESUAI PILIHAN AGAMA
// =========================================================================
function renderSelectorKelasMapel() {
  return `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-slate-700">Pilih Jenjang Kelas:</span>
        <div class="flex gap-1.5">
          ${[1,2,3,4,5,6].map(k => `
            <button onclick="selectedMapelKelas = ${k}; navigate('${currentTab}')"
              class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${selectedMapelKelas === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              Kelas ${k}
            </button>
          `).join('')}
        </div>
      </div>
      <span class="text-xs font-semibold px-3 py-1 rounded-full ${currentUser.jenis_guru === 'mapel_agama' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">
        ${currentUser.jenis_guru === 'mapel_agama' ? `Filter Otomatis: Khusus Siswa Beragama ${currentUser.agama}` : 'Mata Pelajaran: PJOK (Semua Siswa)'}
      </span>
    </div>
  `;
}

function renderSiswaMapel(el) {
  const db = getDB();
  const siswaFiltered = getFilteredSiswaForMapel(db, selectedMapelKelas);

  el.innerHTML = `
    ${renderSelectorKelasMapel()}
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">
        Daftar Peserta Didik Kelas ${selectedMapelKelas} — ${currentUser.mapel} (${siswaFiltered.length} Siswa)
      </h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">No</th>
            <th class="p-3">NISN</th>
            <th class="p-3">Nama Lengkap</th>
            <th class="p-3">L/P</th>
            <th class="p-3">Agama</th>
            <th class="p-3">Kelas</th>
          </tr>
        </thead>
        <tbody>
          ${siswaFiltered.length === 0
            ? `<tr><td colspan="6" class="p-5 text-center text-slate-400">Tidak ada siswa ${currentUser.jenis_guru === 'mapel_agama' ? 'beragama ' + currentUser.agama : ''} di Kelas ${selectedMapelKelas}.</td></tr>`
            : siswaFiltered.map((s, i) => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3">${i + 1}</td>
                <td class="p-3">${s.nisn}</td>
                <td class="p-3 font-semibold">${s.nama_lengkap}</td>
                <td class="p-3">${s.jenis_kelamin}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-medium">${s.agama}</span></td>
                <td class="p-3">Kelas ${s.kelas}</td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderPerangkatMapel(el) {
  const db = getDB();
  const list = db.perangkat_pembelajaran.filter(p => p.mata_pelajaran === currentUser.mapel);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Unggah Link Google Drive Perangkat Ajar — ${currentUser.mapel}</h3>
      <form onsubmit="addPerangkat(event, null, '${currentUser.mapel}')" class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pp-kelas-mapel" class="px-3 py-2 border rounded-lg text-xs font-semibold" required>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}">Untuk Kelas ${k}</option>`).join('')}
        </select>
        <select id="pp-jenis" class="px-3 py-2 border rounded-lg text-xs">
          <option value="Modul Ajar / RPP">Modul Ajar / RPP</option>
          <option value="ATP">ATP</option>
          <option value="Prota & Promes">Prota & Promes</option>
        </select>
        <input id="pp-sem" value="Genap 2026/2027" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="url" id="pp-link" placeholder="https://drive.google.com/..." class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2">+ Kirim ke KS</button>
      </form>
    </div>
    ${renderTablePerangkat(list, true)}
  `;
}

function renderNilaiMapel(el) {
  const db = getDB();
  const siswaFiltered = getFilteredSiswaForMapel(db, selectedMapelKelas);
  const nilaiFiltered = db.nilai_siswa.filter(n =>
    n.kelas === selectedMapelKelas && n.mata_pelajaran === currentUser.mapel
  );

  el.innerHTML = `
    ${renderSelectorKelasMapel()}

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">
        Input Nilai ${currentUser.mapel} — Kelas ${selectedMapelKelas}
      </h3>
      <form onsubmit="addNilai(event, ${selectedMapelKelas}, '${currentUser.mapel}')" class="grid grid-cols-1 md:grid-cols-8 gap-2 bg-slate-50 p-3 rounded-xl">
        <select id="n-siswa" class="md:col-span-3 px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Siswa Kelas ${selectedMapelKelas} (${siswaFiltered.length} siswa) --</option>
          ${siswaFiltered.map(s => `<option value="${s.id}">${s.nama_lengkap} (${s.agama})</option>`).join('')}
        </select>
        <input type="number" id="n-tp1" min="0" max="100" placeholder="TP 1" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp2" min="0" max="100" placeholder="TP 2" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-tp3" min="0" max="100" placeholder="TP 3" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-slm" min="0" max="100" placeholder="Sumatif LM" class="px-2 py-2 border rounded-lg text-xs" required />
        <input type="number" id="n-sas" min="0" max="100" placeholder="SAS" class="px-2 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="md:col-span-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2 mt-1">
          Simpan Nilai ${currentUser.mapel}
        </button>
      </form>
    </div>

    ${renderTableNilai(db, nilaiFiltered, `${currentUser.mapel.replace(/\s+/g, '_')}_Kelas_${selectedMapelKelas}`)}
  `;
}

// =========================================================================
// SHARED COMPONENTS & HANDLERS
// =========================================================================
function renderTablePerangkat(list, showKelasCol = false) {
  return `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            ${showKelasCol ? '<th class="p-3">Kelas</th>' : ''}
            <th class="p-3">Jenis Dokumen</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3">Semester / TA</th>
            <th class="p-3">Link Google Drive</th>
            <th class="p-3">Status KS</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(p => `
            <tr class="border-b hover:bg-slate-50">
              ${showKelasCol ? `<td class="p-3 font-bold">Kelas ${p.kelas}</td>` : ''}
              <td class="p-3 font-semibold">${p.jenis_dokumen}</td>
              <td class="p-3">${p.mata_pelajaran}</td>
              <td class="p-3">${p.semester_ta}</td>
              <td class="p-3"><a href="${p.link_drive}" target="_blank" class="text-blue-600 underline font-semibold">Lihat Tautan Drive</a></td>
              <td class="p-3"><span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">${p.status_verifikasi}</span></td>
              <td class="p-3 text-right"><button onclick="deleteItem('perangkat_pembelajaran', '${p.id}')" class="text-rose-600 hover:underline">Hapus</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderTableNilai(db, nilaiList, exportPrefix) {
  return `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex justify-between items-center mb-3">
        <h3 class="text-sm font-bold text-slate-800">Rekapitulasi Nilai</h3>
        <button onclick="exportNilaiExcel('${exportPrefix}')" class="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
          Unduh Excel (.xlsx)
        </button>
      </div>
      <table id="tabel-nilai-export" class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Agama</th>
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
          ${nilaiList.map(n => {
            const sObj = db.siswa.find(s => s.id === n.siswa_id);
            const avgF = (Number(n.tp1) + Number(n.tp2) + Number(n.tp3)) / 3;
            const na = ((avgF * 0.4) + (Number(n.sumatif_lm) * 0.3) + (Number(n.sas) * 0.3)).toFixed(1);
            return `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${sObj ? sObj.nama_lengkap : '-'}</td>
                <td class="p-3">${sObj ? sObj.agama : '-'}</td>
                <td class="p-3">${n.mata_pelajaran}</td>
                <td class="p-3 text-center">${n.tp1}</td>
                <td class="p-3 text-center">${n.tp2}</td>
                <td class="p-3 text-center">${n.tp3}</td>
                <td class="p-3 text-center">${n.sumatif_lm}</td>
                <td class="p-3 text-center">${n.sas}</td>
                <td class="p-3 text-center font-bold text-emerald-700">${na}</td>
                <td class="p-3 text-right no-print"><button onclick="deleteItem('nilai_siswa', '${n.id}')" class="text-rose-600 hover:underline">Hapus</button></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function addPerangkat(e, lockedKelas, lockedMapel) {
  e.preventDefault();
  const db = getDB();
  const kelas = lockedKelas || parseInt(document.getElementById('pp-kelas-mapel').value);
  const mapel = lockedMapel || document.getElementById('pp-mapel').value;

  db.perangkat_pembelajaran.unshift({
    id: 'pp' + Date.now(),
    guru_nama: currentUser.name,
    kelas: kelas,
    jenis_dokumen: document.getElementById('pp-jenis').value,
    mata_pelajaran: mapel,
    semester_ta: document.getElementById('pp-sem').value,
    link_drive: document.getElementById('pp-link').value,
    status_verifikasi: 'Menunggu Pemeriksaan'
  });
  saveDB(db);
  showToast('Tautan perangkat pembelajaran terkirim ke Kepala Sekolah');
  navigate(currentTab);
}

function addNilai(e, kelas, lockedMapel) {
  e.preventDefault();
  const db = getDB();
  const mapel = lockedMapel || document.getElementById('n-mapel').value;
  db.nilai_siswa.push({
    id: 'n' + Date.now(),
    siswa_id: document.getElementById('n-siswa').value,
    kelas: kelas,
    mata_pelajaran: mapel,
    tp1: Number(document.getElementById('n-tp1').value),
    tp2: Number(document.getElementById('n-tp2').value),
    tp3: Number(document.getElementById('n-tp3').value),
    sumatif_lm: Number(document.getElementById('n-slm').value),
    sas: Number(document.getElementById('n-sas').value)
  });
  saveDB(db);
  showToast(`Nilai ${mapel} berhasil disimpan`);
  navigate(currentTab);
}

function exportNilaiExcel(prefix) {
  const table = document.getElementById('tabel-nilai-export');
  const wb = XLSX.utils.table_to_book(table, { sheet: 'Daftar Nilai' });
  XLSX.writeFile(wb, `Nilai_${prefix}.xlsx`);
}

lucide.createIcons();
