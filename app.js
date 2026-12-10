// =========================================================================
// 1. KONFIGURASI SUPABASE (WAJIB DIISI URL & ANON KEY PROYEK ANDA)
// =========================================================================
const SUPABASE_URL = 'https://irfhbkknldsnzxnrbish.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlyZmhia2tubGRzbnp4bnJiaXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMjk0ODYsImV4cCI6MjExMTkwNTQ4Nn0.1E_w7jAFP5iBzThoDR1W7O1nlgl8E6jNxJPiA5ff2Qc';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Client kedua tanpa penyimpanan sesi agar KS bisa membuatkan akun Guru/KS Baru tanpa ter-logout
const accountCreatorClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

// =========================================================================
// 2. STATE APLIKASI & UTILITAS UI
// =========================================================================
let currentUser = null;
let currentTab = 'dashboard';
let selectedMapelKelas = 1;
let monitorKelasFilter = 'ALL';
let currentEditSubmitHandler = null;

// State Filter Nilai Per Semester
let nilaiState = {
  tahunAjaran: '2026/2027',
  semester: 'Semester 1 (Ganjil)',
  mapel: 'Pendidikan Pancasila',
  kelas: 1
};

// State Sub-tab Presensi & Mutasi
let presensiSubTab = 'harian'; // 'harian' | 'mutasi'
let mutasiBulanFilter = '';

// State Filter Surat Masuk / Keluar
let suratJenisFilter = 'ALL'; // 'ALL' | 'Surat Masuk' | 'Surat Keluar'

// State Kenaikan Kelas & Kelulusan (Akhir Semester 2)
let kenaikanKelasFilter = 'ALL'; // 'ALL' | '1'..'6'

// Cache objek untuk menghindari masalah tanda kutip pada atribut HTML
const itemCache = {};

const DAFTAR_MAPEL_WALI = [
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'IPAS',
  'Seni Rupa',
  'Bahasa Inggris',
  'Bahasa Jawa',
  'Koding dan Kecerdasan Artifisial'
];

const DAFTAR_AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Khonghucu'];

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-msg');
  msgEl.textContent = msg;
  toast.classList.remove('hidden', 'border-emerald-500', 'border-rose-500');
  toast.classList.add(isError ? 'border-rose-500' : 'border-emerald-500');
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

function openEditModal(title, fieldsHtml, onSubmitFn) {
  document.getElementById('edit-modal-title').textContent = title;
  document.getElementById('edit-modal-fields').innerHTML = fieldsHtml;
  currentEditSubmitHandler = onSubmitFn;
  document.getElementById('edit-modal').classList.remove('hidden');
  lucide.createIcons();
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
  currentEditSubmitHandler = null;
}

document.getElementById('edit-modal-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (currentEditSubmitHandler) {
    await currentEditSubmitHandler();
  }
});

// =========================================================================
// 2B. UTILITAS CETAK REKAP BULANAN & BLOK TANDA TANGAN RESMI
// =========================================================================
const NAMA_BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function getDefaultMonthString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
mutasiBulanFilter = getDefaultMonthString();

function getMonthRangeAndLabel(yyyyMm) {
  const [yearStr, monthStr] = yyyyMm.split('-');
  const year = parseInt(yearStr, 10);
  const monthIdx = parseInt(monthStr, 10) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const startDate = `${yearStr}-${monthStr}-01`;
  const endDate = `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, '0')}`;
  const bulanLabel = `${NAMA_BULAN_ID[monthIdx]} ${year}`;
  const tanggalAkhirLabel = `${daysInMonth} ${NAMA_BULAN_ID[monthIdx]} ${year}`;
  return { year, monthIdx, daysInMonth, startDate, endDate, bulanLabel, tanggalAkhirLabel };
}

async function fetchSignatureInfo(targetKelas = null) {
  const [{ data: ksList }, { data: guruList }] = await Promise.all([
    supabaseClient.from('kepala_sekolah').select('nama_lengkap, nip').limit(1),
    supabaseClient.from('guru').select('user_id, nama_lengkap, nip_nuptk, jabatan, kelas_ampu')
  ]);

  const ks = (ksList && ksList[0]) || { nama_lengkap: '..........................................', nip: '-' };
  let guruInfo = {
    nama_lengkap: currentUser.name,
    nip_nuptk: '-',
    jabatan: currentUser.jenis_guru === 'wali_kelas' ? `Guru Kelas ${currentUser.kelas}` : `Guru ${currentUser.mapel}`
  };

  if (currentUser.role === 'guru') {
    const found = (guruList || []).find(g => g.user_id === currentUser.id);
    if (found) guruInfo = found;
  } else if (targetKelas && targetKelas !== 'ALL') {
    const wali = (guruList || []).find(g => Number(g.kelas_ampu) === Number(targetKelas));
    if (wali) guruInfo = wali;
    else guruInfo = { nama_lengkap: '..........................................', nip_nuptk: '-', jabatan: `Guru Kelas ${targetKelas}` };
  } else {
    guruInfo = { nama_lengkap: '..........................................', nip_nuptk: '-', jabatan: 'Guru Kelas / Guru Mapel' };
  }

  return { ks, guru: guruInfo };
}

function buildSignatureBlockHtml(ks, guru, tanggalLabel) {
  return `
    <div class="signature-block" style="margin-top: 28px; display: flex; justify-content: space-between; font-size: 12px; line-height: 1.45;">
      <div style="width: 42%; text-align: left;">
        <p>Mengetahui,</p>
        <p>Kepala Sekolah</p>
        <div style="height: 64px;"></div>
        <p style="font-weight: bold; text-decoration: underline;">${escapeHtml(ks.nama_lengkap || '..........................................')}</p>
        <p>NIP. ${escapeHtml(ks.nip || '-')}</p>
      </div>
      <div style="width: 42%; text-align: left;">
        <p>..................., ${escapeHtml(tanggalLabel)}</p>
        <p>${escapeHtml(guru.jabatan || 'Guru Kelas')}</p>
        <div style="height: 64px;"></div>
        <p style="font-weight: bold; text-decoration: underline;">${escapeHtml(guru.nama_lengkap || '..........................................')}</p>
        <p>NIP. ${escapeHtml(guru.nip_nuptk || '-')}</p>
      </div>
    </div>
  `;
}

function buildSingleKsSignatureHtml(ks, tanggalLabel) {
  return `
    <div class="signature-block" style="margin-top: 28px; display: flex; justify-content: flex-end; font-size: 12px; line-height: 1.45;">
      <div style="width: 42%; text-align: left;">
        <p>..................., ${escapeHtml(tanggalLabel)}</p>
        <p>Kepala Sekolah</p>
        <div style="height: 64px;"></div>
        <p style="font-weight: bold; text-decoration: underline;">${escapeHtml(ks.nama_lengkap || '..........................................')}</p>
        <p>NIP. ${escapeHtml(ks.nip || '-')}</p>
      </div>
    </div>
  `;
}

function triggerPrintReport(htmlContent) {
  const sheet = document.getElementById('print-sheet');
  sheet.innerHTML = htmlContent;
  document.body.classList.add('printing-report');
  setTimeout(() => {
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-report');
      sheet.innerHTML = '';
    }, 500);
  }, 150);
}

// =========================================================================
// 2C. FITUR GANTI KATA SANDI (UNTUK KEPALA SEKOLAH & GURU)
// =========================================================================
function openPasswordModal() {
  document.getElementById('new-password-input').value = '';
  document.getElementById('confirm-password-input').value = '';
  document.getElementById('password-modal').classList.remove('hidden');
  lucide.createIcons();
}

function closePasswordModal() {
  document.getElementById('password-modal').classList.add('hidden');
}

document.getElementById('password-modal-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const newPassword = document.getElementById('new-password-input').value;
  const confirmPassword = document.getElementById('confirm-password-input').value;

  if (newPassword !== confirmPassword) {
    return showToast('Konfirmasi kata sandi tidak cocok!', true);
  }

  const btn = document.getElementById('btn-save-password');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const { error } = await supabaseClient.auth.updateUser({ password: newPassword });

  btn.disabled = false;
  btn.textContent = 'Perbarui Kata Sandi';

  if (error) {
    return showToast('Gagal mengganti kata sandi: ' + error.message, true);
  }

  closePasswordModal();
  showToast('Kata sandi akun Anda berhasil diperbarui!');
});

// =========================================================================
// 3. AUTENTIKASI: LOGIN & PEMBUATAN AKUN SUPER ADMIN (KEPALA SEKOLAH)
// =========================================================================
function switchAuthTab(tab) {
  const loginForm = document.getElementById('supabase-login-form');
  const regForm = document.getElementById('register-ks-form');
  const btnLogin = document.getElementById('tab-btn-login');
  const btnReg = document.getElementById('tab-btn-register');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    btnLogin.className = 'py-3 text-emerald-700 border-b-2 border-emerald-600 bg-white';
    btnReg.className = 'py-3 text-slate-500 hover:text-slate-800';
  } else {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    btnReg.className = 'py-3 text-emerald-700 border-b-2 border-emerald-600 bg-white';
    btnLogin.className = 'py-3 text-slate-500 hover:text-slate-800';
  }
}

async function checkInitialSuperAdmin() {
  try {
    const { data, error } = await supabaseClient.rpc('has_super_admin');
    const btnReg = document.getElementById('tab-btn-register');
    const tabsContainer = document.getElementById('auth-tabs');
    if (!error && data === true) {
      btnReg.classList.add('hidden');
      tabsContainer.classList.remove('grid-cols-2');
      tabsContainer.classList.add('grid-cols-1');
    } else {
      btnReg.classList.remove('hidden');
      tabsContainer.classList.remove('grid-cols-1');
      tabsContainer.classList.add('grid-cols-2');
    }
  } catch (err) {
    console.warn('Menunggu konfigurasi Supabase:', err.message);
  }
}
checkInitialSuperAdmin();

document.getElementById('register-ks-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('btn-reg-ks-submit');
  btn.disabled = true;
  btn.textContent = 'Membuat Akun...';

  const nama = document.getElementById('reg-ks-nama').value.trim();
  const nip = document.getElementById('reg-ks-nip').value.trim();
  const email = document.getElementById('reg-ks-email').value.trim();
  const password = document.getElementById('reg-ks-password').value;

  const { data: exists } = await supabaseClient.rpc('has_super_admin');
  if (exists === true) {
    btn.disabled = false;
    btn.textContent = 'Buat Akun Super Admin';
    return alert('Akun Kepala Sekolah sudah terdaftar. Silakan login menggunakan akun tersebut.');
  }

  const { data: authData, error: authErr } = await supabaseClient.auth.signUp({ email, password });
  if (authErr) {
    btn.disabled = false;
    btn.textContent = 'Buat Akun Super Admin';
    return alert('Gagal mendaftar: ' + authErr.message);
  }

  const userId = authData.user.id;
  const { error: profErr } = await supabaseClient.from('profiles').insert({
    id: userId,
    email: email,
    nama_lengkap: nama,
    role: 'super_admin'
  });

  if (profErr) {
    btn.disabled = false;
    btn.textContent = 'Buat Akun Super Admin';
    return alert('Gagal menyimpan profil KS: ' + profErr.message);
  }

  await supabaseClient.from('kepala_sekolah').insert({
    nama_lengkap: nama,
    nip: nip,
    pangkat_golongan: '-',
    periode_menjabat: '-',
    no_hp: '-'
  });

  showToast('Akun Super Admin Kepala Sekolah berhasil dibuat!');
  await loadUserSession(userId);
});

document.getElementById('supabase-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('btn-login-submit');
  btn.disabled = true;
  btn.textContent = 'Memverifikasi...';

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  btn.disabled = false;
  btn.textContent = 'Masuk ke Sistem';

  if (error) return alert('Login gagal: ' + error.message);
  await loadUserSession(data.user.id);
});

async function loadUserSession(userId) {
  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !profile) {
    await supabaseClient.auth.signOut();
    return alert('Akses akun Anda telah dinonaktifkan atau dipindahkan.');
  }

  currentUser = {
    id: profile.id,
    email: profile.email,
    name: profile.nama_lengkap,
    role: profile.role,
    jenis_guru: profile.jenis_guru,
    kelas: profile.kelas_ampu,
    mapel: profile.mapel_ampu,
    agama: profile.agama_ampu
  };

  if (currentUser.jenis_guru === 'wali_kelas') {
    nilaiState.kelas = currentUser.kelas;
    nilaiState.mapel = DAFTAR_MAPEL_WALI[0];
  } else if (currentUser.role === 'guru') {
    nilaiState.kelas = 1;
    nilaiState.mapel = currentUser.mapel;
  }

  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('user-name-display').textContent = currentUser.name;

  let roleLabel = 'Super Admin (Kepala Sekolah)';
  if (currentUser.role === 'guru') {
    if (currentUser.jenis_guru === 'wali_kelas') roleLabel = `Wali Kelas ${currentUser.kelas}`;
    else if (currentUser.jenis_guru === 'mapel_pjok') roleLabel = `Guru Mapel PJOK (Kelas 1–6)`;
    else if (currentUser.jenis_guru === 'mapel_agama') roleLabel = `Guru ${currentUser.mapel} (${currentUser.agama})`;
  }
  document.getElementById('user-role-display').textContent = roleLabel;

  renderSidebar();
  await navigate('dashboard');
}

async function logout() {
  await supabaseClient.auth.signOut();
  currentUser = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  switchAuthTab('login');
  await checkInitialSuperAdmin();
}

// =========================================================================
// 4. NAVIGASI SIDEBAR & ROUTER
// =========================================================================
function renderSidebar() {
  const menuEl = document.getElementById('sidebar-menu');
  let menus = [];

  if (currentUser.role === 'super_admin') {
    menus = [
      { id: 'dashboard', label: 'Dashboard Sekolah', icon: 'layout-dashboard' },
      { id: 'master_data', label: 'Data Master & Akun Guru', icon: 'database' },
      { id: 'pekerjaan_ks', label: 'Pekerjaan KS (RKT/RKJM/ARKAS)', icon: 'briefcase' },
      { id: 'surat_sekolah', label: 'Surat Masuk & Surat Keluar', icon: 'mail' },
      { id: 'supervisi_guru', label: 'Supervisi Guru', icon: 'clipboard-check' },
      { id: 'monitoring_guru', label: 'Monitoring Pekerjaan Guru', icon: 'eye' }
    ];
  } else if (currentUser.jenis_guru === 'wali_kelas') {
    menus = [
      { id: 'dashboard', label: `Dashboard Kelas ${currentUser.kelas}`, icon: 'layout-dashboard' },
      { id: 'siswa_kelas', label: `Data Siswa Kelas ${currentUser.kelas}`, icon: 'users' },
      { id: 'presensi_kelas', label: 'Presensi & Mutasi Siswa', icon: 'calendar-check' },
      { id: 'jurnal_kelas', label: 'Jurnal Mengajar Harian', icon: 'book-open-check' },
      { id: 'perangkat_kelas', label: 'Perangkat Pembelajaran', icon: 'folder-git-2' },
      { id: 'nilai_kelas', label: 'Daftar Nilai (Per Semester)', icon: 'award' }
    ];
  } else {
    menus = [
      { id: 'dashboard', label: `Dashboard ${currentUser.mapel}`, icon: 'layout-dashboard' },
      { id: 'siswa_mapel', label: currentUser.jenis_guru === 'mapel_agama' ? `Siswa (${currentUser.agama})` : 'Daftar Siswa Kelas 1–6', icon: 'users' },
      { id: 'jurnal_mapel', label: 'Jurnal Mengajar Harian', icon: 'book-open-check' },
      { id: 'perangkat_mapel', label: `Perangkat Ajar ${currentUser.mapel}`, icon: 'folder-git-2' },
      { id: 'nilai_mapel', label: `Daftar Nilai ${currentUser.mapel}`, icon: 'award' }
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

async function navigate(tabId) {
  currentTab = tabId;
  document.querySelectorAll('#sidebar-menu button').forEach(b => b.classList.remove('tab-active'));
  const activeBtn = document.getElementById(`nav-${tabId}`);
  if (activeBtn) activeBtn.classList.add('tab-active');

  const container = document.getElementById('main-content');
  container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">Memuat data dari server...</div>`;

  const titles = {
    dashboard: ['Dashboard Utama', 'Ringkasan data sekolah secara real-time'],
    master_data: ['Data Master, Serah Terima KS & Akun Guru', 'Kelola profil Kepala Sekolah, serah terima jabatan, buat akun login Guru, data Siswa, kenaikan kelas/kelulusan, dan Komite'],
    pekerjaan_ks: ['Pekerjaan Kepala Sekolah (RKT, RKJM, RKJP, ARKAS, Visi-Misi)', 'Dokumentasi perencanaan sekolah dalam bentuk uraian teks maupun tautan Google Drive'],
    surat_sekolah: ['Administrasi Surat Masuk & Surat Keluar', 'Buku agenda persuratan sekolah, arsip Google Drive, dan cetak laporan agenda'],
    supervisi_guru: ['Supervisi Akademik Guru', 'Instrumen penilaian perencanaan, pelaksanaan, dan asesmen guru'],
    monitoring_guru: ['Monitoring Pekerjaan & Jurnal Guru', 'Periksa jurnal harian guru, perangkat ajar Google Drive, dan rekap nilai semester'],
    siswa_kelas: [`Manajemen Siswa Kelas ${currentUser.kelas}`, 'Tambah, import Excel, edit, dan hapus data siswa khusus kelas ampuan Anda'],
    presensi_kelas: [`Presensi & Mutasi Siswa Kelas ${currentUser.kelas}`, 'Pencatatan kehadiran harian, rekap bulanan, serta pelaporan mutasi (Agama, L/P, Masuk/Keluar)'],
    jurnal_kelas: [`Jurnal Mengajar Harian — Kelas ${currentUser.kelas}`, 'Catat pelaksanaan pembelajaran harian dan cetak rekap jurnal bulanan'],
    perangkat_kelas: [`Perangkat Pembelajaran Kelas ${currentUser.kelas}`, 'Unggah tautan Google Drive Modul/RPP, TP/ATP, Prota & Promes, serta KKTP'],
    nilai_kelas: [`Daftar Nilai Per Semester — Kelas ${currentUser.kelas}`, 'Atur Tujuan Pembelajaran (TP) tiap mapel, input nilai TP, ASTS, ASAS, Rata-rata, dan cetak kolektif'],
    siswa_mapel: [`Daftar Peserta Didik — ${currentUser.mapel}`, currentUser.jenis_guru === 'mapel_agama' ? `Menampilkan khusus siswa beragama ${currentUser.agama} per kelas` : 'Daftar siswa aktif Kelas 1–6'],
    jurnal_mapel: [`Jurnal Mengajar Harian — ${currentUser.mapel}`, 'Catat jurnal mengajar harian lintas kelas dan cetak rekap bulanan'],
    perangkat_mapel: [`Perangkat Pembelajaran — ${currentUser.mapel}`, 'Unggah tautan Google Drive Modul/RPP, TP/ATP, Prota & Promes, serta KKTP'],
    nilai_mapel: [`Daftar Nilai ${currentUser.mapel} (Per Semester)`, 'Atur Tujuan Pembelajaran (TP) per semester, input nilai TP, ASTS, ASAS, dan cetak kolektif']
  };

  document.getElementById('page-title').textContent = titles[tabId][0];
  document.getElementById('page-subtitle').textContent = titles[tabId][1];

  if (tabId === 'dashboard') await renderDashboard(container);
  else if (tabId === 'master_data') await renderMasterData(container);
  else if (tabId === 'pekerjaan_ks') await renderPekerjaanKS(container);
  else if (tabId === 'surat_sekolah') await renderSuratSekolah(container);
  else if (tabId === 'supervisi_guru') await renderSupervisiGuru(container);
  else if (tabId === 'monitoring_guru') await renderMonitoringGuru(container);
  else if (tabId === 'siswa_kelas') await renderSiswaKelas(container, currentUser.kelas);
  else if (tabId === 'presensi_kelas') await renderPresensiDanMutasi(container, currentUser.kelas);
  else if (tabId === 'jurnal_kelas') await renderJurnalGuru(container, currentUser.kelas, null);
  else if (tabId === 'perangkat_kelas') await renderPerangkatKelas(container, currentUser.kelas);
  else if (tabId === 'nilai_kelas') await renderDaftarNilaiSemester(container, true);
  else if (tabId === 'siswa_mapel') await renderSiswaMapel(container);
  else if (tabId === 'jurnal_mapel') await renderJurnalGuru(container, null, currentUser.mapel);
  else if (tabId === 'perangkat_mapel') await renderPerangkatMapel(container);
  else if (tabId === 'nilai_mapel') await renderDaftarNilaiSemester(container, false);

  lucide.createIcons();
}

async function deleteRecord(table, id) {
  if (!confirm('Apakah Anda yakin ingin menghapus data ini secara permanen?')) return;
  const { error } = await supabaseClient.from(table).delete().eq('id', id);
  if (error) return showToast('Gagal menghapus: ' + error.message, true);
  showToast('Data berhasil dihapus');
  await navigate(currentTab);
}

// =========================================================================
// 5. DASHBOARD
// =========================================================================
async function renderDashboard(el) {
  if (currentUser.role === 'super_admin') {
    const [{ data: siswa }, { data: guru }, { data: surat }, { data: jurnal }] = await Promise.all([
      supabaseClient.from('siswa').select('id, kelas, jenis_kelamin, agama'),
      supabaseClient.from('guru').select('id'),
      supabaseClient.from('surat_sekolah').select('id, jenis_surat'),
      supabaseClient.from('jurnal_guru').select('id')
    ]);

    const sList = siswa || [];
    const gList = guru || [];
    const srList = surat || [];
    const jList = jurnal || [];

    const perKelas = [1, 2, 3, 4, 5, 6].map(k => ({
      kelas: k,
      jumlah: sList.filter(s => s.kelas === k).length
    }));

    el.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Siswa (Kelas 1–6)</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${sList.length}</p>
          <p class="text-[11px] text-slate-500 mt-1">L: ${sList.filter(s => s.jenis_kelamin === 'L').length} | P: ${sList.filter(s => s.jenis_kelamin === 'P').length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Akun Guru</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${gList.length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Surat Masuk / Keluar</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${srList.length}</p>
          <p class="text-[11px] text-slate-500 mt-1">Masuk: ${srList.filter(x => x.jenis_surat === 'Surat Masuk').length} | Keluar: ${srList.filter(x => x.jenis_surat === 'Surat Keluar').length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Jurnal Harian Guru</p>
          <p class="text-3xl font-bold text-amber-600 mt-2">${jList.length}</p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 class="text-sm font-bold text-slate-800 mb-4">Sebaran Jumlah Siswa Per Kelas</h3>
        <div class="grid grid-cols-2 md:grid-cols-6 gap-3">
          ${perKelas.map(item => `
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
              <span class="text-xs font-semibold text-slate-500">KELAS ${item.kelas}</span>
              <p class="text-2xl font-bold text-slate-800 mt-1">${item.jumlah}</p>
              <span class="text-[11px] text-emerald-600">Siswa</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (currentUser.jenis_guru === 'wali_kelas') {
    const k = currentUser.kelas;
    const [{ data: siswaK }, { data: jurnalK }, { data: perangkatK }, { data: tpK }] = await Promise.all([
      supabaseClient.from('siswa').select('id, jenis_kelamin').eq('kelas', k),
      supabaseClient.from('jurnal_guru').select('id').eq('guru_id', currentUser.id),
      supabaseClient.from('perangkat_pembelajaran').select('id').eq('kelas', k),
      supabaseClient.from('tp_mapel').select('id').eq('kelas', k)
    ]);

    const sArr = siswaK || [];
    el.innerHTML = `
      <div class="bg-emerald-900 text-white p-6 rounded-2xl shadow-md">
        <span class="text-xs uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full font-semibold">Wali Kelas ${k}</span>
        <h2 class="text-xl font-bold mt-2">Selamat Datang, ${escapeHtml(currentUser.name)}</h2>
        <p class="text-xs text-emerald-100 mt-1">Kelola data siswa, presensi & laporan mutasi bulanan, jurnal harian, perangkat ajar, dan daftar nilai per semester Kelas ${k}.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Siswa Kelas ${k}</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${sArr.length} Siswa</p>
          <p class="text-[11px] text-slate-500 mt-1">L: ${sArr.filter(s => s.jenis_kelamin === 'L').length} | P: ${sArr.filter(s => s.jenis_kelamin === 'P').length}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Jurnal Mengajar</p>
          <p class="text-3xl font-bold text-amber-600 mt-2">${(jurnalK || []).length} Entri</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat Ajar</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${(perangkatK || []).length} Dokumen</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">TP Terdaftar</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${(tpK || []).length} TP</p>
        </div>
      </div>
    `;
  } else {
    let qSiswa = supabaseClient.from('siswa').select('id');
    if (currentUser.jenis_guru === 'mapel_agama') qSiswa = qSiswa.eq('agama', currentUser.agama);

    const [{ data: siswaAll }, { data: jurnalM }, { data: perangkatM }, { data: tpM }] = await Promise.all([
      qSiswa,
      supabaseClient.from('jurnal_guru').select('id').eq('guru_id', currentUser.id),
      supabaseClient.from('perangkat_pembelajaran').select('id').eq('mata_pelajaran', currentUser.mapel),
      supabaseClient.from('tp_mapel').select('id').eq('mata_pelajaran', currentUser.mapel)
    ]);

    el.innerHTML = `
      <div class="bg-slate-900 text-white p-6 rounded-2xl shadow-md">
        <span class="text-xs uppercase tracking-wider bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full font-semibold">Guru ${escapeHtml(currentUser.mapel)}</span>
        <h2 class="text-xl font-bold mt-2">Selamat Datang, ${escapeHtml(currentUser.name)}</h2>
        <p class="text-xs text-slate-300 mt-1">
          ${currentUser.jenis_guru === 'mapel_agama'
            ? `Sistem otomatis menampilkan peserta didik beragama <b>${escapeHtml(currentUser.agama)}</b> dari Kelas 1 hingga Kelas 6.`
            : 'Anda dapat mengisi jurnal mengajar harian, mengunggah perangkat ajar (termasuk KKTP), serta mengatur TP & daftar nilai per semester untuk Kelas 1–6.'}
        </p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Peserta Didik Ampuan</p>
          <p class="text-3xl font-bold text-slate-800 mt-2">${(siswaAll || []).length} Siswa</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Jurnal Mengajar</p>
          <p class="text-3xl font-bold text-amber-600 mt-2">${(jurnalM || []).length} Entri</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">Perangkat ${escapeHtml(currentUser.mapel)}</p>
          <p class="text-3xl font-bold text-blue-600 mt-2">${(perangkatM || []).length} Dokumen</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-500 uppercase">TP Terdaftar</p>
          <p class="text-3xl font-bold text-emerald-600 mt-2">${(tpM || []).length} TP</p>
        </div>
      </div>
    `;
  }
}

// =========================================================================
// 6. DATA MASTER, SERAH TERIMA JABATAN KS, AKUN GURU & KENAIKAN KELAS
// =========================================================================
async function renderMasterData(el) {
  const [{ data: ksList }, { data: guruList }, { data: komiteList }, { data: siswaList }] = await Promise.all([
    supabaseClient.from('kepala_sekolah').select('*').limit(1),
    supabaseClient.from('guru').select('*').order('created_at', { ascending: true }),
    supabaseClient.from('komite_sekolah').select('*').order('created_at', { ascending: true }),
    supabaseClient.from('siswa').select('*').order('kelas', { ascending: true }).order('nama_lengkap', { ascending: true })
  ]);

  const ks = (ksList && ksList[0]) || { id: null, nama_lengkap: '', nip: '', pangkat_golongan: '', periode_menjabat: '', no_hp: '' };
  const guruArr = guruList || [];
  const siswaArr = siswaList || [];
  const guruDenganAkun = guruArr.filter(g => g.user_id);

  const waliByKelas = {};
  guruArr.forEach(g => {
    if (g.jenis_guru === 'wali_kelas' && g.kelas_ampu) {
      waliByKelas[Number(g.kelas_ampu)] = g.nama_lengkap;
    }
  });

  guruArr.forEach(g => itemCache[`guru_${g.id}`] = g);
  (komiteList || []).forEach(k => itemCache[`komite_${k.id}`] = k);
  siswaArr.forEach(s => itemCache[`siswa_${s.id}`] = s);

  const siswaKenaikan = kenaikanKelasFilter === 'ALL'
    ? siswaArr
    : siswaArr.filter(s => Number(s.kelas) === Number(kenaikanKelasFilter));

  window._kenaikanSiswaList = siswaKenaikan;

  el.innerHTML = `
    <!-- 1. PROFIL KEPALA SEKOLAH -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">1. Profil Kepala Sekolah (Otomatis Tampil di Tanda Tangan Dokumen)</h3>
      <form onsubmit="saveKS(event, '${ks.id || ''}')" class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="text-xs font-semibold text-slate-600">Nama Lengkap & Gelar</label>
          <input id="ks-nama" value="${escapeHtml(ks.nama_lengkap)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" required />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">NIP</label>
          <input id="ks-nip" value="${escapeHtml(ks.nip)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Pangkat / Golongan</label>
          <input id="ks-pangkat" value="${escapeHtml(ks.pangkat_golongan)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Periode Menjabat</label>
          <input id="ks-periode" value="${escapeHtml(ks.periode_menjabat)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Nomor HP</label>
          <input id="ks-hp" value="${escapeHtml(ks.no_hp)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div class="flex items-end">
          <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-semibold">Simpan / Perbarui Profil KS</button>
        </div>
      </form>
    </div>

    <!-- 1B. SERAH TERIMA JABATAN KEPALA SEKOLAH -->
    <div class="bg-amber-50/70 p-6 rounded-xl border border-amber-200 shadow-sm">
      <div class="flex items-start gap-3 mb-4">
        <div class="p-2 bg-amber-100 text-amber-800 rounded-lg shrink-0">
          <i data-lucide="arrow-left-right" class="w-5 h-5"></i>
        </div>
        <div>
          <h3 class="text-base font-bold text-slate-800">Serah Terima Jabatan Kepala Sekolah (Transfer Akun Super Admin)</h3>
          <p class="text-xs text-slate-600 mt-0.5">
            Gunakan fitur ini saat terjadi mutasi atau pergantian Kepala Sekolah. Seluruh data sekolah tetap aman, sementara hak akses <b>Super Admin</b> dipindahkan ke Kepala Sekolah baru.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onsubmit="transferSuperAdminNew(event, '${ks.id || ''}')" class="bg-white p-4 rounded-xl border border-amber-200 space-y-3">
          <h4 class="text-xs font-bold text-slate-800 uppercase tracking-wide border-b pb-2">Opsi A: KS Baru dari Luar Sekolah (Akun Baru)</h4>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input id="tf-new-nama" placeholder="Nama & Gelar KS Baru" class="px-3 py-2 border rounded-lg text-xs" required />
            <input id="tf-new-nip" placeholder="NIP KS Baru" class="px-3 py-2 border rounded-lg text-xs" />
            <input type="email" id="tf-new-email" placeholder="Email Login KS Baru" class="px-3 py-2 border rounded-lg text-xs" required />
            <input type="password" id="tf-new-pass" minlength="6" placeholder="Kata Sandi Baru (min 6)" class="px-3 py-2 border rounded-lg text-xs" required />
          </div>
          <button type="submit" id="btn-tf-new" class="w-full bg-amber-600 hover:bg-amber-700 text-white py-2 rounded-lg text-xs font-semibold transition">
            Transfer Super Admin ke Akun KS Baru
          </button>
        </form>

        <form onsubmit="transferSuperAdminFromGuru(event, '${ks.id || ''}')" class="bg-white p-4 rounded-xl border border-amber-200 space-y-3 flex flex-col justify-between">
          <div class="space-y-3">
            <h4 class="text-xs font-bold text-slate-800 uppercase tracking-wide border-b pb-2">Opsi B: Promosi dari Guru Terdaftar di Sekolah Ini</h4>
            <p class="text-[11px] text-slate-500">Pilih guru yang ditunjuk menjadi Kepala Sekolah / Plt. Email dan kata sandinya tetap menggunakan akun yang sudah ada.</p>
            <select id="tf-guru-select" class="w-full px-3 py-2 border rounded-lg text-xs font-semibold" required>
              <option value="">-- Pilih Akun Guru Penerima Jabatan --</option>
              ${guruDenganAkun.map(g => `<option value="${g.id}|${g.user_id}|${escapeHtml(g.nama_lengkap)}|${escapeHtml(g.nip_nuptk || '')}">${escapeHtml(g.nama_lengkap)} (${escapeHtml(g.email_login)})</option>`).join('')}
            </select>
          </div>
          <button type="submit" id="btn-tf-guru" class="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-lg text-xs font-semibold transition">
            Alihkan Hak Super Admin ke Guru Terpilih
          </button>
        </form>
      </div>
    </div>

    <!-- 2. MANAJEMEN GURU & PEMBUATAN AKUN LOGIN GURU -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="mb-4">
        <h3 class="text-base font-bold text-slate-800">2. Data Guru & Pembuatan Akun Login Guru</h3>
        <p class="text-xs text-slate-500">Kepala Sekolah membuatkan Email dan Kata Sandi agar guru dapat masuk sesuai kelas atau mata pelajarannya.</p>
      </div>

      <form onsubmit="createGuruWithAccount(event)" class="grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-5 bg-slate-50 p-4 rounded-xl border border-slate-200">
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
          ${DAFTAR_AGAMA.map(a => `<option value="${a}">Agama ${a}</option>`).join('')}
        </select>
        <input type="email" id="g-email" placeholder="Email Login Guru" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="password" id="g-password" minlength="6" placeholder="Password (min 6)" class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" id="btn-create-guru" class="md:col-span-6 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold py-2.5">
          + Buat Akun & Simpan Data Guru
        </button>
      </form>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">Nama Guru</th>
              <th class="p-3">NIP/NUPTK</th>
              <th class="p-3">Email Login</th>
              <th class="p-3">Penugasan</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${guruArr.length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada data guru.</td></tr>` :
              guruArr.map(g => {
                const tugas = g.jenis_guru === 'wali_kelas' ? `Wali Kelas ${g.kelas_ampu}` : g.mapel_ampu;
                return `
                  <tr class="border-b hover:bg-slate-50">
                    <td class="p-3 font-semibold">${escapeHtml(g.nama_lengkap)}</td>
                    <td class="p-3">${escapeHtml(g.nip_nuptk || '-')}</td>
                    <td class="p-3 text-blue-700 font-medium">${escapeHtml(g.email_login)}</td>
                    <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">${escapeHtml(tugas)}</span></td>
                    <td class="p-3 text-right space-x-2">
                      <button onclick="editGuru('${g.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                      <button onclick="deleteRecord('guru', '${g.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                    </td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. DATA KOMITE SEKOLAH -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">3. Data Pengurus Komite Sekolah</h3>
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
            ${(komiteList || []).length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada data komite sekolah.</td></tr>` :
              komiteList.map(k => `
                <tr class="border-b hover:bg-slate-50">
                  <td class="p-3 font-semibold">${escapeHtml(k.nama_pengurus)}</td>
                  <td class="p-3">${escapeHtml(k.jabatan_komite)}</td>
                  <td class="p-3">${escapeHtml(k.unsur_perwakilan || '-')}</td>
                  <td class="p-3">${escapeHtml(k.no_hp || '-')}</td>
                  <td class="p-3 text-right space-x-2">
                    <button onclick="editKomite('${k.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('komite_sekolah', '${k.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4. DATA INDUK SELURUH SISWA -->
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">4. Data Induk Seluruh Murid (Kelas 1–6)</h3>
      ${buildFormTambahDanImportSiswaHtml(null)}
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-3">NISN</th>
              <th class="p-3">Nama Murid</th>
              <th class="p-3">Tempat, Tgl Lahir</th>
              <th class="p-3">L/P</th>
              <th class="p-3">Kelas</th>
              <th class="p-3">Nama Orang Tua</th>
              <th class="p-3">Alamat Rumah</th>
              <th class="p-3">Nomor HP</th>
              <th class="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${siswaArr.length === 0 ? `<tr><td colspan="9" class="p-4 text-center text-slate-400">Belum ada data murid.</td></tr>` :
              siswaArr.map(s => `
                <tr class="border-b hover:bg-slate-50">
                  <td class="p-3">${escapeHtml(s.nisn)}</td>
                  <td class="p-3 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                  <td class="p-3 whitespace-nowrap">${escapeHtml(formatTempatTanggalLahir(s))}</td>
                  <td class="p-3">${escapeHtml(s.jenis_kelamin)}</td>
                  <td class="p-3"><span class="px-2 py-0.5 bg-slate-200 rounded font-semibold">Kelas ${s.kelas}</span></td>
                  <td class="p-3">${escapeHtml(s.nama_wali || '-')}</td>
                  <td class="p-3 max-w-xs">${escapeHtml(s.alamat || '-')}</td>
                  <td class="p-3 whitespace-nowrap">${escapeHtml(s.no_hp || '-')}</td>
                  <td class="p-3 text-right space-x-2 whitespace-nowrap">
                    <button onclick="editSiswa('${s.id}', true)" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('siswa', '${s.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 5. PROSES KENAIKAN KELAS (KELAS 1-5) & KELULUSAN (KELAS 6) AKHIR SEMESTER 2 -->
    <div class="bg-emerald-50/50 p-6 rounded-xl border border-emerald-200 shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div class="flex items-start gap-3">
          <div class="p-2 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
            <i data-lucide="graduation-cap" class="w-5 h-5"></i>
          </div>
          <div>
            <h3 class="text-base font-bold text-slate-800">5. Proses Kenaikan Kelas (Kelas 1–5) & Kelulusan (Kelas 6) — Akhir Semester 2</h3>
            <p class="text-xs text-slate-600 mt-0.5">
              Murid <b>Kelas 1–5</b> yang diproses otomatis pindah ke kelas berikutnya sesuai <b>Wali Kelas</b> tujuan tanpa impor ulang, sedangkan murid <b>Kelas 6</b> yang lulus otomatis dihapus dari daftar siswa aktif.
            </p>
          </div>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-emerald-200 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold text-slate-700">Filter Kelas:</span>
          <select onchange="kenaikanKelasFilter = this.value; navigate('master_data')" class="px-3 py-1.5 border rounded-lg text-xs font-semibold bg-slate-50">
            <option value="ALL" ${kenaikanKelasFilter === 'ALL' ? 'selected' : ''}>Semua Kelas (1–6)</option>
            ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${kenaikanKelasFilter === String(k) ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
          </select>
          <button type="button" onclick="setAksiMassalKenaikan('AUTO')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
            Set Semua: Naik Kelas / Lulus
          </button>
          <button type="button" onclick="setAksiMassalKenaikan('TINGGAL')" class="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-xs font-semibold">
            Set Semua: Tinggal Kelas
          </button>
        </div>

        <button type="button" id="btn-proses-kenaikan" onclick="prosesKenaikanKelasDanKelulusan()"
          class="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow transition">
          <i data-lucide="check-circle-2" class="w-4 h-4"></i> Proses Kenaikan Kelas & Kelulusan Terpilih
        </button>
      </div>

      <div class="overflow-x-auto bg-white rounded-xl border border-slate-200">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-700 border-b">
              <th class="p-3 w-10 text-center">
                <input type="checkbox" id="chk-all-kenaikan" checked onchange="toggleAllKenaikanCheckboxes(this.checked)" />
              </th>
              <th class="p-3">NISN</th>
              <th class="p-3">Nama Murid</th>
              <th class="p-3 text-center">Kelas Saat Ini</th>
              <th class="p-3">Tujuan / Wali Kelas Baru</th>
              <th class="p-3 w-48">Keputusan Akhir Sem. 2</th>
            </tr>
          </thead>
          <tbody>
            ${siswaKenaikan.length === 0 ? `<tr><td colspan="6" class="p-4 text-center text-slate-400">Tidak ada data murid pada filter kelas ini.</td></tr>` :
              siswaKenaikan.map(s => {
                const klsNum = Number(s.kelas);
                const isKelas6 = klsNum === 6;
                const nextKelas = klsNum + 1;
                const waliTujuan = isKelas6
                  ? '<span class="text-rose-700 font-semibold">Lulus (Dihapus dari Siswa Aktif)</span>'
                  : `Kelas <b>${nextKelas}</b> — Wali: <b>${escapeHtml(waliByKelas[nextKelas] || 'Belum Diatur')}</b>`;

                return `
                  <tr class="border-b hover:bg-slate-50">
                    <td class="p-3 text-center">
                      <input type="checkbox" class="chk-siswa-kenaikan" value="${s.id}" checked />
                    </td>
                    <td class="p-3">${escapeHtml(s.nisn)}</td>
                    <td class="p-3 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                    <td class="p-3 text-center"><span class="px-2 py-0.5 bg-slate-200 rounded font-bold">Kelas ${klsNum}</span></td>
                    <td class="p-3">${waliTujuan}</td>
                    <td class="p-3">
                      <select id="aksi-kenaikan-${s.id}" class="aksi-kenaikan-select px-2.5 py-1.5 border rounded-lg text-xs font-semibold ${isKelas6 ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}">
                        ${isKelas6
                          ? `<option value="LULUS" selected>Lulus (Hapus Data)</option>
                             <option value="TINGGAL">Tinggal di Kelas 6</option>`
                          : `<option value="NAIK" selected>Naik ke Kelas ${nextKelas}</option>
                             <option value="TINGGAL">Tinggal di Kelas ${klsNum}</option>`
                        }
                      </select>
                    </td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function toggleAllKenaikanCheckboxes(checked) {
  document.querySelectorAll('input.chk-siswa-kenaikan').forEach(chk => {
    chk.checked = checked;
  });
}

function setAksiMassalKenaikan(mode) {
  document.querySelectorAll('select.aksi-kenaikan-select').forEach(sel => {
    if (mode === 'TINGGAL') {
      sel.value = 'TINGGAL';
    } else {
      const hasLulus = Array.from(sel.options).some(o => o.value === 'LULUS');
      sel.value = hasLulus ? 'LULUS' : 'NAIK';
    }
  });
}

async function prosesKenaikanKelasDanKelulusan() {
  const list = window._kenaikanSiswaList || [];
  const selectedIds = Array.from(document.querySelectorAll('input.chk-siswa-kenaikan:checked')).map(c => c.value);

  if (selectedIds.length === 0) {
    return showToast('Pilih minimal satu murid terlebih dahulu.', true);
  }

  let countNaik = 0;
  let countLulus = 0;
  let countTinggal = 0;

  const toPromote = [];
  const toGraduateIds = [];

  for (const id of selectedIds) {
    const s = list.find(item => String(item.id) === String(id)) || itemCache[`siswa_${id}`];
    if (!s) continue;
    const sel = document.getElementById(`aksi-kenaikan-${id}`);
    const aksi = sel ? sel.value : (Number(s.kelas) === 6 ? 'LULUS' : 'NAIK');

    if (aksi === 'TINGGAL') {
      countTinggal++;
    } else if (aksi === 'LULUS' || Number(s.kelas) === 6) {
      countLulus++;
      toGraduateIds.push(s.id);
    } else {
      countNaik++;
      toPromote.push({ id: s.id, nextKelas: Number(s.kelas) + 1 });
    }
  }

  const ringkasan = [
    `• Murid Naik Kelas (otomatis pindah ke kelas & Wali Kelas baru): ${countNaik} murid`,
    `• Murid Kelas 6 Lulus (otomatis dihapus dari aplikasi): ${countLulus} murid`,
    `• Murid Tinggal Kelas (tetap di kelas saat ini): ${countTinggal} murid`
  ].join('\n');

  if (!confirm(`KONFIRMASI PROSES AKHIR SEMESTER 2:\n\n${ringkasan}\n\nData murid lulus akan dihapus permanen dari daftar siswa aktif. Lanjutkan?`)) {
    return;
  }

  const btn = document.getElementById('btn-proses-kenaikan');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Memproses Kenaikan & Kelulusan...';
  }

  try {
    for (const item of toPromote) {
      const { error } = await supabaseClient
        .from('siswa')
        .update({ kelas: item.nextKelas })
        .eq('id', item.id);
      if (error) throw error;
    }

    if (toGraduateIds.length > 0) {
      await supabaseClient.from('presensi_siswa').delete().in('siswa_id', toGraduateIds);
      await supabaseClient.from('nilai_semester').delete().in('siswa_id', toGraduateIds);
      const { error: delErr } = await supabaseClient
        .from('siswa')
        .delete()
        .in('id', toGraduateIds);
      if (delErr) throw delErr;
    }

    showToast(`Selesai! Naik kelas: ${countNaik}, Lulus (dihapus): ${countLulus}, Tinggal kelas: ${countTinggal}.`);
    await navigate('master_data');
  } catch (err) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Proses Kenaikan Kelas & Kelulusan Terpilih';
    }
    showToast('Gagal memproses kenaikan kelas/kelulusan: ' + err.message, true);
  }
}

// =========================================================================
// HANDLER SERAH TERIMA JABATAN KEPALA SEKOLAH (TRANSFER SUPER ADMIN)
// =========================================================================
async function transferSuperAdminNew(e, ksRecordId) {
  e.preventDefault();
  const namaBaru = document.getElementById('tf-new-nama').value.trim();
  const nipBaru = document.getElementById('tf-new-nip').value.trim();
  const emailBaru = document.getElementById('tf-new-email').value.trim();
  const passBaru = document.getElementById('tf-new-pass').value;

  if (!confirm(`PERINGATAN SERAH TERIMA JABATAN:\n\nHak akses Super Admin akan dipindahkan ke:\nNama: ${namaBaru}\nEmail: ${emailBaru}\n\nAkun Anda saat ini (${currentUser.email}) akan otomatis keluar dan tidak lagi memiliki akses Super Admin. Lanjutkan?`)) {
    return;
  }

  const btn = document.getElementById('btn-tf-new');
  btn.disabled = true;
  btn.textContent = 'Memproses Serah Terima...';

  const { data: authRes, error: authErr } = await accountCreatorClient.auth.signUp({
    email: emailBaru,
    password: passBaru
  });

  if (authErr) {
    btn.disabled = false;
    btn.textContent = 'Transfer Super Admin ke Akun KS Baru';
    return alert('Gagal membuat akun Kepala Sekolah baru: ' + authErr.message);
  }

  const newKsUserId = authRes.user.id;

  const { error: profErr } = await supabaseClient.from('profiles').insert({
    id: newKsUserId,
    email: emailBaru,
    nama_lengkap: namaBaru,
    role: 'super_admin'
  });

  if (profErr) {
    btn.disabled = false;
    btn.textContent = 'Transfer Super Admin ke Akun KS Baru';
    return alert('Gagal menetapkan hak Super Admin baru: ' + profErr.message);
  }

  const ksPayload = {
    nama_lengkap: namaBaru,
    nip: nipBaru,
    pangkat_golongan: '-',
    periode_menjabat: new Date().getFullYear() + ' - Sekarang',
    no_hp: '-'
  };
  if (ksRecordId) {
    await supabaseClient.from('kepala_sekolah').update(ksPayload).eq('id', ksRecordId);
  } else {
    await supabaseClient.from('kepala_sekolah').insert(ksPayload);
  }

  await supabaseClient.from('profiles').delete().eq('id', currentUser.id);

  alert(`Serah terima jabatan berhasil!\nSilakan login kembali menggunakan akun Kepala Sekolah baru:\nEmail: ${emailBaru}`);
  await logout();
}

async function transferSuperAdminFromGuru(e, ksRecordId) {
  e.preventDefault();
  const rawVal = document.getElementById('tf-guru-select').value;
  if (!rawVal) return;

  const [guruTableId, guruUserId, namaBaru, nipBaru] = rawVal.split('|');

  if (!confirm(`PERINGATAN SERAH TERIMA JABATAN:\n\nGuru "${namaBaru}" akan diangkat menjadi Super Admin (Kepala Sekolah) baru, dan akses Super Admin Anda (${currentUser.email}) akan dicabut.\n\nLanjutkan?`)) {
    return;
  }

  const btn = document.getElementById('btn-tf-guru');
  btn.disabled = true;
  btn.textContent = 'Mengalihkan Hak Akses...';

  const { error: upErr } = await supabaseClient.from('profiles').update({
    role: 'super_admin',
    jenis_guru: null,
    kelas_ampu: null,
    mapel_ampu: null,
    agama_ampu: null
  }).eq('id', guruUserId);

  if (upErr) {
    btn.disabled = false;
    btn.textContent = 'Alihkan Hak Super Admin ke Guru Terpilih';
    return alert('Gagal mengalihkan hak akses: ' + upErr.message);
  }

  const ksPayload = {
    nama_lengkap: namaBaru,
    nip: nipBaru || '-',
    periode_menjabat: new Date().getFullYear() + ' - Sekarang'
  };
  if (ksRecordId) {
    await supabaseClient.from('kepala_sekolah').update(ksPayload).eq('id', ksRecordId);
  } else {
    await supabaseClient.from('kepala_sekolah').insert(ksPayload);
  }

  await supabaseClient.from('guru').delete().eq('id', guruTableId);
  await supabaseClient.from('profiles').delete().eq('id', currentUser.id);

  alert(`Serah terima jabatan berhasil!\n"${namaBaru}" kini resmi menjadi Super Admin. Silakan login menggunakan akun tersebut.`);
  await logout();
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

async function saveKS(e, existingId) {
  e.preventDefault();
  const payload = {
    nama_lengkap: document.getElementById('ks-nama').value,
    nip: document.getElementById('ks-nip').value,
    pangkat_golongan: document.getElementById('ks-pangkat').value,
    periode_menjabat: document.getElementById('ks-periode').value,
    no_hp: document.getElementById('ks-hp').value
  };
  const { error } = existingId
    ? await supabaseClient.from('kepala_sekolah').update(payload).eq('id', existingId)
    : await supabaseClient.from('kepala_sekolah').insert(payload);

  if (error) return showToast('Gagal menyimpan profil KS: ' + error.message, true);
  showToast('Profil Kepala Sekolah berhasil disimpan');
}

async function createGuruWithAccount(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-create-guru');
  btn.disabled = true;
  btn.textContent = 'Mendaftarkan Akun Guru...';

  const nama = document.getElementById('g-nama').value.trim();
  const nip = document.getElementById('g-nip').value.trim();
  const jenis = document.getElementById('g-jenis').value;
  const email = document.getElementById('g-email').value.trim();
  const password = document.getElementById('g-password').value;

  const kelasVal = jenis === 'wali_kelas' ? parseInt(document.getElementById('g-kelas').value) : null;
  const agamaVal = jenis === 'mapel_agama' ? document.getElementById('g-agama').value : null;
  const mapelVal = jenis === 'mapel_pjok' ? 'PJOK' : (jenis === 'mapel_agama' ? `Pendidikan Agama ${agamaVal}` : null);
  const jabatanVal = jenis === 'wali_kelas' ? `Wali Kelas ${kelasVal}` : `Guru ${mapelVal}`;

  const { data: authRes, error: authErr } = await accountCreatorClient.auth.signUp({ email, password });
  if (authErr) {
    btn.disabled = false;
    btn.textContent = '+ Buat Akun & Simpan Data Guru';
    return alert('Gagal membuat akun login guru: ' + authErr.message);
  }

  const newUserId = authRes.user.id;

  const { error: profErr } = await supabaseClient.from('profiles').insert({
    id: newUserId,
    email: email,
    nama_lengkap: nama,
    role: 'guru',
    jenis_guru: jenis,
    kelas_ampu: kelasVal,
    mapel_ampu: mapelVal,
    agama_ampu: agamaVal
  });

  if (profErr) {
    btn.disabled = false;
    btn.textContent = '+ Buat Akun & Simpan Data Guru';
    return alert('Gagal menyimpan hak akses guru: ' + profErr.message);
  }

  await supabaseClient.from('guru').insert({
    user_id: newUserId,
    nama_lengkap: nama,
    nip_nuptk: nip,
    jenis_guru: jenis,
    jabatan: jabatanVal,
    email_login: email,
    kelas_ampu: kelasVal,
    mapel_ampu: mapelVal,
    agama_ampu: agamaVal
  });

  showToast(`Akun login untuk ${nama} berhasil dibuat!`);
  await navigate('master_data');
}

function editGuru(id) {
  const g = itemCache[`guru_${id}`];
  if (!g) return;
  openEditModal('Edit Data & Penugasan Guru', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Nama Lengkap & Gelar</label>
      <input id="edit-g-nama" value="${escapeHtml(g.nama_lengkap)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">NIP / NUPTK</label>
      <input id="edit-g-nip" value="${escapeHtml(g.nip_nuptk || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Jenis Penugasan</label>
      <select id="edit-g-jenis" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
        <option value="wali_kelas" ${g.jenis_guru === 'wali_kelas' ? 'selected' : ''}>Wali Kelas (1–6)</option>
        <option value="mapel_pjok" ${g.jenis_guru === 'mapel_pjok' ? 'selected' : ''}>Guru Mapel PJOK</option>
        <option value="mapel_agama" ${g.jenis_guru === 'mapel_agama' ? 'selected' : ''}>Guru Mapel Agama</option>
      </select>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Kelas Ampu (Jika Wali Kelas)</label>
        <select id="edit-g-kelas" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${g.kelas_ampu === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Agama (Jika Guru Agama)</label>
        <select id="edit-g-agama" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          ${DAFTAR_AGAMA.map(a => `<option value="${a}" ${g.agama_ampu === a ? 'selected' : ''}>${a}</option>`).join('')}
        </select>
      </div>
    </div>
  `, async () => {
    const nama = document.getElementById('edit-g-nama').value;
    const nip = document.getElementById('edit-g-nip').value;
    const jenis = document.getElementById('edit-g-jenis').value;
    const kelasVal = jenis === 'wali_kelas' ? parseInt(document.getElementById('edit-g-kelas').value) : null;
    const agamaVal = jenis === 'mapel_agama' ? document.getElementById('edit-g-agama').value : null;
    const mapelVal = jenis === 'mapel_pjok' ? 'PJOK' : (jenis === 'mapel_agama' ? `Pendidikan Agama ${agamaVal}` : null);
    const jabatanVal = jenis === 'wali_kelas' ? `Wali Kelas ${kelasVal}` : `Guru ${mapelVal}`;

    await supabaseClient.from('guru').update({
      nama_lengkap: nama,
      nip_nuptk: nip,
      jenis_guru: jenis,
      jabatan: jabatanVal,
      kelas_ampu: kelasVal,
      mapel_ampu: mapelVal,
      agama_ampu: agamaVal
    }).eq('id', g.id);

    if (g.user_id) {
      await supabaseClient.from('profiles').update({
        nama_lengkap: nama,
        jenis_guru: jenis,
        kelas_ampu: kelasVal,
        mapel_ampu: mapelVal,
        agama_ampu: agamaVal
      }).eq('id', g.user_id);
    }

    closeEditModal();
    showToast('Data guru diperbarui');
    await navigate('master_data');
  });
}

async function addKomite(e) {
  e.preventDefault();
  const { error } = await supabaseClient.from('komite_sekolah').insert({
    nama_pengurus: document.getElementById('k-nama').value,
    jabatan_komite: document.getElementById('k-jabatan').value,
    unsur_perwakilan: document.getElementById('k-unsur').value,
    no_hp: document.getElementById('k-hp').value
  });
  if (error) return showToast('Gagal menambah komite: ' + error.message, true);
  showToast('Pengurus komite ditambahkan');
  await navigate('master_data');
}

function editKomite(id) {
  const k = itemCache[`komite_${id}`];
  if (!k) return;
  openEditModal('Edit Pengurus Komite Sekolah', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Nama Pengurus</label>
      <input id="edit-k-nama" value="${escapeHtml(k.nama_pengurus)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Jabatan Komite</label>
      <input id="edit-k-jabatan" value="${escapeHtml(k.jabatan_komite)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Unsur Perwakilan</label>
      <input id="edit-k-unsur" value="${escapeHtml(k.unsur_perwakilan || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">No. HP</label>
      <input id="edit-k-hp" value="${escapeHtml(k.no_hp || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
  `, async () => {
    await supabaseClient.from('komite_sekolah').update({
      nama_pengurus: document.getElementById('edit-k-nama').value,
      jabatan_komite: document.getElementById('edit-k-jabatan').value,
      unsur_perwakilan: document.getElementById('edit-k-unsur').value,
      no_hp: document.getElementById('edit-k-hp').value
    }).eq('id', k.id);
    closeEditModal();
    showToast('Data komite diperbarui');
    await navigate('master_data');
  });
}

// =========================================================================
// 7. PEKERJAAN KEPALA SEKOLAH (RKT, RKJM, RKJP, ARKAS, VISI-MISI)
// =========================================================================
const KATEGORI_PEKERJAAN_KS = [
  'Visi & Misi Sekolah',
  'RKJP (Rencana Kerja Jangka Panjang)',
  'RKJM (Rencana Kerja Jangka Menengah)',
  'RKT (Rencana Kerja Tahunan)',
  'ARKAS / Rencana Anggaran',
  'SK Pembagian Tugas & Program Kerja',
  'Rapat Komite & Evaluasi Pendidikan'
];

async function renderPekerjaanKS(el) {
  const { data: list } = await supabaseClient.from('pekerjaan_ks').select('*').order('tanggal', { ascending: false });
  (list || []).forEach(p => itemCache[`pks_${p.id}`] = p);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-1">Tambah Dokumen / Pekerjaan Kepala Sekolah</h3>
      <p class="text-xs text-slate-500 mb-4">Mendukung RKT, RKJM, RKJP, ARKAS, Visi-Misi, maupun SK. Anda dapat mengisi uraian teks langsung, tautan Google Drive, atau keduanya.</p>
      <form onsubmit="addPekerjaanKS(event)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Jenis Dokumen / Perencanaan</label>
          <select id="pks-kat" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold">
            ${KATEGORI_PEKERJAAN_KS.map(k => `<option value="${k}">${k}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Judul Dokumen / Tahun</label>
          <input id="pks-judul" placeholder="Contoh: RKT Tahun 2026/2027" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Nomor Dokumen / SK (Opsional)</label>
          <input id="pks-nomor" placeholder="Nomor SK / Dokumen" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Tanggal Penetapan</label>
          <input type="date" id="pks-tgl" value="${new Date().toISOString().split('T')[0]}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Link Google Drive Dokumen (Opsional)</label>
          <input type="url" id="pks-link" placeholder="https://drive.google.com/..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Keterangan Singkat (Opsional)</label>
          <input id="pks-ket" placeholder="Catatan ringkas atau status pengesahan" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div class="md:col-span-4">
          <label class="text-[11px] font-semibold text-slate-600">Isi Teks Dokumen (Visi-Misi / Ringkasan RKT / RKJM / RKJP / ARKAS)</label>
          <textarea id="pks-teks" rows="4" placeholder="Tuliskan teks Visi-Misi sekolah, butir-butir RKT/RKJM/RKJP, atau rincian ARKAS di sini jika tidak hanya menggunakan link Drive..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs"></textarea>
        </div>
        <div class="md:col-span-4 flex justify-end">
          <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg text-xs font-semibold">
            + Simpan Dokumen Kepala Sekolah
          </button>
        </div>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Arsip Dokumen Perencanaan & Pekerjaan Kepala Sekolah</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal</th>
            <th class="p-3">Kategori</th>
            <th class="p-3">Judul & Nomor</th>
            <th class="p-3">Isi Teks / Keterangan</th>
            <th class="p-3">Tautan Drive</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(list || []).length === 0 ? `<tr><td colspan="6" class="p-4 text-center text-slate-400">Belum ada pekerjaan kepala sekolah yang dicatat.</td></tr>` :
            list.map(p => `
              <tr class="border-b hover:bg-slate-50 align-top">
                <td class="p-3 whitespace-nowrap">${escapeHtml(p.tanggal)}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">${escapeHtml(p.kategori)}</span></td>
                <td class="p-3">
                  <div class="font-bold text-slate-800">${escapeHtml(p.judul_kegiatan)}</div>
                  <div class="text-[11px] text-slate-500">No: ${escapeHtml(p.nomor_dokumen || '-')}</div>
                </td>
                <td class="p-3 max-w-md">
                  ${p.isi_teks ? `<div class="whitespace-pre-line text-slate-700 bg-slate-50 p-2 rounded border border-slate-200 max-h-28 overflow-y-auto">${escapeHtml(p.isi_teks)}</div>` : ''}
                  ${p.keterangan ? `<div class="text-[11px] text-slate-500 mt-1">${escapeHtml(p.keterangan)}</div>` : (!p.isi_teks ? '-' : '')}
                </td>
                <td class="p-3 whitespace-nowrap">
                  ${p.link_dokumen ? `<a href="${escapeHtml(p.link_dokumen)}" target="_blank" class="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded font-semibold hover:bg-emerald-100"><i data-lucide="external-link" class="w-3 h-3"></i> Buka Drive</a>` : '<span class="text-slate-400">-</span>'}
                </td>
                <td class="p-3 text-right space-x-2 whitespace-nowrap">
                  ${p.isi_teks ? `<button onclick="cetakDokumenTeksKS('${p.id}')" class="text-emerald-700 hover:underline font-semibold">Cetak</button>` : ''}
                  <button onclick="editPekerjaanKS('${p.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                  <button onclick="deleteRecord('pekerjaan_ks', '${p.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addPekerjaanKS(e) {
  e.preventDefault();
  const { error } = await supabaseClient.from('pekerjaan_ks').insert({
    kategori: document.getElementById('pks-kat').value,
    judul_kegiatan: document.getElementById('pks-judul').value,
    nomor_dokumen: document.getElementById('pks-nomor').value,
    tanggal: document.getElementById('pks-tgl').value,
    link_dokumen: document.getElementById('pks-link').value,
    keterangan: document.getElementById('pks-ket').value,
    isi_teks: document.getElementById('pks-teks').value
  });
  if (error) return showToast('Gagal menyimpan: ' + error.message, true);
  showToast('Dokumen Kepala Sekolah tersimpan');
  await navigate('pekerjaan_ks');
}

function editPekerjaanKS(id) {
  const p = itemCache[`pks_${id}`];
  if (!p) return;
  openEditModal('Edit Dokumen Kepala Sekolah', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Kategori</label>
      <select id="edit-pks-kat" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold">
        ${KATEGORI_PEKERJAAN_KS.map(k => `<option value="${k}" ${p.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
        ${!KATEGORI_PEKERJAAN_KS.includes(p.kategori) ? `<option value="${escapeHtml(p.kategori)}" selected>${escapeHtml(p.kategori)}</option>` : ''}
      </select>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Judul Dokumen / Kegiatan</label>
      <input id="edit-pks-judul" value="${escapeHtml(p.judul_kegiatan)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Nomor Dokumen / SK</label>
        <input id="edit-pks-nomor" value="${escapeHtml(p.nomor_dokumen || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Tanggal</label>
        <input type="date" id="edit-pks-tgl" value="${escapeHtml(p.tanggal)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Link Google Drive (Opsional)</label>
      <input id="edit-pks-link" value="${escapeHtml(p.link_dokumen || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Isi Teks Dokumen</label>
      <textarea id="edit-pks-teks" rows="4" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">${escapeHtml(p.isi_teks || '')}</textarea>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Keterangan Singkat</label>
      <input id="edit-pks-ket" value="${escapeHtml(p.keterangan || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
  `, async () => {
    await supabaseClient.from('pekerjaan_ks').update({
      kategori: document.getElementById('edit-pks-kat').value,
      judul_kegiatan: document.getElementById('edit-pks-judul').value,
      nomor_dokumen: document.getElementById('edit-pks-nomor').value,
      tanggal: document.getElementById('edit-pks-tgl').value,
      link_dokumen: document.getElementById('edit-pks-link').value,
      isi_teks: document.getElementById('edit-pks-teks').value,
      keterangan: document.getElementById('edit-pks-ket').value
    }).eq('id', p.id);
    closeEditModal();
    showToast('Dokumen diperbarui');
    await navigate('pekerjaan_ks');
  });
}

async function cetakDokumenTeksKS(id) {
  const p = itemCache[`pks_${id}`];
  if (!p) return;
  const sig = await fetchSignatureInfo(null);
  const html = `
    <div style="padding: 16px 24px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 18px;">
        <h2 style="font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 0;">${escapeHtml(p.kategori)}</h2>
        <p style="font-size: 13px; font-weight: bold; margin: 4px 0 0 0;">${escapeHtml(p.judul_kegiatan)}</p>
        ${p.nomor_dokumen ? `<p style="font-size: 11px; margin: 2px 0 0 0;">Nomor: ${escapeHtml(p.nomor_dokumen)}</p>` : ''}
      </div>
      <div style="font-size: 12px; line-height: 1.65; white-space: pre-line; text-align: justify;">${escapeHtml(p.isi_teks || '')}</div>
      ${buildSingleKsSignatureHtml(sig.ks, p.tanggal)}
    </div>
  `;
  triggerPrintReport(html);
}

// =========================================================================
// 7B. ADMINISTRASI SURAT MASUK & SURAT KELUAR (SUPER ADMIN / KS)
// =========================================================================
async function renderSuratSekolah(el) {
  let query = supabaseClient.from('surat_sekolah').select('*').order('tanggal_terima_kirim', { ascending: false }).order('created_at', { ascending: false });
  if (suratJenisFilter !== 'ALL') {
    query = query.eq('jenis_surat', suratJenisFilter);
  }
  const { data: list } = await query;
  (list || []).forEach(s => itemCache[`surat_${s.id}`] = s);

  const today = new Date().toISOString().split('T')[0];

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-3">Catat Agenda Surat Masuk / Surat Keluar</h3>
      <form onsubmit="addSuratSekolah(event)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Jenis Surat</label>
          <select id="sr-jenis" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold">
            <option value="Surat Masuk">Surat Masuk</option>
            <option value="Surat Keluar">Surat Keluar</option>
          </select>
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Nomor Agenda</label>
          <input id="sr-agenda" placeholder="Contoh: 001/SM/2026" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Nomor Surat</label>
          <input id="sr-nomor" placeholder="Nomor Resmi Surat" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Tanggal Surat</label>
          <input type="date" id="sr-tgl-surat" value="${today}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Tanggal Diterima / Dikirim</label>
          <input type="date" id="sr-tgl-tk" value="${today}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Pengirim (Masuk) / Tujuan (Keluar)</label>
          <input id="sr-pihak" placeholder="Contoh: Dinas Pendidikan Kab." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Perihal / Isi Ringkas Surat</label>
          <input id="sr-perihal" placeholder="Perihal surat" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Link Scan / Arsip Google Drive (Opsional)</label>
          <input type="url" id="sr-link" placeholder="https://drive.google.com/..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Keterangan / Disposisi</label>
          <input id="sr-ket" placeholder="Catatan tindak lanjut / disposisi KS" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div class="md:col-span-4 flex justify-end">
          <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg text-xs font-semibold">
            + Simpan ke Buku Agenda Surat
          </button>
        </div>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-600">Tampilkan:</span>
          ${['ALL', 'Surat Masuk', 'Surat Keluar'].map(opt => `
            <button onclick="suratJenisFilter = '${opt}'; navigate('surat_sekolah')"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold transition ${suratJenisFilter === opt ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              ${opt === 'ALL' ? 'Semua Surat' : opt}
            </button>
          `).join('')}
        </div>
        <button onclick="cetakAgendaSurat()" class="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">
          <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Buku Agenda Surat
        </button>
      </div>

      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Jenis & No. Agenda</th>
            <th class="p-3">Nomor & Tgl Surat</th>
            <th class="p-3">Tgl Terima/Kirim</th>
            <th class="p-3">Pengirim / Tujuan</th>
            <th class="p-3">Perihal & Keterangan</th>
            <th class="p-3">Arsip</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(list || []).length === 0 ? `<tr><td colspan="7" class="p-4 text-center text-slate-400">Belum ada data surat masuk maupun surat keluar.</td></tr>` :
            list.map(s => {
              const isMasuk = s.jenis_surat === 'Surat Masuk';
              return `
                <tr class="border-b hover:bg-slate-50 align-top">
                  <td class="p-3 whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded font-semibold ${isMasuk ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${escapeHtml(s.jenis_surat)}</span>
                    <div class="text-[11px] text-slate-500 mt-1">Agenda: ${escapeHtml(s.nomor_agenda || '-')}</div>
                  </td>
                  <td class="p-3">
                    <div class="font-bold text-slate-800">${escapeHtml(s.nomor_surat)}</div>
                    <div class="text-[11px] text-slate-500">Tgl Surat: ${escapeHtml(s.tanggal_surat)}</div>
                  </td>
                  <td class="p-3 whitespace-nowrap">${escapeHtml(s.tanggal_terima_kirim)}</td>
                  <td class="p-3 font-semibold">${escapeHtml(s.pengirim_atau_tujuan)}</td>
                  <td class="p-3">
                    <div class="font-medium">${escapeHtml(s.perihal)}</div>
                    ${s.keterangan ? `<div class="text-[11px] text-slate-500 italic mt-0.5">${escapeHtml(s.keterangan)}</div>` : ''}
                  </td>
                  <td class="p-3 whitespace-nowrap">
                    ${s.link_drive ? `<a href="${escapeHtml(s.link_drive)}" target="_blank" class="text-blue-600 underline font-semibold">Buka Drive</a>` : '-'}
                  </td>
                  <td class="p-3 text-right space-x-2 whitespace-nowrap">
                    <button onclick="editSuratSekolah('${s.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('surat_sekolah', '${s.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addSuratSekolah(e) {
  e.preventDefault();
  const { error } = await supabaseClient.from('surat_sekolah').insert({
    jenis_surat: document.getElementById('sr-jenis').value,
    nomor_agenda: document.getElementById('sr-agenda').value,
    nomor_surat: document.getElementById('sr-nomor').value,
    tanggal_surat: document.getElementById('sr-tgl-surat').value,
    tanggal_terima_kirim: document.getElementById('sr-tgl-tk').value,
    pengirim_atau_tujuan: document.getElementById('sr-pihak').value,
    perihal: document.getElementById('sr-perihal').value,
    link_drive: document.getElementById('sr-link').value,
    keterangan: document.getElementById('sr-ket').value
  });
  if (error) return showToast('Gagal menyimpan surat: ' + error.message, true);
  showToast('Data surat berhasil dicatat');
  await navigate('surat_sekolah');
}

function editSuratSekolah(id) {
  const s = itemCache[`surat_${id}`];
  if (!s) return;
  openEditModal('Edit Data Surat', `
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Jenis Surat</label>
        <select id="edit-sr-jenis" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          <option value="Surat Masuk" ${s.jenis_surat === 'Surat Masuk' ? 'selected' : ''}>Surat Masuk</option>
          <option value="Surat Keluar" ${s.jenis_surat === 'Surat Keluar' ? 'selected' : ''}>Surat Keluar</option>
        </select>
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Nomor Agenda</label>
        <input id="edit-sr-agenda" value="${escapeHtml(s.nomor_agenda || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Nomor Surat</label>
      <input id="edit-sr-nomor" value="${escapeHtml(s.nomor_surat)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Tanggal Surat</label>
        <input type="date" id="edit-sr-tgl-surat" value="${escapeHtml(s.tanggal_surat)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Tanggal Terima / Kirim</label>
        <input type="date" id="edit-sr-tgl-tk" value="${escapeHtml(s.tanggal_terima_kirim)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Pengirim / Tujuan Surat</label>
      <input id="edit-sr-pihak" value="${escapeHtml(s.pengirim_atau_tujuan)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Perihal</label>
      <input id="edit-sr-perihal" value="${escapeHtml(s.perihal)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Link Google Drive</label>
      <input id="edit-sr-link" value="${escapeHtml(s.link_drive || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Keterangan / Disposisi</label>
      <input id="edit-sr-ket" value="${escapeHtml(s.keterangan || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
  `, async () => {
    await supabaseClient.from('surat_sekolah').update({
      jenis_surat: document.getElementById('edit-sr-jenis').value,
      nomor_agenda: document.getElementById('edit-sr-agenda').value,
      nomor_surat: document.getElementById('edit-sr-nomor').value,
      tanggal_surat: document.getElementById('edit-sr-tgl-surat').value,
      tanggal_terima_kirim: document.getElementById('edit-sr-tgl-tk').value,
      pengirim_atau_tujuan: document.getElementById('edit-sr-pihak').value,
      perihal: document.getElementById('edit-sr-perihal').value,
      link_drive: document.getElementById('edit-sr-link').value,
      keterangan: document.getElementById('edit-sr-ket').value
    }).eq('id', s.id);
    closeEditModal();
    showToast('Data surat diperbarui');
    await navigate('surat_sekolah');
  });
}

async function cetakAgendaSurat() {
  let query = supabaseClient.from('surat_sekolah').select('*').order('tanggal_terima_kirim', { ascending: true });
  if (suratJenisFilter !== 'ALL') query = query.eq('jenis_surat', suratJenisFilter);

  const [{ data: list }, sig] = await Promise.all([query, fetchSignatureInfo(null)]);
  const rows = list || [];
  if (rows.length === 0) return showToast('Tidak ada data surat untuk dicetak', true);

  const judul = suratJenisFilter === 'ALL' ? 'BUKU AGENDA SURAT MASUK & SURAT KELUAR' : `BUKU AGENDA ${suratJenisFilter.toUpperCase()}`;
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const html = `
    <div style="padding: 12px 18px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px;">
        <h2 style="font-size: 16px; font-weight: bold; margin: 0;">${judul}</h2>
      </div>
      <table style="font-size: 11px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 5px; width: 30px; text-align: center;">No</th>
            <th style="padding: 5px; width: 85px;">Jenis</th>
            <th style="padding: 5px; width: 80px;">No. Agenda</th>
            <th style="padding: 5px; width: 110px;">Nomor & Tgl Surat</th>
            <th style="padding: 5px; width: 80px;">Tgl Terima/Kirim</th>
            <th style="padding: 5px; width: 130px;">Pengirim / Tujuan</th>
            <th style="padding: 5px;">Perihal & Keterangan</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((s, idx) => `
            <tr>
              <td style="padding: 5px; text-align: center;">${idx + 1}</td>
              <td style="padding: 5px;">${escapeHtml(s.jenis_surat)}</td>
              <td style="padding: 5px;">${escapeHtml(s.nomor_agenda || '-')}</td>
              <td style="padding: 5px;"><b>${escapeHtml(s.nomor_surat)}</b><br/>${escapeHtml(s.tanggal_surat)}</td>
              <td style="padding: 5px;">${escapeHtml(s.tanggal_terima_kirim)}</td>
              <td style="padding: 5px;">${escapeHtml(s.pengirim_atau_tujuan)}</td>
              <td style="padding: 5px;">${escapeHtml(s.perihal)}${s.keterangan ? `<br/><i>Ket: ${escapeHtml(s.keterangan)}</i>` : ''}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${buildSingleKsSignatureHtml(sig.ks, todayStr)}
    </div>
  `;
  triggerPrintReport(html);
}

// =========================================================================
// 7C. SUPERVISI GURU
// =========================================================================
async function renderSupervisiGuru(el) {
  const [{ data: guruList }, { data: supList }] = await Promise.all([
    supabaseClient.from('guru').select('*').order('nama_lengkap', { ascending: true }),
    supabaseClient.from('supervisi_guru').select('*').order('tanggal_supervisi', { ascending: false })
  ]);
  (supList || []).forEach(s => itemCache[`sup_${s.id}`] = s);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-base font-bold text-slate-800 mb-4">Input Hasil Supervisi Akademik Guru</h3>
      <form onsubmit="addSupervisi(event)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="sup-guru" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="">-- Pilih Guru yang Disupervisi --</option>
          ${(guruList || []).map(g => {
            const ket = g.jenis_guru === 'wali_kelas' ? `Wali Kelas ${g.kelas_ampu}` : g.mapel_ampu;
            return `<option value="${escapeHtml(g.nama_lengkap)}|${escapeHtml(ket)}">${escapeHtml(g.nama_lengkap)} (${escapeHtml(ket)})</option>`;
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
            <th class="p-3">Tugas</th>
            <th class="p-3">Rata-Rata</th>
            <th class="p-3">Catatan & Rekomendasi</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(supList || []).length === 0 ? `<tr><td colspan="6" class="p-4 text-center text-slate-400">Belum ada data supervisi guru.</td></tr>` :
            supList.map(s => {
              const avg = ((Number(s.skor_perencanaan) + Number(s.skor_pelaksanaan) + Number(s.skor_penilaian)) / 3).toFixed(1);
              return `
                <tr class="border-b hover:bg-slate-50">
                  <td class="p-3">${escapeHtml(s.tanggal_supervisi)}</td>
                  <td class="p-3 font-semibold">${escapeHtml(s.nama_guru)}</td>
                  <td class="p-3">${escapeHtml(s.keterangan_ampu)}</td>
                  <td class="p-3"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">${avg}</span></td>
                  <td class="p-3">${escapeHtml(s.catatan_temuan)} — <i>${escapeHtml(s.rekomendasi)}</i></td>
                  <td class="p-3 text-right space-x-2">
                    <button onclick="editSupervisi('${s.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('supervisi_guru', '${s.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addSupervisi(e) {
  e.preventDefault();
  const [nama_guru, keterangan_ampu] = document.getElementById('sup-guru').value.split('|');
  const { error } = await supabaseClient.from('supervisi_guru').insert({
    nama_guru,
    keterangan_ampu,
    tanggal_supervisi: document.getElementById('sup-tgl').value,
    skor_perencanaan: Number(document.getElementById('sup-p1').value),
    skor_pelaksanaan: Number(document.getElementById('sup-p2').value),
    skor_penilaian: Number(document.getElementById('sup-p3').value),
    catatan_temuan: document.getElementById('sup-temuan').value,
    rekomendasi: document.getElementById('sup-rekom').value
  });
  if (error) return showToast('Gagal menyimpan supervisi: ' + error.message, true);
  showToast('Data supervisi tersimpan');
  await navigate('supervisi_guru');
}

function editSupervisi(id) {
  const s = itemCache[`sup_${id}`];
  if (!s) return;
  openEditModal('Edit Hasil Supervisi Guru', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Tanggal Supervisi</label>
      <input type="date" id="edit-sup-tgl" value="${escapeHtml(s.tanggal_supervisi)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div class="grid grid-cols-3 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Perencanaan</label>
        <input type="number" id="edit-sup-p1" value="${s.skor_perencanaan}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Pelaksanaan</label>
        <input type="number" id="edit-sup-p2" value="${s.skor_pelaksanaan}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Penilaian</label>
        <input type="number" id="edit-sup-p3" value="${s.skor_penilaian}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Catatan Temuan</label>
      <input id="edit-sup-temuan" value="${escapeHtml(s.catatan_temuan)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Rekomendasi</label>
      <input id="edit-sup-rekom" value="${escapeHtml(s.rekomendasi)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
  `, async () => {
    await supabaseClient.from('supervisi_guru').update({
      tanggal_supervisi: document.getElementById('edit-sup-tgl').value,
      skor_perencanaan: Number(document.getElementById('edit-sup-p1').value),
      skor_pelaksanaan: Number(document.getElementById('edit-sup-p2').value),
      skor_penilaian: Number(document.getElementById('edit-sup-p3').value),
      catatan_temuan: document.getElementById('edit-sup-temuan').value,
      rekomendasi: document.getElementById('edit-sup-rekom').value
    }).eq('id', s.id);
    closeEditModal();
    showToast('Data supervisi diperbarui');
    await navigate('supervisi_guru');
  });
}

// =========================================================================
// 8. MONITORING PEKERJAAN & JURNAL HARIAN GURU (SUPER ADMIN / KS)
// =========================================================================
async function renderMonitoringGuru(el) {
  let qJurnal = supabaseClient.from('jurnal_guru').select('*').order('tanggal', { ascending: false }).order('created_at', { ascending: false });
  let qPerangkat = supabaseClient.from('perangkat_pembelajaran').select('*').order('created_at', { ascending: false });
  let qNilai = supabaseClient.from('nilai_semester').select('*, siswa(nama_lengkap, agama)').order('kelas', { ascending: true });

  if (monitorKelasFilter !== 'ALL') {
    qJurnal = qJurnal.eq('kelas', Number(monitorKelasFilter));
    qPerangkat = qPerangkat.eq('kelas', Number(monitorKelasFilter));
    qNilai = qNilai.eq('kelas', Number(monitorKelasFilter));
  }

  const [{ data: jurnalList }, { data: perangkatList }, { data: nilaiList }] = await Promise.all([qJurnal, qPerangkat, qNilai]);
  (jurnalList || []).forEach(j => itemCache[`jurnal_${j.id}`] = j);
  const defaultMonth = getDefaultMonthString();

  el.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-bold text-slate-600">Filter Kelas:</span>
        <select onchange="monitorKelasFilter = this.value; navigate('monitoring_guru')" class="px-3 py-1.5 border rounded-lg text-xs font-semibold">
          <option value="ALL" ${monitorKelasFilter === 'ALL' ? 'selected' : ''}>Semua Kelas (1–6)</option>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${Number(monitorKelasFilter) === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
        <span class="text-xs font-semibold text-slate-600">Bulan Rekap Jurnal:</span>
        <input type="month" id="ks-rekap-jurnal-bulan" value="${defaultMonth}" class="px-2 py-1 border rounded text-xs font-semibold bg-white" />
        <button onclick="cetakRekapJurnalBulananKS()" class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition">
          <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Rekap Jurnal Bulanan
        </button>
      </div>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex justify-between items-center mb-3">
        <h3 class="text-sm font-bold text-slate-800">1. Pemeriksaan Jurnal Mengajar Harian Guru</h3>
        <span class="text-xs text-slate-500">Total: ${(jurnalList || []).length} Entri</span>
      </div>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal & Jam</th>
            <th class="p-3">Guru & Kelas</th>
            <th class="p-3">Mapel & Materi Pokok</th>
            <th class="p-3">Kegiatan & Refleksi</th>
            <th class="p-3">Catatan KS</th>
            <th class="p-3">Status Pemeriksaan</th>
          </tr>
        </thead>
        <tbody>
          ${(jurnalList || []).length === 0 ? `<tr><td colspan="6" class="p-4 text-center text-slate-400">Belum ada jurnal harian yang ditulis guru.</td></tr>` :
            jurnalList.map(j => `
              <tr class="border-b hover:bg-slate-50 align-top">
                <td class="p-3 whitespace-nowrap">
                  <div class="font-semibold">${escapeHtml(j.tanggal)}</div>
                  <div class="text-[11px] text-slate-500">Jam ke: ${escapeHtml(j.jam_ke || '-')}</div>
                </td>
                <td class="p-3">
                  <div class="font-semibold">${escapeHtml(j.guru_nama)}</div>
                  <span class="inline-block mt-0.5 px-2 py-0.5 bg-slate-200 rounded text-[11px] font-bold">Kelas ${j.kelas}</span>
                </td>
                <td class="p-3">
                  <div class="font-bold text-emerald-700">${escapeHtml(j.mata_pelajaran)}</div>
                  <div class="mt-0.5">${escapeHtml(j.materi_pokok)}</div>
                </td>
                <td class="p-3 max-w-xs">
                  <p>${escapeHtml(j.kegiatan_pembelajaran)}</p>
                  ${j.catatan_refleksi ? `<p class="mt-1 text-[11px] text-slate-500 italic">Refleksi: ${escapeHtml(j.catatan_refleksi)}</p>` : ''}
                </td>
                <td class="p-3">
                  <div class="text-[11px] text-slate-700 mb-1">${j.catatan_ks ? escapeHtml(j.catatan_ks) : '<span class="text-slate-400 italic">Belum ada catatan</span>'}</div>
                  <button onclick="beriCatatanJurnalKS('${j.id}')" class="text-blue-600 hover:underline font-semibold text-[11px]">+ Tulis Catatan</button>
                </td>
                <td class="p-3">
                  <select onchange="verifikasiJurnal('${j.id}', this.value)" class="px-2 py-1 border rounded text-xs font-semibold">
                    <option value="Menunggu Pemeriksaan" ${j.status_verifikasi === 'Menunggu Pemeriksaan' ? 'selected' : ''}>Menunggu Pemeriksaan</option>
                    <option value="Sudah Diperiksa" ${j.status_verifikasi === 'Sudah Diperiksa' ? 'selected' : ''}>Sudah Diperiksa</option>
                    <option value="Perlu Tindak Lanjut" ${j.status_verifikasi === 'Perlu Tindak Lanjut' ? 'selected' : ''}>Perlu Tindak Lanjut</option>
                  </select>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">2. Perangkat Pembelajaran Guru (Google Drive)</h3>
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
          ${(perangkatList || []).length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada perangkat pembelajaran.</td></tr>` :
            perangkatList.map(p => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${p.kelas}</td>
                <td class="p-3">${escapeHtml(p.guru_nama)}</td>
                <td class="p-3">${escapeHtml(p.jenis_dokumen)} — <b>${escapeHtml(p.mata_pelajaran)}</b></td>
                <td class="p-3">
                  <a href="${escapeHtml(p.link_drive)}" target="_blank" class="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg font-semibold">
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
      <h3 class="text-sm font-bold text-slate-800 mb-3">3. Rekapitulasi Nilai Semester Siswa</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Tahun Ajaran / Semester</th>
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3 text-center">ASTS</th>
            <th class="p-3 text-center">ASAS</th>
            <th class="p-3 text-center">Rata-rata</th>
          </tr>
        </thead>
        <tbody>
          ${(nilaiList || []).length === 0 ? `<tr><td colspan="7" class="p-4 text-center text-slate-400">Belum ada data nilai semester siswa.</td></tr>` :
            nilaiList.map(n => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${n.kelas}</td>
                <td class="p-3">${escapeHtml(n.tahun_ajaran)} — ${escapeHtml(n.semester)}</td>
                <td class="p-3 font-semibold">${n.siswa ? escapeHtml(n.siswa.nama_lengkap) : '-'}</td>
                <td class="p-3">${escapeHtml(n.mata_pelajaran)}</td>
                <td class="p-3 text-center">${n.asts ?? '-'}</td>
                <td class="p-3 text-center">${n.asas ?? '-'}</td>
                <td class="p-3 text-center font-bold text-emerald-700">${n.nilai_akhir ?? '-'}</td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function cetakRekapJurnalBulananKS() {
  const yyyyMm = document.getElementById('ks-rekap-jurnal-bulan').value;
  if (!yyyyMm) return showToast('Pilih bulan terlebih dahulu', true);

  const { startDate, endDate, bulanLabel, tanggalAkhirLabel } = getMonthRangeAndLabel(yyyyMm);
  let query = supabaseClient
    .from('jurnal_guru')
    .select('*')
    .gte('tanggal', startDate)
    .lte('tanggal', endDate)
    .order('tanggal', { ascending: true })
    .order('jam_ke', { ascending: true });

  if (monitorKelasFilter !== 'ALL') {
    query = query.eq('kelas', Number(monitorKelasFilter));
  }

  const [{ data: list }, sig] = await Promise.all([
    query,
    fetchSignatureInfo(monitorKelasFilter)
  ]);

  const rows = list || [];
  if (rows.length === 0) {
    return showToast(`Tidak ada data jurnal pada bulan ${bulanLabel}`, true);
  }

  const kelasText = monitorKelasFilter === 'ALL' ? 'Semua Kelas (Kelas 1 – 6)' : `Kelas ${monitorKelasFilter}`;
  const html = `
    <div style="padding: 12px 18px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px;">
        <h2 style="font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 0;">REKAPITULASI JURNAL MENGAJAR HARIAN GURU</h2>
        <p style="font-size: 12px; margin: 4px 0 0 0;">Bulan: <b>${bulanLabel}</b> &nbsp;|&nbsp; ${kelasText}</p>
      </div>

      <table style="font-size: 11px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 6px; width: 32px; text-align: center;">No</th>
            <th style="padding: 6px; width: 85px;">Tanggal</th>
            <th style="padding: 6px; width: 55px; text-align: center;">Jam</th>
            <th style="padding: 6px; width: 60px; text-align: center;">Kelas</th>
            <th style="padding: 6px; width: 120px;">Guru & Mapel</th>
            <th style="padding: 6px;">Materi Pokok / TP</th>
            <th style="padding: 6px;">Kegiatan & Refleksi</th>
            <th style="padding: 6px; width: 110px;">Status / Catatan KS</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((j, idx) => `
            <tr>
              <td style="padding: 5px; text-align: center;">${idx + 1}</td>
              <td style="padding: 5px;">${escapeHtml(j.tanggal)}</td>
              <td style="padding: 5px; text-align: center;">${escapeHtml(j.jam_ke || '-')}</td>
              <td style="padding: 5px; text-align: center;">${j.kelas}</td>
              <td style="padding: 5px;"><b>${escapeHtml(j.guru_nama)}</b><br/>${escapeHtml(j.mata_pelajaran)}</td>
              <td style="padding: 5px;">${escapeHtml(j.materi_pokok)}</td>
              <td style="padding: 5px;">${escapeHtml(j.kegiatan_pembelajaran)}${j.catatan_refleksi ? `<br/><i>Refleksi: ${escapeHtml(j.catatan_refleksi)}</i>` : ''}</td>
              <td style="padding: 5px;"><b>${escapeHtml(j.status_verifikasi)}</b>${j.catatan_ks ? `<br/>(${escapeHtml(j.catatan_ks)})` : ''}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      ${buildSignatureBlockHtml(sig.ks, sig.guru, tanggalAkhirLabel)}
    </div>
  `;

  triggerPrintReport(html);
}

async function verifikasiJurnal(id, status) {
  await supabaseClient.from('jurnal_guru').update({ status_verifikasi: status }).eq('id', id);
  showToast(`Status jurnal diperbarui: ${status}`);
}

function beriCatatanJurnalKS(id) {
  const j = itemCache[`jurnal_${id}`];
  if (!j) return;
  openEditModal('Catatan Pemeriksaan Jurnal Kepala Sekolah', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Guru & Tanggal</label>
      <p class="text-xs font-bold text-slate-800 mt-1">${escapeHtml(j.guru_nama)} — Kelas ${j.kelas} (${escapeHtml(j.tanggal)})</p>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Catatan / Arahan Kepala Sekolah</label>
      <textarea id="edit-jurnal-ks-note" rows="3" placeholder="Tuliskan catatan apresiasi atau arahan tindak lanjut..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">${escapeHtml(j.catatan_ks || '')}</textarea>
    </div>
  `, async () => {
    await supabaseClient.from('jurnal_guru').update({
      catatan_ks: document.getElementById('edit-jurnal-ks-note').value,
      status_verifikasi: 'Sudah Diperiksa'
    }).eq('id', j.id);
    closeEditModal();
    showToast('Catatan pemeriksaan jurnal disimpan');
    await navigate('monitoring_guru');
  });
}

async function verifikasiPerangkat(id, status) {
  await supabaseClient.from('perangkat_pembelajaran').update({ status_verifikasi: status }).eq('id', id);
  showToast(`Status verifikasi diperbarui: ${status}`);
}

// =========================================================================
// 9. MODUL JURNAL MENGAJAR HARIAN GURU (WALI KELAS & GURU MAPEL)
// =========================================================================
async function renderJurnalGuru(el, lockedKelas, lockedMapel) {
  const { data: jurnalList } = await supabaseClient
    .from('jurnal_guru')
    .select('*')
    .eq('guru_id', currentUser.id)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false });

  (jurnalList || []).forEach(j => itemCache[`jurnal_${j.id}`] = j);

  const today = new Date().toISOString().split('T')[0];
  const defaultMonth = getDefaultMonthString();

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Tulis Jurnal Mengajar Harian</h3>
      <form onsubmit="addJurnalGuru(event, ${lockedKelas}, ${lockedMapel ? `'${escapeHtml(lockedMapel)}'` : 'null'})" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Tanggal Mengajar</label>
          <input type="date" id="jr-tgl" value="${today}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Jam Pelajaran Ke-</label>
          <input id="jr-jam" placeholder="Contoh: 1 - 3" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        ${lockedKelas ? `
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Mata Pelajaran</label>
            <input id="jr-mapel" placeholder="Contoh: Matematika / IPAS" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Kelas</label>
            <input value="Kelas ${lockedKelas}" disabled class="w-full mt-1 px-3 py-2 border bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold" />
          </div>
        ` : `
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Pilih Kelas</label>
            <select id="jr-kelas" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold" required>
              ${[1,2,3,4,5,6].map(k => `<option value="${k}">Kelas ${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Mata Pelajaran</label>
            <input value="${escapeHtml(lockedMapel)}" disabled class="w-full mt-1 px-3 py-2 border bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold" />
          </div>
        `}
        <div class="md:col-span-4">
          <label class="text-[11px] font-semibold text-slate-600">Materi Pokok / Tujuan Pembelajaran (TP)</label>
          <input id="jr-materi" placeholder="Tuliskan materi pokok atau TP yang diajarkan hari ini" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Uraian Kegiatan Pembelajaran</label>
          <textarea id="jr-kegiatan" rows="2" placeholder="Ringkasan kegiatan pendahuluan, inti, dan penutup..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required></textarea>
        </div>
        <div class="md:col-span-2">
          <label class="text-[11px] font-semibold text-slate-600">Catatan / Refleksi & Kendala Siswa (Opsional)</label>
          <textarea id="jr-refleksi" rows="2" placeholder="Misal: 2 siswa perlu pendampingan tambahan, alat peraga berfungsi baik..." class="w-full mt-1 px-3 py-2 border rounded-lg text-xs"></textarea>
        </div>
        <div class="md:col-span-4 flex justify-end">
          <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg text-xs font-semibold">
            + Simpan & Kirim Jurnal ke Kepala Sekolah
          </button>
        </div>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 class="text-sm font-bold text-slate-800">Riwayat Jurnal Mengajar Harian Anda</h3>
        <div class="flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          <span class="text-xs font-semibold text-slate-600">Pilih Bulan Cetak:</span>
          <input type="month" id="guru-rekap-jurnal-bulan" value="${defaultMonth}" class="px-2 py-1 border rounded text-xs font-semibold bg-white" />
          <button onclick="cetakRekapJurnalBulananGuru(${lockedKelas}, ${lockedMapel ? `'${escapeHtml(lockedMapel)}'` : 'null'})"
            class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition">
            <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Rekap Jurnal Bulanan
          </button>
        </div>
      </div>

      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal & Jam</th>
            ${!lockedKelas ? '<th class="p-3">Kelas</th>' : ''}
            <th class="p-3">Mata Pelajaran</th>
            <th class="p-3">Materi Pokok</th>
            <th class="p-3">Kegiatan & Refleksi</th>
            <th class="p-3">Status & Catatan KS</th>
            <th class="p-3 text-right no-print">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(jurnalList || []).length === 0 ? `<tr><td colspan="7" class="p-4 text-center text-slate-400">Belum ada jurnal mengajar harian yang ditulis.</td></tr>` :
            jurnalList.map(j => {
              const badgeColor = j.status_verifikasi === 'Sudah Diperiksa'
                ? 'bg-emerald-100 text-emerald-800'
                : (j.status_verifikasi === 'Perlu Tindak Lanjut' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800');
              return `
                <tr class="border-b hover:bg-slate-50 align-top">
                  <td class="p-3 whitespace-nowrap">
                    <div class="font-semibold">${escapeHtml(j.tanggal)}</div>
                    <div class="text-[11px] text-slate-500">Jam ke: ${escapeHtml(j.jam_ke || '-')}</div>
                  </td>
                  ${!lockedKelas ? `<td class="p-3 font-bold">Kelas ${j.kelas}</td>` : ''}
                  <td class="p-3 font-semibold">${escapeHtml(j.mata_pelajaran)}</td>
                  <td class="p-3">${escapeHtml(j.materi_pokok)}</td>
                  <td class="p-3 max-w-xs">
                    <p>${escapeHtml(j.kegiatan_pembelajaran)}</p>
                    ${j.catatan_refleksi ? `<p class="mt-1 text-[11px] text-slate-500 italic">Refleksi: ${escapeHtml(j.catatan_refleksi)}</p>` : ''}
                  </td>
                  <td class="p-3">
                    <span class="px-2 py-0.5 rounded font-semibold ${badgeColor}">${escapeHtml(j.status_verifikasi)}</span>
                    ${j.catatan_ks ? `<p class="mt-1 text-[11px] text-blue-700 bg-blue-50 p-1.5 rounded"><b>KS:</b> ${escapeHtml(j.catatan_ks)}</p>` : ''}
                  </td>
                  <td class="p-3 text-right space-x-2 whitespace-nowrap no-print">
                    <button onclick="editJurnalGuru('${j.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('jurnal_guru', '${j.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function cetakRekapJurnalBulananGuru(lockedKelas, lockedMapel) {
  const yyyyMm = document.getElementById('guru-rekap-jurnal-bulan').value;
  if (!yyyyMm) return showToast('Pilih bulan cetak terlebih dahulu', true);

  const { startDate, endDate, bulanLabel, tanggalAkhirLabel } = getMonthRangeAndLabel(yyyyMm);

  const [{ data: list }, sig] = await Promise.all([
    supabaseClient
      .from('jurnal_guru')
      .select('*')
      .eq('guru_id', currentUser.id)
      .gte('tanggal', startDate)
      .lte('tanggal', endDate)
      .order('tanggal', { ascending: true })
      .order('jam_ke', { ascending: true }),
    fetchSignatureInfo(lockedKelas)
  ]);

  const rows = list || [];
  if (rows.length === 0) {
    return showToast(`Tidak ada jurnal mengajar pada bulan ${bulanLabel}`, true);
  }

  const subJudul = lockedKelas
    ? `Kelas: <b>Kelas ${lockedKelas}</b> &nbsp;|&nbsp; Wali Kelas: <b>${escapeHtml(currentUser.name)}</b>`
    : `Mata Pelajaran: <b>${escapeHtml(lockedMapel)}</b> &nbsp;|&nbsp; Guru Mapel: <b>${escapeHtml(currentUser.name)}</b>`;

  const html = `
    <div style="padding: 12px 18px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px;">
        <h2 style="font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 0;">REKAPITULASI JURNAL MENGAJAR HARIAN</h2>
        <p style="font-size: 12px; margin: 4px 0 0 0;">Bulan: <b>${bulanLabel}</b> &nbsp;|&nbsp; ${subJudul}</p>
      </div>

      <table style="font-size: 11px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 6px; width: 32px; text-align: center;">No</th>
            <th style="padding: 6px; width: 85px;">Tanggal</th>
            <th style="padding: 6px; width: 55px; text-align: center;">Jam Ke-</th>
            ${!lockedKelas ? '<th style="padding: 6px; width: 55px; text-align: center;">Kelas</th>' : ''}
            <th style="padding: 6px; width: 115px;">Mata Pelajaran</th>
            <th style="padding: 6px;">Materi Pokok / TP</th>
            <th style="padding: 6px;">Uraian Kegiatan & Refleksi</th>
            <th style="padding: 6px; width: 105px;">Paraf / Catatan KS</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((j, idx) => `
            <tr>
              <td style="padding: 5px; text-align: center;">${idx + 1}</td>
              <td style="padding: 5px;">${escapeHtml(j.tanggal)}</td>
              <td style="padding: 5px; text-align: center;">${escapeHtml(j.jam_ke || '-')}</td>
              ${!lockedKelas ? `<td style="padding: 5px; text-align: center;">Kelas ${j.kelas}</td>` : ''}
              <td style="padding: 5px;">${escapeHtml(j.mata_pelajaran)}</td>
              <td style="padding: 5px;">${escapeHtml(j.materi_pokok)}</td>
              <td style="padding: 5px;">${escapeHtml(j.kegiatan_pembelajaran)}${j.catatan_refleksi ? `<br/><i>Refleksi: ${escapeHtml(j.catatan_refleksi)}</i>` : ''}</td>
              <td style="padding: 5px;">${escapeHtml(j.status_verifikasi)}${j.catatan_ks ? `<br/><i>"${escapeHtml(j.catatan_ks)}"</i>` : ''}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      ${buildSignatureBlockHtml(sig.ks, sig.guru, tanggalAkhirLabel)}
    </div>
  `;

  triggerPrintReport(html);
}

async function addJurnalGuru(e, lockedKelas, lockedMapel) {
  e.preventDefault();
  const kelas = lockedKelas || parseInt(document.getElementById('jr-kelas').value);
  const mapel = lockedMapel || document.getElementById('jr-mapel').value;

  const { error } = await supabaseClient.from('jurnal_guru').insert({
    guru_id: currentUser.id,
    guru_nama: currentUser.name,
    kelas: kelas,
    tanggal: document.getElementById('jr-tgl').value,
    jam_ke: document.getElementById('jr-jam').value,
    mata_pelajaran: mapel,
    materi_pokok: document.getElementById('jr-materi').value,
    kegiatan_pembelajaran: document.getElementById('jr-kegiatan').value,
    catatan_refleksi: document.getElementById('jr-refleksi').value
  });

  if (error) return showToast('Gagal menyimpan jurnal: ' + error.message, true);
  showToast('Jurnal mengajar harian berhasil dikirim ke Kepala Sekolah');
  await navigate(currentTab);
}

function editJurnalGuru(id) {
  const j = itemCache[`jurnal_${id}`];
  if (!j) return;
  openEditModal('Edit Jurnal Mengajar Harian', `
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Tanggal</label>
        <input type="date" id="edit-jr-tgl" value="${escapeHtml(j.tanggal)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Jam Ke-</label>
        <input id="edit-jr-jam" value="${escapeHtml(j.jam_ke || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Materi Pokok / TP</label>
      <input id="edit-jr-materi" value="${escapeHtml(j.materi_pokok)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Kegiatan Pembelajaran</label>
      <textarea id="edit-jr-kegiatan" rows="3" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required>${escapeHtml(j.kegiatan_pembelajaran)}</textarea>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Catatan / Refleksi</label>
      <textarea id="edit-jr-refleksi" rows="2" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">${escapeHtml(j.catatan_refleksi || '')}</textarea>
    </div>
  `, async () => {
    await supabaseClient.from('jurnal_guru').update({
      tanggal: document.getElementById('edit-jr-tgl').value,
      jam_ke: document.getElementById('edit-jr-jam').value,
      materi_pokok: document.getElementById('edit-jr-materi').value,
      kegiatan_pembelajaran: document.getElementById('edit-jr-kegiatan').value,
      catatan_refleksi: document.getElementById('edit-jr-refleksi').value
    }).eq('id', j.id);
    closeEditModal();
    showToast('Jurnal mengajar diperbarui');
    await navigate(currentTab);
  });
}

// =========================================================================
// UTILITAS INPUT MANUAL & IMPORT EXCEL DATA SISWA
// =========================================================================
window._pendingImportSiswa = [];

function formatTempatTanggalLahir(s) {
  const tempat = (s.tempat_lahir || '').trim();
  let tgl = (s.tanggal_lahir || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(tgl)) {
    const [y, m, d] = tgl.split('-');
    tgl = `${d}-${m}-${y}`;
  }
  if (tempat && tgl) return `${tempat}, ${tgl}`;
  return tempat || tgl || '-';
}

function normalizeJenisKelamin(val) {
  const v = String(val || '').trim().toUpperCase();
  if (v.startsWith('P')) return 'P';
  return 'L';
}

function normalizeAgama(val) {
  const v = String(val || '').trim().toLowerCase();
  const found = DAFTAR_AGAMA.find(a => a.toLowerCase() === v);
  return found || 'Islam';
}

function parseDateToIso(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return '';

  if (typeof rawVal === 'number' && rawVal > 10000) {
    const utcDays = Math.floor(rawVal - 25569);
    const dateObj = new Date(utcDays * 86400 * 1000);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toISOString().split('T')[0];
    }
  }

  const str = String(rawVal).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }

  const bulanMap = {
    januari: '01', jan: '01',
    februari: '02', feb: '02',
    maret: '03', mar: '03',
    april: '04', apr: '04',
    mei: '05',
    juni: '06', jun: '06',
    juli: '07', jul: '07',
    agustus: '08', agu: '08', agust: '08',
    september: '09', sep: '09', sept: '09',
    oktober: '10', okt: '10',
    november: '11', nov: '11', nop: '11',
    desember: '12', des: '12'
  };
  const textMatch = str.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (textMatch) {
    const bln = bulanMap[textMatch[2].toLowerCase()];
    if (bln) return `${textMatch[3]}-${bln}-${textMatch[1].padStart(2, '0')}`;
  }

  return str;
}

function parseTempatTanggalLahirExcel(rawTtl, rawTempat, rawTgl) {
  if (rawTempat || rawTgl) {
    return {
      tempat_lahir: String(rawTempat || '').trim(),
      tanggal_lahir: parseDateToIso(rawTgl)
    };
  }
  const combined = String(rawTtl || '').trim();
  if (!combined) return { tempat_lahir: '', tanggal_lahir: '' };

  const commaIdx = combined.indexOf(',');
  if (commaIdx !== -1) {
    const tempat = combined.slice(0, commaIdx).trim();
    const tglPart = combined.slice(commaIdx + 1).trim();
    return {
      tempat_lahir: tempat,
      tanggal_lahir: parseDateToIso(tglPart)
    };
  }
  return { tempat_lahir: combined, tanggal_lahir: '' };
}

function downloadTemplateExcelSiswa(lockedKelas) {
  const isSuperAdmin = !lockedKelas;
  const headers = isSuperAdmin
    ? ['NISN', 'Nama', 'Tempat dan Tanggal Lahir', 'Jenis Kelamin', 'Agama', 'Kelas', 'Nama Orang Tua', 'Alamat Rumah', 'Nomor HP']
    : ['NISN', 'Nama', 'Tempat dan Tanggal Lahir', 'Jenis Kelamin', 'Agama', 'Nama Orang Tua', 'Alamat Rumah', 'Nomor HP'];

  const sampleRow = isSuperAdmin
    ? ['0151234567', 'Ahmad Pratama', 'Wonogiri, 12 Mei 2015', 'L', 'Islam', 4, 'Budi Santoso', 'Dusun Gunung Gadung RT 01 RW 08, Kaliancar', '081234567890']
    : ['0151234567', 'Ahmad Pratama', 'Wonogiri, 12 Mei 2015', 'L', 'Islam', 'Budi Santoso', 'Dusun Gunung Gadung RT 01 RW 08, Kaliancar', '081234567890'];

  const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
  ws['!cols'] = [
    { wch: 15 }, { wch: 24 }, { wch: 26 }, { wch: 15 },
    { wch: 12 }, ...(isSuperAdmin ? [{ wch: 8 }] : []),
    { wch: 22 }, { wch: 36 }, { wch: 16 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Data Murid');
  XLSX.writeFile(wb, lockedKelas ? `Template_Data_Murid_Kelas_${lockedKelas}.xlsx` : 'Template_Data_Murid_SD.xlsx');
}

function getColValueByAliases(rowObj, aliases) {
  const keys = Object.keys(rowObj);
  for (const alias of aliases) {
    const matchedKey = keys.find(k => k.trim().toLowerCase() === alias.toLowerCase());
    if (matchedKey !== undefined && rowObj[matchedKey] !== '') {
      return rowObj[matchedKey];
    }
  }
  return '';
}

function handleExcelSiswaUpload(inputEl, lockedKelas) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

      const defaultKelasEl = document.getElementById('import-default-kelas');
      const fallbackKelas = lockedKelas || (defaultKelasEl ? parseInt(defaultKelasEl.value, 10) : 1);

      const parsed = rawRows
        .map(r => {
          const nisn = String(getColValueByAliases(r, ['nisn'])).trim();
          const nama = String(getColValueByAliases(r, ['nama', 'nama lengkap', 'nama siswa', 'nama murid'])).trim();
          const rawTtl = getColValueByAliases(r, ['tempat dan tanggal lahir', 'tempat, tanggal lahir', 'tempat tanggal lahir', 'ttl']);
          const rawTempat = getColValueByAliases(r, ['tempat lahir', 'tempat']);
          const rawTgl = getColValueByAliases(r, ['tanggal lahir', 'tgl lahir']);
          const { tempat_lahir, tanggal_lahir } = parseTempatTanggalLahirExcel(rawTtl, rawTempat, rawTgl);

          const jk = normalizeJenisKelamin(getColValueByAliases(r, ['jenis kelamin', 'jk', 'l/p', 'kelamin']));
          const agama = normalizeAgama(getColValueByAliases(r, ['agama']));
          const kelasRaw = parseInt(getColValueByAliases(r, ['kelas']), 10);
          const kelas = lockedKelas || (!isNaN(kelasRaw) && kelasRaw >= 1 && kelasRaw <= 6 ? kelasRaw : fallbackKelas);

          const namaWali = String(getColValueByAliases(r, ['nama orang tua', 'orang tua', 'nama wali', 'wali', 'ortu'])).trim();
          const alamat = String(getColValueByAliases(r, ['alamat rumah', 'alamat'])).trim();
          let noHp = String(getColValueByAliases(r, ['nomor hp', 'no hp', 'no. hp', 'hp', 'telepon', 'no telp', 'wa'])).trim();
          if (/^8\d{8,12}$/.test(noHp)) noHp = '0' + noHp;

          return {
            nisn: nisn || '-',
            nama_lengkap: nama,
            tempat_lahir,
            tanggal_lahir,
            jenis_kelamin: jk,
            agama,
            kelas,
            nama_wali: namaWali || '-',
            alamat: alamat || '-',
            no_hp: noHp || '-'
          };
        })
        .filter(item => item.nama_lengkap !== '');

      window._pendingImportSiswa = parsed;
      renderPreviewImportSiswa(lockedKelas);
    } catch (err) {
      showToast('Gagal membaca file Excel: ' + err.message, true);
    }
  };
  reader.readAsArrayBuffer(file);
}

function renderPreviewImportSiswa(lockedKelas) {
  const container = document.getElementById('import-siswa-preview');
  const rows = window._pendingImportSiswa || [];
  if (!container) return;

  if (rows.length === 0) {
    container.innerHTML = `<p class="text-xs text-rose-600 mt-3 font-semibold">Tidak ditemukan baris data murid yang valid pada file tersebut. Pastikan kolom "Nama" terisi.</p>`;
    return;
  }

  const argKelas = lockedKelas ? lockedKelas : 'null';

  container.innerHTML = `
    <div class="mt-4 border border-emerald-200 bg-emerald-50/40 rounded-xl p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span class="text-xs font-bold text-emerald-900">Pratinjau Hasil Baca Excel: ${rows.length} Murid Siap Diimpor</span>
        <div class="flex gap-2">
          <button type="button" onclick="window._pendingImportSiswa = []; renderPreviewImportSiswa(${argKelas});"
            class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold">Batal</button>
          <button type="button" id="btn-confirm-import-siswa" onclick="simpanImportExcelSiswa(${argKelas})"
            class="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow">
            Simpan ${rows.length} Murid ke Database
          </button>
        </div>
      </div>
      <div class="overflow-x-auto max-h-64 bg-white rounded-lg border">
        <table class="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-2">No</th>
              <th class="p-2">NISN</th>
              <th class="p-2">Nama</th>
              <th class="p-2">Tempat, Tgl Lahir</th>
              <th class="p-2">L/P</th>
              <th class="p-2">Kelas</th>
              <th class="p-2">Nama Orang Tua</th>
              <th class="p-2">Alamat Rumah</th>
              <th class="p-2">Nomor HP</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((s, i) => `
              <tr class="border-b">
                <td class="p-2">${i + 1}</td>
                <td class="p-2">${escapeHtml(s.nisn)}</td>
                <td class="p-2 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                <td class="p-2">${escapeHtml(formatTempatTanggalLahir(s))}</td>
                <td class="p-2">${escapeHtml(s.jenis_kelamin)}</td>
                <td class="p-2">Kelas ${s.kelas}</td>
                <td class="p-2">${escapeHtml(s.nama_wali)}</td>
                <td class="p-2">${escapeHtml(s.alamat)}</td>
                <td class="p-2">${escapeHtml(s.no_hp)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function simpanImportExcelSiswa(lockedKelas) {
  const rows = window._pendingImportSiswa || [];
  if (rows.length === 0) return;

  const btn = document.getElementById('btn-confirm-import-siswa');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Menyimpan ke Database...';
  }

  const { error } = await supabaseClient.from('siswa').insert(rows);
  if (error) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = `Simpan ${rows.length} Murid ke Database`;
    }
    return showToast('Gagal mengimpor data murid: ' + error.message, true);
  }

  window._pendingImportSiswa = [];
  showToast(`Berhasil mengimpor ${rows.length} data murid!`);
  await navigate(currentTab);
}

function buildFormTambahDanImportSiswaHtml(lockedKelas) {
  const isSuperAdmin = !lockedKelas;
  const argKelas = lockedKelas ? lockedKelas : 'null';

  const fieldKelasManual = isSuperAdmin
    ? `<div>
        <label class="text-[11px] font-semibold text-slate-600">Kelas</label>
        <select id="s-kelas" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs font-semibold" required>
          <option value="1">Kelas 1</option>
          <option value="2">Kelas 2</option>
          <option value="3">Kelas 3</option>
          <option value="4">Kelas 4</option>
          <option value="5">Kelas 5</option>
          <option value="6">Kelas 6</option>
        </select>
      </div>`
    : '';

  const filterKelasExcel = isSuperAdmin
    ? `<div class="flex items-center gap-1.5">
        <span class="text-[11px] font-semibold text-slate-600">Kelas Default:</span>
        <select id="import-default-kelas" class="px-2.5 py-1.5 border bg-white rounded-lg text-xs font-semibold">
          <option value="1">Kelas 1</option>
          <option value="2">Kelas 2</option>
          <option value="3">Kelas 3</option>
          <option value="4">Kelas 4</option>
          <option value="5">Kelas 5</option>
          <option value="6">Kelas 6</option>
        </select>
      </div>`
    : '';

  return `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
      <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h4 class="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3">Cara 1: Input Data Murid Secara Manual</h4>
        <form onsubmit="addSiswa(event, ${argKelas})" class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label class="text-[11px] font-semibold text-slate-600">NISN</label>
            <input id="s-nisn" placeholder="NISN Murid" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Nama Lengkap Murid</label>
            <input id="s-nama" placeholder="Nama Lengkap" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Tempat Lahir</label>
            <input id="s-tempat-lahir" placeholder="Contoh: Wonogiri" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Tanggal Lahir</label>
            <input type="date" id="s-tgl-lahir" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Jenis Kelamin</label>
            <select id="s-jk" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs">
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Agama</label>
            <select id="s-agama" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs font-semibold">
              <option value="Islam">Islam</option>
              <option value="Kristen">Kristen</option>
              <option value="Katolik">Katolik</option>
              <option value="Hindu">Hindu</option>
              <option value="Buddha">Buddha</option>
              <option value="Khonghucu">Khonghucu</option>
            </select>
          </div>
          ${fieldKelasManual}
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Nama Orang Tua / Wali</label>
            <input id="s-wali" placeholder="Nama Ayah / Ibu / Wali" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div class="md:col-span-2">
            <label class="text-[11px] font-semibold text-slate-600">Alamat Rumah</label>
            <input id="s-alamat" placeholder="Alamat lengkap tempat tinggal murid" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" required />
          </div>
          <div>
            <label class="text-[11px] font-semibold text-slate-600">Nomor HP Orang Tua / Murid</label>
            <input id="s-hp" placeholder="Contoh: 081234567890" class="w-full mt-0.5 px-3 py-2 border bg-white rounded-lg text-xs" />
          </div>
          <div class="flex items-end">
            <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold py-2">
              + Simpan Data Murid
            </button>
          </div>
        </form>
      </div>

      <div class="bg-blue-50/50 p-4 rounded-xl border border-blue-200 flex flex-col justify-between">
        <div>
          <h4 class="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Cara 2: Import Massal dari File Excel (.xlsx / .xls / .csv)</h4>
          <p class="text-[11px] text-slate-600 leading-relaxed mb-3">
            Kolom yang didukung: <b>NISN</b>, <b>Nama</b>, <b>Tempat dan Tanggal Lahir</b>, <b>Jenis Kelamin</b>, <b>Nama Orang Tua</b>, <b>Alamat Rumah</b>, dan <b>Nomor HP</b>.
          </p>
          <div class="flex flex-wrap items-center gap-2 mb-3">
            <button type="button" onclick="downloadTemplateExcelSiswa(${argKelas})"
              class="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-blue-700 border border-blue-300 px-3 py-2 rounded-lg text-xs font-semibold">
              Unduh Template Excel (.xlsx)
            </button>
            ${filterKelasExcel}
          </div>
          <label class="block border-2 border-dashed border-blue-300 bg-white hover:bg-blue-50/40 rounded-xl p-4 text-center cursor-pointer transition">
            <span class="block text-xs font-bold text-blue-700">Klik untuk Memilih File Excel Data Murid</span>
            <span class="block text-[11px] text-slate-500 mt-0.5">Mendukung format .xlsx, .xls, atau .csv</span>
            <input type="file" accept=".xlsx,.xls,.csv" onchange="handleExcelSiswaUpload(this, ${argKelas})" class="hidden" />
          </label>
        </div>
        <div id="import-siswa-preview"></div>
      </div>
    </div>
  `;
}

// =========================================================================
// 10. MODUL WALI KELAS: SISWA, PRESENSI + SUB-MENU MUTASI SISWA
// =========================================================================
async function renderSiswaKelas(el, kelas) {
  const { data: siswaKelas } = await supabaseClient
    .from('siswa')
    .select('*')
    .eq('kelas', kelas)
    .order('nama_lengkap', { ascending: true });

  (siswaKelas || []).forEach(s => itemCache[`siswa_${s.id}`] = s);

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Tambah / Import Data Murid Kelas ${kelas}</h3>
      ${buildFormTambahDanImportSiswaHtml(kelas)}
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-slate-800">Daftar Murid Aktif Kelas ${kelas} (${(siswaKelas || []).length} Murid)</h3>
      </div>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">No</th>
            <th class="p-3">NISN</th>
            <th class="p-3">Nama Lengkap</th>
            <th class="p-3">Tempat, Tgl Lahir</th>
            <th class="p-3">L/P</th>
            <th class="p-3">Nama Orang Tua</th>
            <th class="p-3">Alamat Rumah</th>
            <th class="p-3">Nomor HP</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(siswaKelas || []).length === 0 ? `<tr><td colspan="9" class="p-4 text-center text-slate-400">Belum ada murid di Kelas ${kelas}.</td></tr>` :
            siswaKelas.map((s, idx) => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3">${idx + 1}</td>
                <td class="p-3">${escapeHtml(s.nisn)}</td>
                <td class="p-3 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                <td class="p-3 whitespace-nowrap">${escapeHtml(formatTempatTanggalLahir(s))}</td>
                <td class="p-3">${escapeHtml(s.jenis_kelamin)}</td>
                <td class="p-3">${escapeHtml(s.nama_wali || '-')}</td>
                <td class="p-3 max-w-xs">${escapeHtml(s.alamat || '-')}</td>
                <td class="p-3 whitespace-nowrap">${escapeHtml(s.no_hp || '-')}</td>
                <td class="p-3 text-right space-x-2 whitespace-nowrap">
                  <button onclick="editSiswa('${s.id}', false)" class="text-blue-600 hover:underline font-semibold">Edit</button>
                  <button onclick="deleteRecord('siswa', '${s.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addSiswa(e, lockedKelas) {
  e.preventDefault();
  const kelas = lockedKelas || parseInt(document.getElementById('s-kelas').value, 10);
  const { error } = await supabaseClient.from('siswa').insert({
    nisn: document.getElementById('s-nisn').value.trim(),
    nama_lengkap: document.getElementById('s-nama').value.trim(),
    tempat_lahir: document.getElementById('s-tempat-lahir').value.trim(),
    tanggal_lahir: document.getElementById('s-tgl-lahir').value,
    jenis_kelamin: document.getElementById('s-jk').value,
    agama: document.getElementById('s-agama').value,
    kelas: kelas,
    nama_wali: document.getElementById('s-wali').value.trim(),
    alamat: document.getElementById('s-alamat').value.trim(),
    no_hp: document.getElementById('s-hp').value.trim()
  });
  if (error) return showToast('Gagal menyimpan data murid: ' + error.message, true);
  showToast('Data murid berhasil ditambahkan');
  await navigate(currentTab);
}

function editSiswa(id, allowChangeKelas) {
  const s = itemCache[`siswa_${id}`];
  if (!s) return;
  const isoDateVal = /^\d{4}-\d{2}-\d{2}$/.test(s.tanggal_lahir || '') ? s.tanggal_lahir : '';

  openEditModal('Edit Biodata Lengkap Murid', `
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">NISN</label>
        <input id="edit-s-nisn" value="${escapeHtml(s.nisn)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Nama Lengkap</label>
        <input id="edit-s-nama" value="${escapeHtml(s.nama_lengkap)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Tempat Lahir</label>
        <input id="edit-s-tempat-lahir" value="${escapeHtml(s.tempat_lahir || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Tanggal Lahir</label>
        <input type="date" id="edit-s-tgl-lahir" value="${escapeHtml(isoDateVal)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Jenis Kelamin</label>
        <select id="edit-s-jk" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          <option value="L" ${s.jenis_kelamin === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
          <option value="P" ${s.jenis_kelamin === 'P' ? 'selected' : ''}>Perempuan (P)</option>
        </select>
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Agama</label>
        <select id="edit-s-agama" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          ${DAFTAR_AGAMA.map(a => `<option value="${a}" ${s.agama === a ? 'selected' : ''}>${a}</option>`).join('')}
        </select>
      </div>
    </div>
    ${allowChangeKelas ? `
      <div>
        <label class="text-xs font-semibold text-slate-600">Kelas</label>
        <select id="edit-s-kelas" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
          ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${s.kelas === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
        </select>
      </div>
    ` : ''}
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="text-xs font-semibold text-slate-600">Nama Orang Tua / Wali</label>
        <input id="edit-s-wali" value="${escapeHtml(s.nama_wali || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
      <div>
        <label class="text-xs font-semibold text-slate-600">Nomor HP</label>
        <input id="edit-s-hp" value="${escapeHtml(s.no_hp || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
      </div>
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Alamat Rumah</label>
      <input id="edit-s-alamat" value="${escapeHtml(s.alamat || '')}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
    </div>
  `, async () => {
    const payload = {
      nisn: document.getElementById('edit-s-nisn').value.trim(),
      nama_lengkap: document.getElementById('edit-s-nama').value.trim(),
      tempat_lahir: document.getElementById('edit-s-tempat-lahir').value.trim(),
      tanggal_lahir: document.getElementById('edit-s-tgl-lahir').value,
      jenis_kelamin: document.getElementById('edit-s-jk').value,
      agama: document.getElementById('edit-s-agama').value,
      nama_wali: document.getElementById('edit-s-wali').value.trim(),
      no_hp: document.getElementById('edit-s-hp').value.trim(),
      alamat: document.getElementById('edit-s-alamat').value.trim()
    };
    if (allowChangeKelas) payload.kelas = parseInt(document.getElementById('edit-s-kelas').value, 10);

    await supabaseClient.from('siswa').update(payload).eq('id', s.id);
    closeEditModal();
    showToast('Biodata murid diperbarui');
    await navigate(currentTab);
  });
}

// =========================================================================
// 10B. PRESENSI HARIAN & SUB-MENU MUTASI SISWA (WALI KELAS)
// =========================================================================
async function renderPresensiDanMutasi(el, kelas) {
  const subMenuHtml = `
    <div class="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2">
      <button onclick="presensiSubTab = 'harian'; navigate('presensi_kelas')"
        class="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${presensiSubTab === 'harian' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'}">
        <i data-lucide="calendar-check" class="w-4 h-4"></i> Presensi Harian & Rekap Bulanan
      </button>
      <button onclick="presensiSubTab = 'mutasi'; navigate('presensi_kelas')"
        class="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${presensiSubTab === 'mutasi' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'}">
        <i data-lucide="user-plus" class="w-4 h-4"></i> Mutasi & Laporan Keadaan Murid (Agama, L/P, Masuk/Keluar)
      </button>
    </div>
  `;

  if (presensiSubTab === 'mutasi') {
    await renderSubMenuMutasiSiswa(el, kelas, subMenuHtml);
    return;
  }

  const [{ data: siswaKelas }, { data: presensiList }] = await Promise.all([
    supabaseClient.from('siswa').select('*').eq('kelas', kelas).order('nama_lengkap', { ascending: true }),
    supabaseClient.from('presensi_siswa').select('*, siswa(nama_lengkap)').eq('kelas', kelas).order('tanggal', { ascending: false })
  ]);

  (presensiList || []).forEach(p => itemCache[`pres_${p.id}`] = p);

  const today = new Date().toISOString().split('T')[0];
  const defaultMonth = getDefaultMonthString();

  el.innerHTML = `
    ${subMenuHtml}

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 class="text-sm font-bold text-slate-800">Input / Edit Presensi Harian — Kelas ${kelas}</h3>
        <input type="date" id="presensi-tanggal" value="${today}" class="px-3 py-2 border rounded-lg text-xs font-semibold" />
      </div>
      ${(siswaKelas || []).length === 0 ? `<p class="text-xs text-slate-400">Tambahkan data siswa terlebih dahulu sebelum mengisi presensi.</p>` : `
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
                  <td class="p-3 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                  <td class="p-3 flex flex-wrap gap-4">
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
      `}
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 class="text-sm font-bold text-slate-800">Riwayat & Cetak Rekap Presensi Bulanan — Kelas ${kelas}</h3>
        <div class="flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          <span class="text-xs font-semibold text-slate-600">Pilih Bulan Cetak:</span>
          <input type="month" id="rekap-presensi-bulan" value="${defaultMonth}" class="px-2 py-1 border rounded text-xs font-semibold bg-white" />
          <button onclick="cetakRekapPresensiBulanan(${kelas})"
            class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition">
            <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Rekap Presensi Bulanan
          </button>
        </div>
      </div>

      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal</th>
            <th class="p-3">Nama Siswa</th>
            <th class="p-3">Status</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(presensiList || []).length === 0 ? `<tr><td colspan="4" class="p-4 text-center text-slate-400">Belum ada riwayat presensi.</td></tr>` :
            presensiList.map(p => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3">${escapeHtml(p.tanggal)}</td>
                <td class="p-3 font-semibold">${p.siswa ? escapeHtml(p.siswa.nama_lengkap) : '-'}</td>
                <td class="p-3 font-bold">${escapeHtml(p.status)}</td>
                <td class="p-3 text-right space-x-2">
                  <button onclick="editPresensiItem('${p.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                  <button onclick="deleteRecord('presensi_siswa', '${p.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function renderSubMenuMutasiSiswa(el, kelas, subMenuHtml) {
  const [{ data: siswaKelas }, { data: mutasiList }] = await Promise.all([
    supabaseClient.from('siswa').select('*').eq('kelas', kelas).order('nama_lengkap', { ascending: true }),
    supabaseClient.from('mutasi_siswa').select('*').eq('kelas', kelas).order('tanggal', { ascending: false })
  ]);

  const siswaArr = siswaKelas || [];
  const mutasiArr = mutasiList || [];
  const mutasiBulanIni = mutasiArr.filter(m => m.bulan === mutasiBulanFilter);

  const jmlL = siswaArr.filter(s => s.jenis_kelamin === 'L').length;
  const jmlP = siswaArr.filter(s => s.jenis_kelamin === 'P').length;
  const totalAkhir = siswaArr.length;

  const masukL = mutasiBulanIni.filter(m => m.jenis_mutasi === 'Masuk' && m.jenis_kelamin === 'L').length;
  const masukP = mutasiBulanIni.filter(m => m.jenis_mutasi === 'Masuk' && m.jenis_kelamin === 'P').length;
  const keluarL = mutasiBulanIni.filter(m => m.jenis_mutasi === 'Keluar' && m.jenis_kelamin === 'L').length;
  const keluarP = mutasiBulanIni.filter(m => m.jenis_mutasi === 'Keluar' && m.jenis_kelamin === 'P').length;

  const awalL = Math.max(0, jmlL - masukL + keluarL);
  const awalP = Math.max(0, jmlP - masukP + keluarP);

  const rekapAgama = DAFTAR_AGAMA.map(ag => ({
    agama: ag,
    L: siswaArr.filter(s => s.agama === ag && s.jenis_kelamin === 'L').length,
    P: siswaArr.filter(s => s.agama === ag && s.jenis_kelamin === 'P').length,
    total: siswaArr.filter(s => s.agama === ag).length
  }));

  const today = new Date().toISOString().split('T')[0];

  el.innerHTML = `
    ${subMenuHtml}

    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-slate-700">Bulan Pelaporan Mutasi:</span>
        <input type="month" value="${mutasiBulanFilter}" onchange="mutasiBulanFilter = this.value; navigate('presensi_kelas')"
          class="px-3 py-1.5 border rounded-lg text-xs font-semibold bg-slate-50" />
      </div>
      <button onclick="cetakLaporanMutasiBulanan(${kelas})"
        class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-semibold transition">
        <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Laporan Keadaan & Mutasi Murid
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 class="text-sm font-bold text-slate-800 mb-3">1. Keadaan Murid & Rekap Mutasi (${mutasiBulanFilter})</h3>
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-2.5">Uraian Keadaan Murid</th>
              <th class="p-2.5 text-center">L</th>
              <th class="p-2.5 text-center">P</th>
              <th class="p-2.5 text-center">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            <tr class="border-b">
              <td class="p-2.5">Keadaan Awal Bulan</td>
              <td class="p-2.5 text-center">${awalL}</td>
              <td class="p-2.5 text-center">${awalP}</td>
              <td class="p-2.5 text-center font-semibold">${awalL + awalP}</td>
            </tr>
            <tr class="border-b text-emerald-700">
              <td class="p-2.5 font-medium">Mutasi Masuk Bulan Ini (+)</td>
              <td class="p-2.5 text-center">${masukL}</td>
              <td class="p-2.5 text-center">${masukP}</td>
              <td class="p-2.5 text-center font-bold">${masukL + masukP}</td>
            </tr>
            <tr class="border-b text-rose-700">
              <td class="p-2.5 font-medium">Mutasi Keluar Bulan Ini (-)</td>
              <td class="p-2.5 text-center">${keluarL}</td>
              <td class="p-2.5 text-center">${keluarP}</td>
              <td class="p-2.5 text-center font-bold">${keluarL + keluarP}</td>
            </tr>
            <tr class="bg-slate-50 font-bold text-slate-900">
              <td class="p-2.5">Keadaan Akhir Bulan (Siswa Aktif)</td>
              <td class="p-2.5 text-center">${jmlL}</td>
              <td class="p-2.5 text-center">${jmlP}</td>
              <td class="p-2.5 text-center text-emerald-700">${totalAkhir}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 class="text-sm font-bold text-slate-800 mb-3">2. Jumlah Murid Aktif Berdasarkan Agama</h3>
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-100 text-slate-600 border-b">
              <th class="p-2.5">Agama</th>
              <th class="p-2.5 text-center">Laki-laki (L)</th>
              <th class="p-2.5 text-center">Perempuan (P)</th>
              <th class="p-2.5 text-center">Total</th>
            </tr>
          </thead>
          <tbody>
            ${rekapAgama.map(r => `
              <tr class="border-b">
                <td class="p-2.5 font-medium">${r.agama}</td>
                <td class="p-2.5 text-center">${r.L}</td>
                <td class="p-2.5 text-center">${r.P}</td>
                <td class="p-2.5 text-center font-bold">${r.total}</td>
              </tr>
            `).join('')}
            <tr class="bg-slate-50 font-bold">
              <td class="p-2.5">Total Keseluruhan</td>
              <td class="p-2.5 text-center">${jmlL}</td>
              <td class="p-2.5 text-center">${jmlP}</td>
              <td class="p-2.5 text-center text-emerald-700">${totalAkhir}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Catat Mutasi Murid (Masuk / Keluar) — Kelas ${kelas}</h3>
      <form onsubmit="addMutasiSiswa(event, ${kelas})" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Jenis Mutasi</label>
          <select id="mt-jenis" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold">
            <option value="Masuk">Murid Masuk (Pindahan Masuk / Baru)</option>
            <option value="Keluar">Murid Keluar (Pindah / Mutasi Keluar)</option>
          </select>
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Tanggal Mutasi</label>
          <input type="date" id="mt-tgl" value="${today}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Nama Lengkap Murid</label>
          <input id="mt-nama" placeholder="Nama Siswa" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">NISN</label>
          <input id="mt-nisn" placeholder="NISN Siswa" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Jenis Kelamin</label>
          <select id="mt-jk" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
            <option value="L">Laki-laki (L)</option>
            <option value="P">Perempuan (P)</option>
          </select>
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Agama</label>
          <select id="mt-agama" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold">
            ${DAFTAR_AGAMA.map(a => `<option value="${a}">${a}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Asal Sekolah / Sekolah Tujuan</label>
          <input id="mt-sekolah" placeholder="Nama SD Asal / Tujuan" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <label class="text-[11px] font-semibold text-slate-600">Keterangan / No. Surat Pindah</label>
          <input id="mt-ket" placeholder="Nomor surat pindah / alasan" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" />
        </div>
        <div class="md:col-span-3 flex items-center">
          <label class="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" id="mt-sync-siswa" checked class="rounded border-slate-300" />
            <span>Otomatis perbarui daftar siswa aktif Kelas ${kelas} (tambahkan jika Masuk, hapus jika Keluar)</span>
          </label>
        </div>
        <div class="flex justify-end">
          <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-semibold">
            + Simpan Data Mutasi
          </button>
        </div>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Riwayat Mutasi Siswa Kelas ${kelas}</h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Tanggal</th>
            <th class="p-3">Jenis</th>
            <th class="p-3">Nama Siswa (NISN)</th>
            <th class="p-3">L/P</th>
            <th class="p-3">Agama</th>
            <th class="p-3">Asal / Tujuan Sekolah</th>
            <th class="p-3">Keterangan</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${mutasiArr.length === 0 ? `<tr><td colspan="8" class="p-4 text-center text-slate-400">Belum ada catatan mutasi masuk maupun keluar di Kelas ${kelas}.</td></tr>` :
            mutasiArr.map(m => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 whitespace-nowrap">${escapeHtml(m.tanggal)}</td>
                <td class="p-3">
                  <span class="px-2 py-0.5 rounded font-semibold ${m.jenis_mutasi === 'Masuk' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${escapeHtml(m.jenis_mutasi)}</span>
                </td>
                <td class="p-3 font-semibold">${escapeHtml(m.nama_siswa)} <span class="text-slate-400 font-normal">(${escapeHtml(m.nisn || '-')})</span></td>
                <td class="p-3">${escapeHtml(m.jenis_kelamin)}</td>
                <td class="p-3">${escapeHtml(m.agama)}</td>
                <td class="p-3">${escapeHtml(m.asal_atau_tujuan || '-')}</td>
                <td class="p-3">${escapeHtml(m.keterangan || '-')}</td>
                <td class="p-3 text-right">
                  <button onclick="deleteRecord('mutasi_siswa', '${m.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addMutasiSiswa(e, kelas) {
  e.preventDefault();
  const jenis = document.getElementById('mt-jenis').value;
  const tanggal = document.getElementById('mt-tgl').value;
  const bulan = tanggal.slice(0, 7);
  const nama = document.getElementById('mt-nama').value.trim();
  const nisn = document.getElementById('mt-nisn').value.trim();
  const jk = document.getElementById('mt-jk').value;
  const agama = document.getElementById('mt-agama').value;
  const sekolah = document.getElementById('mt-sekolah').value.trim();
  const ket = document.getElementById('mt-ket').value.trim();
  const syncSiswa = document.getElementById('mt-sync-siswa').checked;

  const { error } = await supabaseClient.from('mutasi_siswa').insert({
    kelas,
    bulan,
    tanggal,
    jenis_mutasi: jenis,
    nama_siswa: nama,
    nisn,
    jenis_kelamin: jk,
    agama,
    asal_atau_tujuan: sekolah,
    keterangan: ket
  });

  if (error) return showToast('Gagal menyimpan data mutasi: ' + error.message, true);

  if (syncSiswa) {
    if (jenis === 'Masuk') {
      await supabaseClient.from('siswa').insert({
        nisn: nisn || '-',
        nama_lengkap: nama,
        jenis_kelamin: jk,
        agama,
        kelas,
        nama_wali: '-'
      });
    } else if (jenis === 'Keluar') {
      if (nisn) {
        await supabaseClient.from('siswa').delete().eq('kelas', kelas).eq('nisn', nisn);
      } else {
        await supabaseClient.from('siswa').delete().eq('kelas', kelas).ilike('nama_lengkap', nama);
      }
    }
  }

  mutasiBulanFilter = bulan;
  showToast('Data mutasi murid berhasil dicatat');
  await navigate('presensi_kelas');
}

async function cetakLaporanMutasiBulanan(kelas) {
  const { bulanLabel, tanggalAkhirLabel } = getMonthRangeAndLabel(mutasiBulanFilter);

  const [{ data: siswaKelas }, { data: mutasiList }, sig] = await Promise.all([
    supabaseClient.from('siswa').select('*').eq('kelas', kelas),
    supabaseClient.from('mutasi_siswa').select('*').eq('kelas', kelas).eq('bulan', mutasiBulanFilter).order('tanggal', { ascending: true }),
    fetchSignatureInfo(kelas)
  ]);

  const siswaArr = siswaKelas || [];
  const mutasiArr = mutasiList || [];

  const jmlL = siswaArr.filter(s => s.jenis_kelamin === 'L').length;
  const jmlP = siswaArr.filter(s => s.jenis_kelamin === 'P').length;
  const masukL = mutasiArr.filter(m => m.jenis_mutasi === 'Masuk' && m.jenis_kelamin === 'L').length;
  const masukP = mutasiArr.filter(m => m.jenis_mutasi === 'Masuk' && m.jenis_kelamin === 'P').length;
  const keluarL = mutasiArr.filter(m => m.jenis_mutasi === 'Keluar' && m.jenis_kelamin === 'L').length;
  const keluarP = mutasiArr.filter(m => m.jenis_mutasi === 'Keluar' && m.jenis_kelamin === 'P').length;
  const awalL = Math.max(0, jmlL - masukL + keluarL);
  const awalP = Math.max(0, jmlP - masukP + keluarP);

  const rekapAgama = DAFTAR_AGAMA.map(ag => ({
    agama: ag,
    L: siswaArr.filter(s => s.agama === ag && s.jenis_kelamin === 'L').length,
    P: siswaArr.filter(s => s.agama === ag && s.jenis_kelamin === 'P').length,
    total: siswaArr.filter(s => s.agama === ag).length
  }));

  const html = `
    <div style="padding: 12px 18px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px;">
        <h2 style="font-size: 15px; font-weight: bold; text-transform: uppercase; margin: 0;">LAPORAN BULANAN KEADAAN & MUTASI MURID</h2>
        <p style="font-size: 12px; margin: 4px 0 0 0;">Kelas: <b>Kelas ${kelas}</b> &nbsp;|&nbsp; Bulan: <b>${bulanLabel}</b> &nbsp;|&nbsp; Wali Kelas: <b>${escapeHtml(sig.guru.nama_lengkap)}</b></p>
      </div>

      <p style="font-size: 12px; font-weight: bold; margin-bottom: 6px;">A. Rekapitulasi Keadaan Murid & Mutasi</p>
      <table style="font-size: 11px; margin-bottom: 14px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 5px; text-align: left;">Uraian</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Laki-laki</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Perempuan</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="padding: 5px;">Keadaan Awal Bulan</td><td style="padding: 5px; text-align: center;">${awalL}</td><td style="padding: 5px; text-align: center;">${awalP}</td><td style="padding: 5px; text-align: center;">${awalL + awalP}</td></tr>
          <tr><td style="padding: 5px;">Mutasi Masuk (+)</td><td style="padding: 5px; text-align: center;">${masukL}</td><td style="padding: 5px; text-align: center;">${masukP}</td><td style="padding: 5px; text-align: center;">${masukL + masukP}</td></tr>
          <tr><td style="padding: 5px;">Mutasi Keluar (-)</td><td style="padding: 5px; text-align: center;">${keluarL}</td><td style="padding: 5px; text-align: center;">${keluarP}</td><td style="padding: 5px; text-align: center;">${keluarL + keluarP}</td></tr>
          <tr style="font-weight: bold; background-color: #f8fafc;"><td style="padding: 5px;">Keadaan Akhir Bulan</td><td style="padding: 5px; text-align: center;">${jmlL}</td><td style="padding: 5px; text-align: center;">${jmlP}</td><td style="padding: 5px; text-align: center;">${jmlL + jmlP}</td></tr>
        </tbody>
      </table>

      <p style="font-size: 12px; font-weight: bold; margin-bottom: 6px;">B. Jumlah Murid Menurut Agama</p>
      <table style="font-size: 11px; margin-bottom: 14px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 5px; text-align: left;">Agama</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Laki-laki</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Perempuan</th>
            <th style="padding: 5px; width: 65px; text-align: center;">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${rekapAgama.map(r => `
            <tr>
              <td style="padding: 5px;">${r.agama}</td>
              <td style="padding: 5px; text-align: center;">${r.L}</td>
              <td style="padding: 5px; text-align: center;">${r.P}</td>
              <td style="padding: 5px; text-align: center;">${r.total}</td>
            </tr>
          `).join('')}
          <tr style="font-weight: bold; background-color: #f8fafc;">
            <td style="padding: 5px;">Total</td>
            <td style="padding: 5px; text-align: center;">${jmlL}</td>
            <td style="padding: 5px; text-align: center;">${jmlP}</td>
            <td style="padding: 5px; text-align: center;">${jmlL + jmlP}</td>
          </tr>
        </tbody>
      </table>

      <p style="font-size: 12px; font-weight: bold; margin-bottom: 6px;">C. Rincian Murid Masuk dan Keluar Bulan ${bulanLabel}</p>
      <table style="font-size: 11px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 5px; width: 28px; text-align: center;">No</th>
            <th style="padding: 5px; width: 75px;">Tanggal</th>
            <th style="padding: 5px; width: 60px;">Mutasi</th>
            <th style="padding: 5px;">Nama Murid (NISN)</th>
            <th style="padding: 5px; width: 32px; text-align: center;">L/P</th>
            <th style="padding: 5px; width: 65px;">Agama</th>
            <th style="padding: 5px;">Asal / Tujuan Sekolah</th>
            <th style="padding: 5px;">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          ${mutasiArr.length === 0
            ? `<tr><td colspan="8" style="padding: 8px; text-align: center;">Nihil (Tidak ada mutasi murid pada bulan ${bulanLabel})</td></tr>`
            : mutasiArr.map((m, idx) => `
              <tr>
                <td style="padding: 5px; text-align: center;">${idx + 1}</td>
                <td style="padding: 5px;">${escapeHtml(m.tanggal)}</td>
                <td style="padding: 5px;">${escapeHtml(m.jenis_mutasi)}</td>
                <td style="padding: 5px;">${escapeHtml(m.nama_siswa)} (${escapeHtml(m.nisn || '-')})</td>
                <td style="padding: 5px; text-align: center;">${escapeHtml(m.jenis_kelamin)}</td>
                <td style="padding: 5px;">${escapeHtml(m.agama)}</td>
                <td style="padding: 5px;">${escapeHtml(m.asal_atau_tujuan || '-')}</td>
                <td style="padding: 5px;">${escapeHtml(m.keterangan || '-')}</td>
              </tr>
            `).join('')}
        </tbody>
      </table>

      ${buildSignatureBlockHtml(sig.ks, sig.guru, tanggalAkhirLabel)}
    </div>
  `;

  triggerPrintReport(html);
}

async function cetakRekapPresensiBulanan(kelas) {
  const yyyyMm = document.getElementById('rekap-presensi-bulan').value;
  if (!yyyyMm) return showToast('Pilih bulan rekap presensi terlebih dahulu', true);

  const { daysInMonth, startDate, endDate, bulanLabel, tanggalAkhirLabel } = getMonthRangeAndLabel(yyyyMm);

  const [{ data: siswaKelas }, { data: presensiBulan }, sig] = await Promise.all([
    supabaseClient.from('siswa').select('*').eq('kelas', kelas).order('nama_lengkap', { ascending: true }),
    supabaseClient.from('presensi_siswa').select('*').eq('kelas', kelas).gte('tanggal', startDate).lte('tanggal', endDate),
    fetchSignatureInfo(kelas)
  ]);

  const siswaArr = siswaKelas || [];
  if (siswaArr.length === 0) {
    return showToast(`Belum ada data siswa di Kelas ${kelas}`, true);
  }

  const presensiMap = {};
  (presensiBulan || []).forEach(rec => {
    const dayNum = parseInt(rec.tanggal.split('-')[2], 10);
    if (!presensiMap[rec.siswa_id]) presensiMap[rec.siswa_id] = {};
    presensiMap[rec.siswa_id][dayNum] = rec.status;
  });

  const dayHeaders = Array.from({ length: daysInMonth }, (_, i) =>
    `<th style="padding: 3px 1px; text-align: center; width: 17px; font-size: 9px;">${i + 1}</th>`
  ).join('');

  const bodyRows = siswaArr.map((s, idx) => {
    const recordSiswa = presensiMap[s.id] || {};
    let countH = 0, countS = 0, countI = 0, countA = 0;

    const cells = Array.from({ length: daysInMonth }, (_, i) => {
      const st = recordSiswa[i + 1] || '';
      if (st === 'H') countH++;
      else if (st === 'S') countS++;
      else if (st === 'I') countI++;
      else if (st === 'A') countA++;
      return `<td style="padding: 3px 1px; text-align: center; font-size: 9px; font-weight: ${st && st !== 'H' ? 'bold' : 'normal'};">${st}</td>`;
    }).join('');

    return `
      <tr>
        <td style="padding: 4px; text-align: center;">${idx + 1}</td>
        <td style="padding: 4px; white-space: nowrap;">${escapeHtml(s.nama_lengkap)}</td>
        <td style="padding: 4px; text-align: center;">${escapeHtml(s.jenis_kelamin)}</td>
        ${cells}
        <td style="padding: 4px; text-align: center; font-weight: bold;">${countH}</td>
        <td style="padding: 4px; text-align: center; font-weight: bold;">${countS}</td>
        <td style="padding: 4px; text-align: center; font-weight: bold;">${countI}</td>
        <td style="padding: 4px; text-align: center; font-weight: bold;">${countA}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div style="padding: 10px 14px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 12px;">
        <h2 style="font-size: 15px; font-weight: bold; text-transform: uppercase; margin: 0;">REKAPITULASI KEHADIRAN (PRESENSI) SISWA BULANAN</h2>
        <p style="font-size: 11px; margin: 4px 0 0 0;">Kelas: <b>Kelas ${kelas}</b> &nbsp;|&nbsp; Bulan: <b>${bulanLabel}</b> &nbsp;|&nbsp; Wali Kelas: <b>${escapeHtml(sig.guru.nama_lengkap)}</b></p>
      </div>

      <table style="font-size: 10px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th rowspan="2" style="padding: 4px; width: 24px; text-align: center;">No</th>
            <th rowspan="2" style="padding: 4px; text-align: left;">Nama Siswa</th>
            <th rowspan="2" style="padding: 4px; width: 24px; text-align: center;">L/P</th>
            <th colspan="${daysInMonth}" style="padding: 3px; text-align: center;">Tanggal (${bulanLabel})</th>
            <th colspan="4" style="padding: 3px; text-align: center;">Jumlah</th>
          </tr>
          <tr style="background-color: #f1f5f9;">
            ${dayHeaders}
            <th style="padding: 3px; width: 22px; text-align: center;">H</th>
            <th style="padding: 3px; width: 22px; text-align: center;">S</th>
            <th style="padding: 3px; width: 22px; text-align: center;">I</th>
            <th style="padding: 3px; width: 22px; text-align: center;">A</th>
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
        </tbody>
      </table>

      <p style="font-size: 10px; margin-top: 6px;"><i>Keterangan: H = Hadir, S = Sakit, I = Izin, A = Alpa (Tanpa Keterangan)</i></p>

      ${buildSignatureBlockHtml(sig.ks, sig.guru, tanggalAkhirLabel)}
    </div>
  `;

  triggerPrintReport(html);
}

async function simpanPresensi(e, kelas) {
  e.preventDefault();
  const tanggal = document.getElementById('presensi-tanggal').value;
  const { data: siswaKelas } = await supabaseClient.from('siswa').select('id').eq('kelas', kelas);

  const records = (siswaKelas || []).map(s => ({
    siswa_id: s.id,
    kelas: kelas,
    tanggal: tanggal,
    status: document.querySelector(`input[name="abs-${s.id}"]:checked`).value
  }));

  const { error } = await supabaseClient.from('presensi_siswa').upsert(records, { onConflict: 'siswa_id,tanggal' });
  if (error) return showToast('Gagal menyimpan presensi: ' + error.message, true);
  showToast('Presensi harian tersimpan');
  await navigate('presensi_kelas');
}

function editPresensiItem(id) {
  const p = itemCache[`pres_${id}`];
  if (!p) return;
  openEditModal('Edit Status Kehadiran Siswa', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Status Kehadiran (${escapeHtml(p.tanggal)})</label>
      <select id="edit-pres-status" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs">
        <option value="H" ${p.status === 'H' ? 'selected' : ''}>Hadir (H)</option>
        <option value="S" ${p.status === 'S' ? 'selected' : ''}>Sakit (S)</option>
        <option value="I" ${p.status === 'I' ? 'selected' : ''}>Izin (I)</option>
        <option value="A" ${p.status === 'A' ? 'selected' : ''}>Alpa (A)</option>
      </select>
    </div>
  `, async () => {
    await supabaseClient.from('presensi_siswa').update({
      status: document.getElementById('edit-pres-status').value
    }).eq('id', p.id);
    closeEditModal();
    showToast('Status presensi diperbarui');
    await navigate('presensi_kelas');
  });
}

// =========================================================================
// 11. DAFTAR NILAI PER SEMESTER & TP DINAMIS (WALI KELAS & GURU MAPEL)
// =========================================================================
async function renderDaftarNilaiSemester(el, isWaliKelas) {
  const kelasAktif = isWaliKelas ? currentUser.kelas : nilaiState.kelas;
  const mapelAktif = isWaliKelas ? nilaiState.mapel : currentUser.mapel;
  const semesterAktif = nilaiState.semester;
  const taAktif = nilaiState.tahunAjaran;

  let qSiswa = supabaseClient.from('siswa').select('*').eq('kelas', kelasAktif).order('nama_lengkap', { ascending: true });
  if (!isWaliKelas && currentUser.jenis_guru === 'mapel_agama') {
    qSiswa = qSiswa.eq('agama', currentUser.agama);
  }

  const [{ data: siswaList }, { data: tpList }, { data: nilaiList }] = await Promise.all([
    qSiswa,
    supabaseClient
      .from('tp_mapel')
      .select('*')
      .eq('kelas', kelasAktif)
      .eq('mata_pelajaran', mapelAktif)
      .eq('semester', semesterAktif)
      .eq('tahun_ajaran', taAktif)
      .order('created_at', { ascending: true }),
    supabaseClient
      .from('nilai_semester')
      .select('*')
      .eq('kelas', kelasAktif)
      .eq('mata_pelajaran', mapelAktif)
      .eq('semester', semesterAktif)
      .eq('tahun_ajaran', taAktif)
  ]);

  const siswaArr = siswaList || [];
  const tpArr = tpList || [];
  const nilaiArr = nilaiList || [];

  tpArr.forEach(t => itemCache[`tp_${t.id}`] = t);

  const nilaiBySiswa = {};
  nilaiArr.forEach(n => {
    nilaiBySiswa[n.siswa_id] = n;
  });

  window._activeNilaiContext = {
    isWaliKelas,
    kelasAktif,
    mapelAktif,
    semesterAktif,
    taAktif,
    siswaArr,
    tpArr,
    nilaiBySiswa
  };

  el.innerHTML = `
    <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
      <div>
        <label class="text-[11px] font-bold text-slate-600 uppercase">Tahun Pembelajaran</label>
        <select onchange="nilaiState.tahunAjaran = this.value; navigate('${currentTab}')" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold bg-slate-50">
          ${['2025/2026', '2026/2027', '2027/2028'].map(ta => `<option value="${ta}" ${taAktif === ta ? 'selected' : ''}>${ta}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="text-[11px] font-bold text-slate-600 uppercase">Semester</label>
        <select onchange="nilaiState.semester = this.value; navigate('${currentTab}')" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-semibold bg-slate-50">
          <option value="Semester 1 (Ganjil)" ${semesterAktif === 'Semester 1 (Ganjil)' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
          <option value="Semester 2 (Genap)" ${semesterAktif === 'Semester 2 (Genap)' ? 'selected' : ''}>Semester 2 (Genap)</option>
        </select>
      </div>
      ${isWaliKelas ? `
        <div>
          <label class="text-[11px] font-bold text-slate-600 uppercase">Kelas</label>
          <input value="Kelas ${kelasAktif}" disabled class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-bold bg-slate-200 text-slate-600" />
        </div>
        <div>
          <label class="text-[11px] font-bold text-slate-600 uppercase">Mata Pelajaran</label>
          <select onchange="nilaiState.mapel = this.value; navigate('${currentTab}')" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-200">
            ${DAFTAR_MAPEL_WALI.map(m => `<option value="${m}" ${mapelAktif === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
      ` : `
        <div>
          <label class="text-[11px] font-bold text-slate-600 uppercase">Pilih Jenjang Kelas</label>
          <select onchange="nilaiState.kelas = Number(this.value); navigate('${currentTab}')" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-200">
            ${[1,2,3,4,5,6].map(k => `<option value="${k}" ${kelasAktif === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-[11px] font-bold text-slate-600 uppercase">Mata Pelajaran</label>
          <input value="${escapeHtml(mapelAktif)}" disabled class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-bold bg-slate-200 text-slate-600" />
        </div>
      `}
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="text-sm font-bold text-slate-800">Langkah 1: Atur Tujuan Pembelajaran (TP) — ${escapeHtml(mapelAktif)} (${escapeHtml(semesterAktif)})</h3>
          <p class="text-[11px] text-slate-500">Jumlah kolom nilai TP pada tabel di bawah akan otomatis menyesuaikan daftar TP yang Anda masukkan di sini.</p>
        </div>
        <span class="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold">Total: ${tpArr.length} TP</span>
      </div>

      <form onsubmit="addTpMapel(event)" class="grid grid-cols-1 md:grid-cols-6 gap-2.5 bg-slate-50 p-3.5 rounded-xl mb-4">
        <div>
          <input id="tp-kode" value="TP ${tpArr.length + 1}" placeholder="Kode (mis: TP 1)" class="w-full px-3 py-2 border rounded-lg text-xs font-bold" required />
        </div>
        <div class="md:col-span-4">
          <input id="tp-deskripsi" placeholder="Tuliskan deskripsi Tujuan Pembelajaran (TP) yang dinilai..." class="w-full px-3 py-2 border rounded-lg text-xs" required />
        </div>
        <div>
          <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-lg text-xs font-semibold">
            + Tambah TP
          </button>
        </div>
      </form>

      ${tpArr.length === 0 ? `<p class="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-lg">Belum ada TP yang dimasukkan untuk <b>${escapeHtml(mapelAktif)}</b> pada <b>${escapeHtml(semesterAktif)}</b>. Tambahkan minimal 1 TP agar kolom nilai TP muncul.</p>` : `
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-600 border-b">
                <th class="p-2.5 w-24">Kode TP</th>
                <th class="p-2.5">Deskripsi Tujuan Pembelajaran</th>
                <th class="p-2.5 w-28 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${tpArr.map(t => `
                <tr class="border-b hover:bg-slate-50">
                  <td class="p-2.5 font-bold text-blue-700">${escapeHtml(t.kode_tp)}</td>
                  <td class="p-2.5">${escapeHtml(t.deskripsi_tp)}</td>
                  <td class="p-2.5 text-right space-x-2">
                    <button onclick="editTpMapel('${t.id}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
                    <button onclick="deleteRecord('tp_mapel', '${t.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 class="text-sm font-bold text-slate-800">Langkah 2: Daftar Nilai Kolektif Siswa — ${escapeHtml(mapelAktif)} (Kelas ${kelasAktif})</h3>
          <p class="text-[11px] text-slate-500">Isi nilai tiap TP, ASTS, dan ASAS. Nilai Rata-rata dihitung otomatis dari seluruh komponen yang terisi.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="cetakDaftarNilaiKolektif()" class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">
            <i data-lucide="printer" class="w-3.5 h-3.5"></i> Cetak Daftar Nilai Kolektif
          </button>
          <button type="button" onclick="exportNilaiSemesterExcel()" class="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Unduh Excel (.xlsx)
          </button>
        </div>
      </div>

      ${siswaArr.length === 0 ? `<p class="text-xs text-slate-400 p-4 text-center">Belum ada peserta didik pada Kelas ${kelasAktif} yang sesuai kriteria.</p>` : `
        <form onsubmit="simpanSemuaNilaiSemester(event)">
          <table id="tabel-nilai-semester" class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-700 border-b">
                <th class="p-2.5 w-10 text-center">No</th>
                <th class="p-2.5 min-w-[170px]">Nama Siswa</th>
                <th class="p-2.5 w-20">Agama</th>
                ${tpArr.map(t => `<th class="p-2.5 text-center w-20" title="${escapeHtml(t.deskripsi_tp)}">${escapeHtml(t.kode_tp)}</th>`).join('')}
                <th class="p-2.5 text-center w-20 bg-amber-50/70">ASTS</th>
                <th class="p-2.5 text-center w-20 bg-blue-50/70">ASAS</th>
                <th class="p-2.5 text-center w-24 bg-emerald-50 text-emerald-900">Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              ${siswaArr.map((s, idx) => {
                const existing = nilaiBySiswa[s.id] || { nilai_tp: {}, asts: '', asas: '', nilai_akhir: '' };
                const tpScores = existing.nilai_tp || {};
                const initialAvg = hitungRataRataSiswa(tpArr, tpScores, existing.asts, existing.asas);

                return `
                  <tr class="border-b hover:bg-slate-50" id="row-nilai-${s.id}">
                    <td class="p-2 text-center">${idx + 1}</td>
                    <td class="p-2 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                    <td class="p-2 text-[11px] text-slate-500">${escapeHtml(s.agama)}</td>
                    ${tpArr.map(t => {
                      const val = tpScores[t.id] !== undefined && tpScores[t.id] !== null ? tpScores[t.id] : '';
                      return `
                        <td class="p-1.5 text-center">
                          <input type="number" step="0.01" min="0" max="100"
                            data-siswa="${s.id}" data-tp="${t.id}"
                            value="${val}"
                            oninput="recalcRowRataRata('${s.id}')"
                            class="nilai-tp-input w-16 px-2 py-1.5 border rounded text-center text-xs focus:ring-1 focus:ring-emerald-500 outline-none" />
                        </td>
                      `;
                    }).join('')}
                    <td class="p-1.5 text-center bg-amber-50/40">
                      <input type="number" step="0.01" min="0" max="100"
                        id="asts-${s.id}" value="${existing.asts !== '' && existing.asts !== null ? existing.asts : ''}"
                        oninput="recalcRowRataRata('${s.id}')"
                        class="w-16 px-2 py-1.5 border rounded text-center text-xs focus:ring-1 focus:ring-amber-500 outline-none" />
                    </td>
                    <td class="p-1.5 text-center bg-blue-50/40">
                      <input type="number" step="0.01" min="0" max="100"
                        id="asas-${s.id}" value="${existing.asas !== '' && existing.asas !== null ? existing.asas : ''}"
                        oninput="recalcRowRataRata('${s.id}')"
                        class="w-16 px-2 py-1.5 border rounded text-center text-xs focus:ring-1 focus:ring-blue-500 outline-none" />
                    </td>
                    <td class="p-2 text-center font-bold text-emerald-700 bg-emerald-50/50" id="avg-${s.id}">
                      ${initialAvg !== null ? initialAvg : '-'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="mt-4 flex items-center justify-between">
            <span class="text-[11px] text-slate-500">* Rata-rata = Jumlah seluruh nilai TP + ASTS + ASAS yang diisi dibagi banyaknya komponen penilaian.</span>
            <button type="submit" id="btn-simpan-nilai-kolektif" class="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg text-xs font-bold shadow">
              Simpan Semua Nilai ${escapeHtml(mapelAktif)}
            </button>
          </div>
        </form>
      `}
    </div>
  `;
}

function hitungRataRataSiswa(tpArr, tpScoresObj, astsVal, asasVal) {
  const nums = [];
  tpArr.forEach(t => {
    const v = tpScoresObj[t.id];
    if (v !== '' && v !== undefined && v !== null && !isNaN(Number(v))) {
      nums.push(Number(v));
    }
  });
  if (astsVal !== '' && astsVal !== undefined && astsVal !== null && !isNaN(Number(astsVal))) {
    nums.push(Number(astsVal));
  }
  if (asasVal !== '' && asasVal !== undefined && asasVal !== null && !isNaN(Number(asasVal))) {
    nums.push(Number(asasVal));
  }
  if (nums.length === 0) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return (sum / nums.length).toFixed(1);
}

function recalcRowRataRata(siswaId) {
  const ctx = window._activeNilaiContext;
  if (!ctx) return;
  const tpScores = {};
  ctx.tpArr.forEach(t => {
    const inp = document.querySelector(`input.nilai-tp-input[data-siswa="${siswaId}"][data-tp="${t.id}"]`);
    if (inp && inp.value !== '') tpScores[t.id] = Number(inp.value);
  });
  const astsInp = document.getElementById(`asts-${siswaId}`);
  const asasInp = document.getElementById(`asas-${siswaId}`);
  const avg = hitungRataRataSiswa(
    ctx.tpArr,
    tpScores,
    astsInp ? astsInp.value : '',
    asasInp ? asasInp.value : ''
  );
  const avgEl = document.getElementById(`avg-${siswaId}`);
  if (avgEl) avgEl.textContent = avg !== null ? avg : '-';
}

async function addTpMapel(e) {
  e.preventDefault();
  const ctx = window._activeNilaiContext;
  if (!ctx) return;

  const { error } = await supabaseClient.from('tp_mapel').insert({
    kelas: ctx.kelasAktif,
    mata_pelajaran: ctx.mapelAktif,
    semester: ctx.semesterAktif,
    tahun_ajaran: ctx.taAktif,
    kode_tp: document.getElementById('tp-kode').value.trim(),
    deskripsi_tp: document.getElementById('tp-deskripsi').value.trim(),
    created_by: currentUser.id
  });

  if (error) return showToast('Gagal menambah TP: ' + error.message, true);
  showToast('Tujuan Pembelajaran (TP) ditambahkan');
  await navigate(currentTab);
}

function editTpMapel(id) {
  const t = itemCache[`tp_${id}`];
  if (!t) return;
  openEditModal('Edit Tujuan Pembelajaran (TP)', `
    <div>
      <label class="text-xs font-semibold text-slate-600">Kode TP</label>
      <input id="edit-tp-kode" value="${escapeHtml(t.kode_tp)}" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs font-bold" required />
    </div>
    <div>
      <label class="text-xs font-semibold text-slate-600">Deskripsi Tujuan Pembelajaran</label>
      <textarea id="edit-tp-desc" rows="3" class="w-full mt-1 px-3 py-2 border rounded-lg text-xs" required>${escapeHtml(t.deskripsi_tp)}</textarea>
    </div>
  `, async () => {
    await supabaseClient.from('tp_mapel').update({
      kode_tp: document.getElementById('edit-tp-kode').value.trim(),
      deskripsi_tp: document.getElementById('edit-tp-desc').value.trim()
    }).eq('id', t.id);
    closeEditModal();
    showToast('TP berhasil diperbarui');
    await navigate(currentTab);
  });
}

async function simpanSemuaNilaiSemester(e) {
  e.preventDefault();
  const ctx = window._activeNilaiContext;
  if (!ctx || ctx.siswaArr.length === 0) return;

  const btn = document.getElementById('btn-simpan-nilai-kolektif');
  btn.disabled = true;
  btn.textContent = 'Menyimpan Nilai...';

  const payloadRows = ctx.siswaArr.map(s => {
    const tpScores = {};
    ctx.tpArr.forEach(t => {
      const inp = document.querySelector(`input.nilai-tp-input[data-siswa="${s.id}"][data-tp="${t.id}"]`);
      if (inp && inp.value !== '') {
        tpScores[t.id] = Number(inp.value);
      }
    });

    const astsRaw = document.getElementById(`asts-${s.id}`).value;
    const asasRaw = document.getElementById(`asas-${s.id}`).value;
    const astsNum = astsRaw !== '' ? Number(astsRaw) : 0;
    const asasNum = asasRaw !== '' ? Number(asasRaw) : 0;
    const avgStr = hitungRataRataSiswa(ctx.tpArr, tpScores, astsRaw, asasRaw);

    return {
      siswa_id: s.id,
      kelas: ctx.kelasAktif,
      mata_pelajaran: ctx.mapelAktif,
      semester: ctx.semesterAktif,
      tahun_ajaran: ctx.taAktif,
      nilai_tp: tpScores,
      asts: astsNum,
      asas: asasNum,
      nilai_akhir: avgStr !== null ? Number(avgStr) : 0
    };
  });

  const { error } = await supabaseClient
    .from('nilai_semester')
    .upsert(payloadRows, { onConflict: 'siswa_id,mata_pelajaran,semester,tahun_ajaran' });

  btn.disabled = false;
  btn.textContent = `Simpan Semua Nilai ${ctx.mapelAktif}`;

  if (error) return showToast('Gagal menyimpan nilai: ' + error.message, true);
  showToast(`Daftar nilai ${ctx.mapelAktif} (${ctx.semesterAktif}) berhasil disimpan!`);
  await navigate(currentTab);
}

async function cetakDaftarNilaiKolektif() {
  const ctx = window._activeNilaiContext;
  if (!ctx || ctx.siswaArr.length === 0) return showToast('Belum ada data siswa untuk dicetak', true);

  const sig = await fetchSignatureInfo(ctx.kelasAktif);
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const tpHeaders = ctx.tpArr.map(t => `<th style="padding: 5px; text-align: center; width: 42px;">${escapeHtml(t.kode_tp)}</th>`).join('');

  const rowsHtml = ctx.siswaArr.map((s, idx) => {
    const tpCells = ctx.tpArr.map(t => {
      const inp = document.querySelector(`input.nilai-tp-input[data-siswa="${s.id}"][data-tp="${t.id}"]`);
      const v = inp && inp.value !== '' ? inp.value : '-';
      return `<td style="padding: 5px; text-align: center;">${v}</td>`;
    }).join('');

    const astsVal = document.getElementById(`asts-${s.id}`).value || '-';
    const asasVal = document.getElementById(`asas-${s.id}`).value || '-';
    const avgVal = document.getElementById(`avg-${s.id}`).textContent || '-';

    return `
      <tr>
        <td style="padding: 5px; text-align: center;">${idx + 1}</td>
        <td style="padding: 5px;">${escapeHtml(s.nisn)}</td>
        <td style="padding: 5px;">${escapeHtml(s.nama_lengkap)}</td>
        ${tpCells}
        <td style="padding: 5px; text-align: center;">${astsVal}</td>
        <td style="padding: 5px; text-align: center;">${asasVal}</td>
        <td style="padding: 5px; text-align: center; font-weight: bold;">${avgVal}</td>
      </tr>
    `;
  }).join('');

  const tpLegendHtml = ctx.tpArr.length > 0 ? `
    <div style="margin-top: 10px; font-size: 10px;">
      <b>Keterangan Tujuan Pembelajaran (TP):</b>
      <ul style="margin: 3px 0 0 16px; padding: 0;">
        ${ctx.tpArr.map(t => `<li><b>${escapeHtml(t.kode_tp)}:</b> ${escapeHtml(t.deskripsi_tp)}</li>`).join('')}
      </ul>
    </div>
  ` : '';

  const html = `
    <div style="padding: 12px 18px;">
      <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px;">
        <h2 style="font-size: 15px; font-weight: bold; text-transform: uppercase; margin: 0;">DAFTAR NILAI HASIL BELAJAR SISWA</h2>
        <p style="font-size: 11px; margin: 4px 0 0 0;">
          Mata Pelajaran: <b>${escapeHtml(ctx.mapelAktif)}</b> &nbsp;|&nbsp;
          Kelas: <b>Kelas ${ctx.kelasAktif}</b> &nbsp;|&nbsp;
          <b>${escapeHtml(ctx.semesterAktif)}</b> &nbsp;|&nbsp;
          TA: <b>${escapeHtml(ctx.taAktif)}</b>
        </p>
      </div>

      <table style="font-size: 11px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 5px; width: 28px; text-align: center;">No</th>
            <th style="padding: 5px; width: 85px;">NISN</th>
            <th style="padding: 5px; text-align: left;">Nama Siswa</th>
            ${tpHeaders}
            <th style="padding: 5px; width: 45px; text-align: center;">ASTS</th>
            <th style="padding: 5px; width: 45px; text-align: center;">ASAS</th>
            <th style="padding: 5px; width: 55px; text-align: center;">Rata-rata</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      ${tpLegendHtml}
      ${buildSignatureBlockHtml(sig.ks, sig.guru, todayStr)}
    </div>
  `;

  triggerPrintReport(html);
}

function exportNilaiSemesterExcel() {
  const ctx = window._activeNilaiContext;
  if (!ctx || ctx.siswaArr.length === 0) return showToast('Belum ada data nilai untuk diunduh', true);

  const header = ['No', 'NISN', 'Nama Siswa', 'Agama', ...ctx.tpArr.map(t => t.kode_tp), 'ASTS', 'ASAS', 'Rata-rata'];
  const rows = ctx.siswaArr.map((s, idx) => {
    const tpVals = ctx.tpArr.map(t => {
      const inp = document.querySelector(`input.nilai-tp-input[data-siswa="${s.id}"][data-tp="${t.id}"]`);
      return inp && inp.value !== '' ? Number(inp.value) : '';
    });
    const astsVal = document.getElementById(`asts-${s.id}`).value;
    const asasVal = document.getElementById(`asas-${s.id}`).value;
    const avgVal = document.getElementById(`avg-${s.id}`).textContent;

    return [
      idx + 1,
      s.nisn,
      s.nama_lengkap,
      s.agama,
      ...tpVals,
      astsVal !== '' ? Number(astsVal) : '',
      asasVal !== '' ? Number(asasVal) : '',
      avgVal !== '-' ? Number(avgVal) : ''
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Nilai');
  const safeMapel = ctx.mapelAktif.replace(/\s+/g, '_');
  const safeSem = ctx.semesterAktif.includes('1') ? 'Smt1' : 'Smt2';
  XLSX.writeFile(wb, `Nilai_${safeMapel}_Kelas_${ctx.kelasAktif}_${safeSem}.xlsx`);
}

// =========================================================================
// 12. PERANGKAT PEMBELAJARAN (WALI KELAS & GURU MAPEL) & SISWA MAPEL
// =========================================================================
async function renderPerangkatKelas(el, kelas) {
  const { data: list } = await supabaseClient.from('perangkat_pembelajaran').select('*').eq('kelas', kelas).order('created_at', { ascending: false });

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Unggah Link Google Drive Perangkat Pembelajaran (Kelas ${kelas})</h3>
      <form onsubmit="addPerangkat(event, ${kelas}, null)" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pk-jenis" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="Modul Ajar / RPP">Modul Ajar / RPP</option>
          <option value="ATP & TP">ATP & TP</option>
          <option value="Prota & Promes">Prota & Promes</option>
          <option value="KKTP">KKTP</option>
          <option value="LKPD & Bahan Ajar">LKPD & Bahan Ajar</option>
        </select>
        <input id="pk-mapel" placeholder="Mata Pelajaran (mis: Matematika)" class="px-3 py-2 border rounded-lg text-xs" required />
        <input type="url" id="pk-link" placeholder="https://drive.google.com/..." class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2">+ Simpan Tautan</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Jenis Dokumen</th>
            <th class="p-3">Mapel</th>
            <th class="p-3">Link Drive</th>
            <th class="p-3">Status KS</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(list || []).length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada perangkat pembelajaran.</td></tr>` :
            list.map(p => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${escapeHtml(p.jenis_dokumen)}</td>
                <td class="p-3">${escapeHtml(p.mata_pelajaran)}</td>
                <td class="p-3"><a href="${escapeHtml(p.link_drive)}" target="_blank" class="text-blue-600 underline font-semibold">Buka Dokumen</a></td>
                <td class="p-3"><span class="px-2 py-0.5 rounded font-semibold ${p.status_verifikasi === 'Sudah Diperiksa' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${escapeHtml(p.status_verifikasi)}</span></td>
                <td class="p-3 text-right"><button onclick="deleteRecord('perangkat_pembelajaran', '${p.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button></td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function renderSiswaMapel(el) {
  let query = supabaseClient.from('siswa').select('*').order('kelas', { ascending: true }).order('nama_lengkap', { ascending: true });
  if (currentUser.jenis_guru === 'mapel_agama') query = query.eq('agama', currentUser.agama);
  const { data: siswaList } = await query;

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <h3 class="text-sm font-bold text-slate-800 mb-3">
        ${currentUser.jenis_guru === 'mapel_agama'
          ? `Daftar Peserta Didik Beragama ${escapeHtml(currentUser.agama)} (Kelas 1–6)`
          : 'Daftar Seluruh Peserta Didik (Kelas 1–6)'}
      </h3>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">NISN</th>
            <th class="p-3">Nama Lengkap</th>
            <th class="p-3">Tempat, Tgl Lahir</th>
            <th class="p-3">L/P</th>
            <th class="p-3">Agama</th>
            <th class="p-3">Nama Orang Tua</th>
            <th class="p-3">Nomor HP</th>
          </tr>
        </thead>
        <tbody>
          ${(siswaList || []).length === 0 ? `<tr><td colspan="8" class="p-4 text-center text-slate-400">Tidak ada data siswa yang sesuai.</td></tr>` :
            siswaList.map(s => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${s.kelas}</td>
                <td class="p-3">${escapeHtml(s.nisn)}</td>
                <td class="p-3 font-semibold">${escapeHtml(s.nama_lengkap)}</td>
                <td class="p-3 whitespace-nowrap">${escapeHtml(formatTempatTanggalLahir(s))}</td>
                <td class="p-3">${escapeHtml(s.jenis_kelamin)}</td>
                <td class="p-3">${escapeHtml(s.agama)}</td>
                <td class="p-3">${escapeHtml(s.nama_wali || '-')}</td>
                <td class="p-3 whitespace-nowrap">${escapeHtml(s.no_hp || '-')}</td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function renderPerangkatMapel(el) {
  const { data: list } = await supabaseClient.from('perangkat_pembelajaran').select('*').eq('mata_pelajaran', currentUser.mapel).order('kelas', { ascending: true });

  el.innerHTML = `
    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Unggah Perangkat Ajar ${escapeHtml(currentUser.mapel)} (Google Drive)</h3>
      <form onsubmit="addPerangkat(event, null, '${escapeHtml(currentUser.mapel)}')" class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl">
        <select id="pk-kelas" class="px-3 py-2 border rounded-lg text-xs" required>
          ${[1,2,3,4,5,6].map(k => `<option value="${k}">Kelas ${k}</option>`).join('')}
        </select>
        <select id="pk-jenis" class="px-3 py-2 border rounded-lg text-xs" required>
          <option value="Modul Ajar / RPP">Modul Ajar / RPP</option>
          <option value="ATP & TP">ATP & TP</option>
          <option value="Prota & Promes">Prota & Promes</option>
          <option value="KKTP">KKTP</option>
          <option value="LKPD & Bahan Ajar">LKPD & Bahan Ajar</option>
        </select>
        <input type="url" id="pk-link" placeholder="https://drive.google.com/..." class="px-3 py-2 border rounded-lg text-xs" required />
        <button type="submit" class="bg-emerald-600 text-white rounded-lg text-xs font-semibold py-2">+ Simpan Tautan</button>
      </form>
    </div>

    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b">
            <th class="p-3">Kelas</th>
            <th class="p-3">Jenis Dokumen</th>
            <th class="p-3">Link Drive</th>
            <th class="p-3">Status KS</th>
            <th class="p-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${(list || []).length === 0 ? `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada perangkat ajar ${escapeHtml(currentUser.mapel)}.</td></tr>` :
            list.map(p => `
              <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold">Kelas ${p.kelas}</td>
                <td class="p-3 font-semibold">${escapeHtml(p.jenis_dokumen)}</td>
                <td class="p-3"><a href="${escapeHtml(p.link_drive)}" target="_blank" class="text-blue-600 underline font-semibold">Buka Dokumen</a></td>
                <td class="p-3"><span class="px-2 py-0.5 rounded font-semibold ${p.status_verifikasi === 'Sudah Diperiksa' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${escapeHtml(p.status_verifikasi)}</span></td>
                <td class="p-3 text-right"><button onclick="deleteRecord('perangkat_pembelajaran', '${p.id}')" class="text-rose-600 hover:underline font-semibold">Hapus</button></td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function addPerangkat(e, lockedKelas, lockedMapel) {
  e.preventDefault();
  const kelas = lockedKelas || parseInt(document.getElementById('pk-kelas').value);
  const mapel = lockedMapel || document.getElementById('pk-mapel').value;
  const { error } = await supabaseClient.from('perangkat_pembelajaran').insert({
    kelas,
    mata_pelajaran: mapel,
    jenis_dokumen: document.getElementById('pk-jenis').value,
    link_drive: document.getElementById('pk-link').value,
    guru_nama: currentUser.name
  });
  if (error) return showToast('Gagal menyimpan perangkat: ' + error.message, true);
  showToast('Tautan perangkat pembelajaran tersimpan');
  await navigate(currentTab);
}
