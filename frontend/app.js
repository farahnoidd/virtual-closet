const API_BASE = localStorage.getItem('vc_api') || (['localhost','127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:8000' : 'https://virtual-closet-tawny.vercel.app');
const $ = s => document.querySelector(s);
const CATS = ['Atasan', 'Bawahan', 'Alas Kaki', 'Tas', 'Aksesoris'];
const COL = [
  ['Gading', '#EDE6D8'],
  ['Zaitun', '#4A5240'],
  ['Cokelat', '#A68A64'],
  ['Arang', '#2B2A28'],
  ['Putih', '#F3F0EA'],
  ['Abu', '#9C968C']
];
const P = {
  Atasan: '<path d="M30 15 42 10Q50 20 58 10L70 15 88 32 78 42 70 36V88H30V36L22 42 12 32Z"/>',
  Bawahan: '<path d="M32 8H68L74 90H54L50 40 46 90H26Z"/>',
  'Alas Kaki': '<path d="M10 52H38L48 62Q72 62 90 70V82H10Z"/>',
  Tas: '<path d="M25 40H75L80 88H20Z"/><path d="M36 40V30Q50 12 64 30V40" fill="none" stroke="#0004" stroke-width="4"/>',
  Aksesoris: '<circle cx="30" cy="52" r="17" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="70" cy="52" r="17" fill="none" stroke="currentColor" stroke-width="6"/><path d="M47 50H53" stroke="currentColor" stroke-width="5"/>'
};

const svg = (c, col) => `<svg viewBox="0 0 100 100" style="color:${col};fill:${col};stroke:#0003;stroke-width:1.2" role="img">${P[c]}</svg>`;
const ld = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch (_e) {
    return d;
  }
};
const sv = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (_e) {
    return undefined;
  }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const DEFAULT_ITEMS = [
  ['Kemeja linen', 'Atasan', 0],
  ['Sweater zaitun', 'Atasan', 1],
  ['Celana chino', 'Bawahan', 2],
  ['Celana arang', 'Bawahan', 3],
  ['Sneakers putih', 'Alas Kaki', 4],
  ['Tas tote', 'Tas', 2],
  ['Kacamata', 'Aksesoris', 3],
  ['Kaos putih', 'Atasan', 4]
].map((a, i) => ({ id: i + 1, n: a[0], c: a[1], k: a[2], img: '' }));

let scr = document.body.dataset.s,
    mode = document.body.dataset.m || 'login',
    fc = 'Semua',
    fk = -1,
    q = '',
    sel = -1,
    toastT,
    userProfile = ld('vc_user', null);

function getUserTag() {
  const raw =
    userProfile?.email ||
    userProfile?.username ||
    ld('vc_user', null)?.email ||
    'guest';
  return String(raw).trim().toLowerCase().replace(/[^a-z0-9._-]/g, '_') || 'guest';
}

const uKey = base => `${base}_${getUserTag()}`;

let items = [];
let outfits = [];
let cv = [];

function loadUserData() {
  const tag = getUserTag();
  const iKey = `vc_i_${tag}`;
  const oKey = `vc_o_${tag}`;
  const cKey = `vc_cv_${tag}`;

  if (tag !== 'guest' && localStorage.getItem(iKey) === null && localStorage.getItem('vc_i') !== null) {
    localStorage.setItem(iKey, localStorage.getItem('vc_i'));
    localStorage.removeItem('vc_i');
  }
  if (tag !== 'guest' && localStorage.getItem(oKey) === null && localStorage.getItem('vc_o') !== null) {
    localStorage.setItem(oKey, localStorage.getItem('vc_o'));
    localStorage.removeItem('vc_o');
  }

  items = ld(iKey, DEFAULT_ITEMS);
  outfits = ld(oKey, []);
  cv = ld(cKey, []);
  sel = -1;
}

loadUserData();

const save = () => {
  sv(uKey('vc_i'), items);
  sv(uKey('vc_o'), outfits);
};
const pcv = () => sv(uKey('vc_cv'), cv);

const it = id => items.find(x => x.id == id) || { c: 'Atasan', k: 0, n: '?', img: '' };
const toast = m => {
  clearTimeout(toastT);
  document.querySelector('.toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(m)}</div>`);
  toastT = setTimeout(() => document.querySelector('.toast')?.remove(), 2400);
};

const PG = {
  auth: 'login.html',
  lemari: 'lemari.html',
  tambah: 'tambah-item.html',
  canvas: 'mix-match.html',
  outfit: 'outfit-saya.html',
  style: 'panduan-gaya.html',
  profil: 'profil.html'
};
const go = s => { location.href = PG[s]; };
const goT = (s, m) => {
  try {
    sessionStorage.vcT = m;
  } catch (_e) {
    return go(s);
  }
  go(s);
};

const getToken = () => localStorage.getItem('vc_token') || '';
function logout() {
  localStorage.removeItem('vc_token');
  localStorage.removeItem('vc_user');
  userProfile = null;
  goT('auth', 'Berhasil keluar dari akun');
}
function checkAuthGuard() {
  const token = getToken();
  if (scr !== 'auth' && scr !== 'style' && !token) {
    goT('auth', 'Silakan masuk terlebih dahulu');
    return false;
  }
  if (scr === 'auth' && token) {
    go('lemari');
    return false;
  }
  return true;
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data.detail)
      ? data.detail.map(err => `${err.loc?.[err.loc.length - 1] || 'Input'}: ${err.msg}`).join(', ')
      : (typeof data.detail === 'string' ? data.detail : `Permintaan gagal (${res.status})`);
    throw new Error(detailMsg);
  }
  return data;
}

const NAV = [
  ['lemari', 'Lemari'],
  ['canvas', 'Mix & Match'],
  ['outfit', 'Outfit Saya'],
  ['profil', 'Profil']
];

const nav = () => `
  <nav class="top">
    <div class="in">
      <span class="logo">Virtual Closet</span>
      ${NAV.map(n => `<button class="nl ${scr == n[0] ? 'on' : ''}" onclick="go('${n[0]}')">${n[1]}</button>`).join('')}
      <button class="btn o sm" onclick="logout()" aria-label="Keluar akun">Keluar</button>
    </div>
  </nav>
  <nav class="bot">
    ${NAV.map(n => `<button class="nl ${scr == n[0] ? 'on' : ''}" onclick="go('${n[0]}')">${n[1]}</button>`).join('')}
  </nav>`;

const card = i => {
  const x = i.c ? i : it(i);
  if (x.img) {
    return `<div class="tile" style="padding:8%"><img src="${x.img}" alt="${esc(x.n)}" style="width:100%;height:100%;object-fit:contain;border-radius:8px"></div>`;
  }
  return `<div class="tile">${svg(x.c, COL[x.k][1])}</div>`;
};

function tambah() {
  return '<div class="card" id="fw" style="padding:24px;max-width:560px;margin:auto;display:grid;gap:12px"></div>';
}

function render() {
  const a = $('#app');
  if (!a) return;
  if (scr == 'auth') {
    a.innerHTML = authH();
  } else {
    a.innerHTML = nav() + `<main class="wrap">${{ lemari, canvas, outfit, style, tambah, profil }[scr]()}</main>`;
    if (scr == 'canvas') {
      bindCv();
      syncCanvasBackend();
    }
    if (scr == 'outfit') {
      syncOutfitsBackend();
    }
    if (scr == 'profil') loadProfilData();
  }
}

function authH() {
  const r = mode == 'register';
  return `
    <div class="auth">
      <section class="hero">
        <span class="logo" style="font-size:30px">Virtual Closet</span>
        <div><h1>Jangan sampai beli lagi baju yang ternyata sudah punya.</h1></div>
        <div class="fl">
          ${[[0, -6], [4, 5], [2, -3], [5, 8]].map(([k, d], i) =>
            svg(['Atasan', 'Bawahan', 'Tas', 'Alas Kaki'][i], COL[k][1])
              .replace('<svg', `<svg style="--r:${d}deg;color:${COL[k][1]};fill:${COL[k][1]};stroke:#0003"`)
          ).join('')}
        </div>
      </section>
      <section class="fm">
        <form onsubmit="return auth(event)" novalidate>
          <h2>${r ? 'Buat akun' : 'Selamat datang kembali'}</h2>
          ${r ? '<label>Nama<input id="an" autocomplete="name" placeholder="Nama lengkap"></label>' : ''}
          <label>Email<input id="ae" type="email" autocomplete="email" placeholder="nama@email.com"></label>
          <label>Kata sandi<input id="ap" type="password" autocomplete="${r ? 'new' : 'current'}-password" placeholder="Minimal 8 karakter"></label>
          <p class="msg" id="am" role="alert"></p>
          <button class="btn" id="abtn">${r ? 'Daftar' : 'Masuk'}</button>
          <button type="button" class="chip" onclick="location.href='${r ? 'login' : 'register'}.html'">
            ${r ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </button>
        </form>
      </section>
    </div>`;
}

async function auth(e) {
  e.preventDefault();
  const em = $('#ae'), pw = $('#ap'), nm = $('#an'), msg = $('#am'), btn = $('#abtn');
  let m = '';
  [em, pw, nm].forEach(x => x && x.classList.remove('err'));

  if (nm && !nm.value.trim()) {
    m = 'Nama wajib diisi.';
    nm.classList.add('err');
  } else if (!/^\S+@\S+\.\S+$/.test(em.value)) {
    m = 'Format email belum benar, contoh: nama@email.com.';
    em.classList.add('err');
  } else if (pw.value.length < 8) {
    m = 'Kata sandi minimal 8 karakter.';
    pw.classList.add('err');
  }

  if (m) {
    msg.textContent = m;
    return false;
  }

  const email = em.value.trim().toLowerCase();
  const password = pw.value;
  const nama = nm ? nm.value.trim() : email.split('@')[0];

  btn.disabled = true;
  btn.textContent = mode == 'register' ? 'Mendaftarkan...' : 'Memproses...';
  msg.textContent = '';

  try {
    if (mode == 'register') {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, name: nama, password })
      });
    }
    const loginRes = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, name: nama, password })
    });
    localStorage.setItem('vc_token', loginRes.access_token);
    userProfile = { email, nama };
    sv('vc_user', userProfile);
    loadUserData();
    goT('lemari', mode == 'register' ? 'Akun berhasil dibuat!' : 'Selamat datang kembali!');
  } catch (err) {
    if (err.message.includes('Failed to fetch')) {
      localStorage.setItem('vc_token', `local_${Date.now()}`);
      userProfile = { email, nama };
      sv('vc_user', userProfile);
      loadUserData();
      goT('lemari', mode == 'register' ? 'Akun lokal dibuat (mode offline)' : 'Masuk dengan mode offline');
    } else {
      msg.textContent = err.message;
    }
  } finally {
    btn.disabled = false;
    btn.textContent = mode == 'register' ? 'Daftar' : 'Masuk';
  }
  return false;
}

function profil() {
  const u = userProfile || { nama: 'Pengguna', email: '-' };
  const byCat = CATS.map(c => ({
    cat: c,
    count: items.filter(i => i.c === c).length
  }));

  return `
    <div style="max-width:720px;margin:0 auto;display:grid;gap:20px">
      <div class="row" style="justify-content:space-between">
        <h2>Profil Pengguna</h2>
        <button class="btn o sm" onclick="logout()">Keluar Akun</button>
      </div>
      <div class="card" style="padding:24px;display:flex;gap:18px;align-items:center;flex-wrap:wrap">
        <div style="width:68px;height:68px;border-radius:50%;background:var(--ol);color:#fff;display:grid;place-items:center;font-size:26px;font-family:'Cormorant Garamond',serif">
          ${esc((u.nama || u.email || 'U')[0].toUpperCase())}
        </div>
        <div style="flex:1;min-width:200px">
          <h3 id="pf-name">${esc(u.nama || 'Pengguna Virtual Closet')}</h3>
          <p id="pf-email" style="color:var(--t2)">${esc(u.email)}</p>
          <small id="pf-status" style="color:var(--ol)">Memeriksa sesi server...</small>
        </div>
      </div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
        <div class="card" style="padding:18px">
          <small style="color:var(--t2)">Total Pakaian</small>
          <h2 style="margin-top:4px">${items.length}</h2>
        </div>
        <div class="card" style="padding:18px">
          <small style="color:var(--t2)">Total Outfit</small>
          <h2 style="margin-top:4px">${outfits.length}</h2>
        </div>
        <div class="card" style="padding:18px">
          <small style="color:var(--t2)">Kategori Terbanyak</small>
          <h3 style="margin-top:8px">${esc(byCat.sort((a, b) => b.count - a.count)[0]?.cat || '-')}</h3>
        </div>
      </div>
      <div class="card" style="padding:20px">
        <h3 style="margin-bottom:12px">Ringkasan Koleksi per Kategori</h3>
        <div class="row">
          ${CATS.map(c => `<span class="chip">${c}: <b>${items.filter(i => i.c === c).length}</b></span>`).join('')}
        </div>
      </div>
    </div>`;
}

async function loadProfilData() {
  const st = $('#pf-status');
  try {
    const me = await apiFetch('/auth/me');
    const updated = { ...(userProfile || {}), email: me.email, nama: userProfile?.nama || me.email.split('@')[0] };
    userProfile = updated;
    sv('vc_user', updated);
    loadUserData();
    if ($('#pf-email')) $('#pf-email').textContent = me.email;
    if (st) st.textContent = 'Terhubung ke API FastAPI (/auth/me)';
  } catch (_err) {
    if (st) st.textContent = 'Sesi lokal aktif (API offline / token kedaluwarsa)';
  }
}

function lemari() {
  const l = items.filter(x =>
    (fc == 'Semua' || x.c == fc) &&
    (fk < 0 || x.k == fk) &&
    x.n.toLowerCase().includes(q.toLowerCase())
  );
  return `
    <div class="row" style="justify-content:space-between;margin-bottom:16px">
      <h2>Lemari kamu</h2>
      <button class="btn" onclick="go('tambah')">Tambah Item</button>
    </div>
    <input placeholder="Cari item…" value="${esc(q)}" oninput="q=this.value;lg()" aria-label="Cari item" style="max-width:360px;margin-bottom:12px">
    <div class="row" style="margin-bottom:10px">
      ${['Semua', ...CATS].map(c => `<button class="chip ${fc == c ? 'on' : ''}" onclick="fc='${c}';render()">${c}</button>`).join('')}
    </div>
    <div class="row" style="margin-bottom:18px">
      <span style="color:var(--t2)">Warna</span>
      <button class="chip ${fk < 0 ? 'on' : ''}" onclick="fk=-1;render()">Semua</button>
      ${COL.map((c, i) => `<button class="chip ${fk == i ? 'on' : ''}" onclick="fk=${i};render()"><span class="dot" style="background:${c[1]}"></span> ${c[0]}</button>`).join('')}
    </div>
    <div id="lg">${lgH(l)}</div>`;
}

const lgH = l => l.length
  ? `<div class="grid">${l.map(x => `
      <article class="card it">
        ${card(x)}
        <div class="qa">
          <button onclick="view(${x.id})">Lihat</button>
          <button onclick="edit(${x.id})">Edit</button>
          <button onclick="del(${x.id})">Hapus</button>
        </div>
        <b>${esc(x.n)}</b>
        <small><span class="dot" style="background:${COL[x.k][1]}"></span>${esc(x.c)} · ${esc(COL[x.k][0])}</small>
      </article>`).join('')}</div>`
  : `<div class="card" style="padding:48px;text-align:center">
      <div style="width:90px;margin:auto">${svg('Atasan', '#D9D2C6')}</div>
      <h3 style="margin:10px 0 6px">Lemari kamu masih kosong</h3>
      <p style="color:var(--t2);margin-bottom:14px">Tidak ada item yang cocok. Ubah filter atau tambahkan pakaian pertamamu.</p>
      <button class="btn" onclick="go('tambah')">Tambah Item</button>
    </div>`;

const lg = () => {
  const el = $('#lg');
  if (!el) return;
  el.innerHTML = lgH(items.filter(x =>
    (fc == 'Semua' || x.c == fc) &&
    (fk < 0 || x.k == fk) &&
    x.n.toLowerCase().includes(q.toLowerCase())
  ));
};

const dlg = h => {
  $('#dl')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="dlg" id="dl" onclick="if(event.target==this)cl()" role="dialog" aria-modal="true"><div class="card">${h}</div></div>`);
};
const cl = () => $('#dl')?.remove();
const view = id => {
  const x = it(id);
  dlg(`<div style="width:200px;margin:auto">${card(x)}</div><h3>${esc(x.n)}</h3><p style="color:var(--t2)">${esc(x.c)} · ${esc(COL[x.k][0])}</p><button class="btn o" onclick="cl()">Tutup</button>`);
};
const edit = id => {
  const x = it(id);
  const n = prompt('Nama item', x.n);
  if (n && n.trim()) { x.n = n.trim(); save(); render(); }
};
const del = id => {
  items = items.filter(x => x.id != id);
  save();
  render();
  toast('Item dihapus');
};

let fl = {};
function addFlow() { fl = { s: 1, src: null, file: null, n: '', c: 'Atasan', k: 0, err: '' }; stepH(); }
function stepH() {
  const s = fl.s;
  let h;
  if (s == 1) {
    h = `<h3>Tambah item</h3>
      <div class="drop" id="dz" ondragover="event.preventDefault()" ondrop="event.preventDefault();pick(event.dataTransfer.files[0])">
        <p style="margin-bottom:12px">Seret foto pakaian ke sini</p>
        <div class="row" style="justify-content:center">
          <label class="btn sm" style="cursor:pointer">Unggah foto<input type="file" accept="image/*" hidden onchange="pick(this.files[0])"></label>
          <label class="btn o sm" style="cursor:pointer">Ambil gambar<input type="file" accept="image/*" capture="environment" hidden onchange="pick(this.files[0])"></label>
          <button class="btn o sm" onclick="fl.src='demo';proc()">Pakai contoh</button>
        </div>
      </div>
      <p class="msg" role="alert">${esc(fl.err)}</p>
      <button class="btn o" onclick="go('lemari')">Batal</button>`;
  }
  if (s == 2) {
    h = `<h3>Menghapus latar belakang…</h3><div class="pg"><i id="pb"></i></div><p style="color:var(--t2)">Mohon tunggu sebentar.</p>`;
  }
  if (s == 3) {
    const previewImg = fl.src && fl.src !== 'demo'
      ? `<img src="${fl.src}" style="width:100%;height:100%;object-fit:contain;border-radius:8px">`
      : svg(fl.c, COL[fl.k][1]);
    h = `<h3>Periksa hasil</h3>
      <div class="row" style="flex-wrap:nowrap">
        <div style="flex:1"><small>Asli</small><div class="tile" style="background:#d8d2c8">${fl.src != 'demo' ? `<img src="${fl.src}" style="width:100%;height:100%;object-fit:cover;border-radius:8px">` : svg(fl.c, '#8a8276')}</div></div>
        <div style="flex:1"><small>Hasil di Lemari</small><div class="tile">${previewImg}</div></div>
      </div>
      <label>Nama item<input id="fn" value="${esc(fl.n)}" placeholder="mis. Kemeja linen"></label>
      <div class="row">${CATS.map(c => `<button class="chip ${fl.c == c ? 'on' : ''}" onclick="fl.n=$('#fn').value;fl.c='${c}';stepH()">${c}</button>`).join('')}</div>
      <div class="row">${COL.map((c, i) => `<button class="sw ${fl.k == i ? 'on' : ''}" style="background:${c[1]};${fl.k == i ? 'outline:2px solid var(--ol)' : ''}" title="${c[0]}" aria-label="${c[0]}" onclick="fl.n=$('#fn').value;fl.k=${i};stepH()"></button>`).join('')}</div>
      <p class="msg" role="alert">${esc(fl.err)}</p>
      <div class="row"><button class="btn" onclick="fin()">Simpan ke Lemari</button><button class="btn o" onclick="go('lemari')">Batal</button></div>`;
  }
  const fw = $('#fw');
  if (fw) fw.innerHTML = h;
}

function pick(f) {
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    fl.err = 'Format tidak didukung. Pilih file gambar (JPG, PNG, atau WebP).';
    return stepH();
  }
  if (f.size > 8e6) {
    fl.err = 'Ukuran file melebihi 8 MB. Pilih foto yang lebih kecil.';
    return stepH();
  }
  fl.file = f;
  const r = new FileReader();
  r.onload = () => { fl.src = r.result; proc(); };
  r.readAsDataURL(f);
}

function proc() {
  fl.s = 2;
  fl.err = '';
  stepH();
  let p = 0;
  const t = setInterval(() => {
    p += 15;
    const b = $('#pb');
    if (!b) return clearInterval(t);
    b.style.width = Math.min(p, 100) + '%';
    if (p >= 100) { clearInterval(t); fl.s = 3; stepH(); }
  }, 160);
}

async function fin() {
  const n = $('#fn').value.trim();
  if (!n) {
    fl.n = '';
    fl.err = 'Nama item wajib diisi.';
    return stepH();
  }
  let id = Date.now();
  let img = '';
  if (fl.file) {
    const form = new FormData();
    form.append('photo', fl.file);
    try {
      const res = await apiFetch(`/items?name=${encodeURIComponent(n)}&category=${encodeURIComponent(fl.c)}`, { method: 'POST', body: form });
      id = res.id;
      img = res.photo_url;
    } catch (e) {
      fl.n = n;
      fl.err = e.message;
      return stepH();
    }
  }
  items.unshift({ id, n, c: fl.c, k: fl.k, img });
  save();
  goT('lemari', 'Item tersimpan di lemari');
}
let lc = 'Atasan';
let cvUndo = [];
let cvRedo = [];

function normalizeItemRecord(raw, idx) {
  const cat = CATS.includes(raw.c) ? raw.c : (CATS.includes(raw.category) ? raw.category : 'Atasan');
  const colIdx = Number.isInteger(raw.k) && COL[raw.k] ? raw.k : 0;
  return {
    id: raw.id ?? idx + 1,
    n: raw.n || raw.name || `Item ${idx + 1}`,
    c: cat,
    k: colIdx,
        img: raw.img || raw.photo_url || raw.image_url || raw.image || ''
  };
}

function normalizeOutfitRecord(raw, idx) {
  const rawItems = Array.isArray(raw.c) ? raw.c : (Array.isArray(raw.items) ? raw.items : []);
  const sorted = [...rawItems].sort((a, b) => (a.z_index ?? 0) - (b.z_index ?? 0));
  return {
    id: raw.id ?? Date.now() + idx,
    n: raw.n || raw.name || `Outfit ${idx + 1}`,
    d: raw.d || raw.date || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    c: sorted.map(item => ({
      id: item.id ?? item.item_id,
      x: Number(item.x ?? 30),
      y: Number(item.y ?? 30),
      w: Number(item.w ?? (item.scale ? item.scale * 38 : 38)),
      r: Number(item.r ?? item.rotation ?? 0),
      f: item.f ?? (item.flip ? 1 : 0)
    }))
  };
}

async function syncCanvasBackend() {
  if (!getToken()) return;
  try {
    const res = await apiFetch('/items');
    const list = Array.isArray(res) ? res : (Array.isArray(res.items) ? res.items : []);
    if (list.length) {
      items = list.map(normalizeItemRecord);
      save();
      const n = $('#on')?.value || '';
      render();
      if ($('#on')) $('#on').value = n;
    }
  } catch (_e) {
    return undefined;
  }
}

async function syncOutfitsBackend() {
  if (!getToken()) return;
  try {
    const res = await apiFetch('/outfits');
    const list = Array.isArray(res) ? res : (Array.isArray(res.outfits) ? res.outfits : []);
    if (list.length) {
      const serverOutfits = list.map(normalizeOutfitRecord);
      const localOnly = outfits.filter(lo => !serverOutfits.some(so => so.id == lo.id || so.n === lo.n));
      outfits = [...serverOutfits, ...localOnly];
      save();
      if (scr == 'outfit') {
        const a = $('#app');
        if (a) a.innerHTML = nav() + `<main class="wrap">${outfit()}</main>`;
      }
    }
  } catch (_e) {
    return undefined;
  }
}

function cvSnap() {
  cvUndo.push(JSON.stringify(cv));
  if (cvUndo.length > 30) cvUndo.shift();
  cvRedo = [];
}

function cvUndoAct() {
  if (!cvUndo.length) return toast('Tidak ada aksi untuk di-undo');
  cvRedo.push(JSON.stringify(cv));
  cv = JSON.parse(cvUndo.pop());
  sel = -1;
  pcv();
  const n = $('#on')?.value || '';
  render();
  if ($('#on')) $('#on').value = n;
}

function cvRedoAct() {
  if (!cvRedo.length) return toast('Tidak ada aksi untuk di-redo');
  cvUndo.push(JSON.stringify(cv));
  cv = JSON.parse(cvRedo.pop());
  sel = -1;
  pcv();
  const n = $('#on')?.value || '';
  render();
  if ($('#on')) $('#on').value = n;
}

const itemVisual = x => x.img
  ? `<img src="${x.img}" alt="${esc(x.n)}" style="width:100%;height:100%;object-fit:contain;pointer-events:none">`
  : svg(x.c, COL[x.k][1]);

const stH = (o, ed) => o.map((c, i) => {
  const x = it(c.id);
  const rot = c.r || 0;
  const flip = c.f ? ' scaleX(-1)' : '';
  return `<div class="ci ${ed && i == sel ? 'sel' : ''}" data-i="${i}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;z-index:${i + 1};transform:rotate(${rot}deg)${flip}">${itemVisual(x)}</div>`;
}).join('');

function canvas() {
  return `<div class="row" style="justify-content:space-between;margin-bottom:14px">
      <input id="on" placeholder="Nama outfit" style="max-width:300px" aria-label="Nama outfit">
      <button class="btn" id="btnSaveO" onclick="saveO()">Simpan Outfit</button>
    </div>
    <div class="cv">
      <aside class="card lib">
        <div class="row">${CATS.map(c => `<button class="chip ${lc == c ? 'on' : ''}" onclick="lc='${c}';render()">${c}</button>`).join('')}</div>
        <div class="grid">${items.filter(x => x.c == lc).map(x => `<div class="tile" draggable="true" ondragstart="event.dataTransfer.setData('t',${x.id})" onclick="addC(${x.id})" title="${esc(x.n)}">${itemVisual(x)}</div>`).join('')}</div>
      </aside>
      <div>
        <div class="stage" id="st" ondragover="event.preventDefault()" ondrop="dropC(event)">${stH(cv, 1)}</div>
        <div class="row" style="margin-top:10px">
          <button class="btn o sm" onclick="cvUndoAct()">Undo</button>
          <button class="btn o sm" onclick="cvRedoAct()">Redo</button>
          <button class="btn o sm" onclick="tool('+')">Perbesar</button>
          <button class="btn o sm" onclick="tool('-')">Perkecil</button>
          <button class="btn o sm" onclick="tool('rl')">Putar -15°</button>
          <button class="btn o sm" onclick="tool('rr')">Putar +15°</button>
          <button class="btn o sm" onclick="tool('up')">Ke depan</button>
          <button class="btn o sm" onclick="tool('dn')">Ke belakang</button>
          <button class="btn o sm" onclick="tool('fl')">Balik</button>
          <button class="btn o sm" onclick="tool('rm')">Hapus</button>
          <button class="btn o sm" onclick="cvSnap();cv=[];sel=-1;pcv();render()">Kosongkan</button>
        </div>
      </div>
    </div>`;
}

const addC = (id, x = 30, y = 30) => {
  cvSnap();
  cv.push({ id, x, y, w: 38, r: 0, f: 0 });
  sel = cv.length - 1;
  pcv();
  const n = $('#on')?.value || '';
  render();
  if ($('#on')) $('#on').value = n;
};

const dropC = e => {
  e.preventDefault();
  const r = $('#st').getBoundingClientRect();
  const id = e.dataTransfer.getData('t');
  if (id) {
    const nx = Math.max(-10, Math.min(75, (e.clientX - r.left) / r.width * 100 - 19));
    const ny = Math.max(-10, Math.min(75, (e.clientY - r.top) / r.height * 100 - 19));
    addC(+id, nx, ny);
  }
};

function bindCv() {
  const st = $('#st');
  if (!st) return;
  st.onpointerdown = e => {
    const t = e.target.closest('.ci');
    if (!t) {
      sel = -1;
      return st.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
    }
    const idx = +t.dataset.i;
    const n = $('#on')?.value || '';
    if (sel !== idx) {
      sel = idx;
      st.querySelectorAll('.ci').forEach(x => x.classList.toggle('sel', x == t));
      if ($('#on')) $('#on').value = n;
    }
    cvSnap();
    const c = cv[sel];
    const r = st.getBoundingClientRect();
    const ox = (e.clientX - r.left) / r.width * 100 - c.x;
    const oy = (e.clientY - r.top) / r.height * 100 - c.y;

    const mv = ev => {
      c.x = Math.max(-15, Math.min(80, (ev.clientX - r.left) / r.width * 100 - ox));
      c.y = Math.max(-15, Math.min(80, (ev.clientY - r.top) / r.height * 100 - oy));
      t.style.left = c.x + '%';
      t.style.top = c.y + '%';
    };
    const up = () => {
      pcv();
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
    };
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
  };
}

function tool(a) {
  if (sel < 0) return toast('Pilih item di canvas dulu');
  cvSnap();
  const c = cv[sel];
  c.r = c.r || 0;
  if (a == '+') c.w = Math.min(90, c.w + 5);
  if (a == '-') c.w = Math.max(12, c.w - 5);
  if (a == 'rl') c.r = (c.r - 15) % 360;
  if (a == 'rr') c.r = (c.r + 15) % 360;
  if (a == 'fl') c.f = c.f ? 0 : 1;
  if (a == 'rm') { cv.splice(sel, 1); sel = -1; }
  if (a == 'up' && sel < cv.length - 1) { [cv[sel], cv[sel + 1]] = [cv[sel + 1], cv[sel]]; sel++; }
  if (a == 'dn' && sel > 0) { [cv[sel], cv[sel - 1]] = [cv[sel - 1], cv[sel]]; sel--; }
  pcv();
  const n = $('#on')?.value || '';
  render();
  if ($('#on')) $('#on').value = n;
}

async function saveO() {
  const n = $('#on').value.trim();
  const btn = $('#btnSaveO');
  if (!cv.length) return toast('Tambahkan minimal satu item ke canvas');
  if (!n) { $('#on').classList.add('err'); return toast('Beri nama outfit dulu'); }

  const layoutData = JSON.parse(JSON.stringify(cv));
  let savedId = Date.now();

  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
  try {
    if (getToken()) {
      const created = await apiFetch('/outfits', {
        method: 'POST',
        body: JSON.stringify({
          name: n,
          items: layoutData.map((item, idx) => ({
            item_id: item.id,
            x: item.x,
            y: item.y,
            scale: item.w / 38,
            rotation: item.r || 0,
            flip: Boolean(item.f),
            z_index: idx + 1
          }))
        })
      });
      if (created?.id) savedId = created.id;
    }
  } catch (_e) {
    savedId = Date.now();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Outfit'; }
  }

  outfits.unshift({
    id: savedId,
    n,
    d: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    c: layoutData
  });
  cv = [];
  cvUndo = [];
  cvRedo = [];
  sel = -1;
  save();
  pcv();
  goT('outfit', 'Outfit tersimpan');
}

function outfit() {
  return `<h2 style="margin-bottom:16px">Outfit saya</h2>${outfits.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${outfits.map(o => `<article class="card it" style="padding:10px;cursor:pointer" tabindex="0" onclick="vo(${o.id})" onkeydown="if(event.key=='Enter')vo(${o.id})"><div class="thumb">${stH(o.c)}</div><b>${esc(o.n)}</b><small>${esc(o.d)}</small></article>`).join('')}</div>` : `<div class="card" style="padding:48px;text-align:center"><h3>Belum ada outfit tersimpan</h3><p style="color:var(--t2);margin:6px 0 14px">Susun kombinasi pertamamu di Mix & Match.</p><button class="btn" onclick="go('canvas')">Buka Mix & Match</button></div>`}`;
}

function vo(id) {
  const o = outfits.find(x => x.id == id);
  if (!o) return;
  dlg(`<div class="thumb" style="max-width:360px;margin:auto;width:100%">${stH(o.c)}</div><h3>${esc(o.n)}</h3><p style="color:var(--t2)">${esc(o.d)}</p><div class="row">${o.c.map(c => `<span class="chip">${esc(it(c.id).n)}</span>`).join('')}</div><div class="row"><button class="btn" onclick="cvSnap();cv=JSON.parse(JSON.stringify(outfits.find(x=>x.id==${id}).c));pcv();cl();go('canvas')">Edit di Canvas</button><button class="btn o" onclick="rn(${id})">Ubah Nama</button><button class="btn o" onclick="outfits=outfits.filter(x=>x.id!=${id});save();cl();render();toast('Outfit dihapus')">Hapus</button></div>`);
}

function rn(id) {
  const o = outfits.find(x => x.id == id);
  if (!o) return;
  const n = prompt('Nama outfit', o.n);
  if (n && n.trim()) { o.n = n.trim(); save(); cl(); render(); }
}

function style() {
  const sw = [['Ivory', '#FAF8F5'], ['Putih', '#FFFFFF'], ['Garis', '#E8E2DA'], ['Arang', '#2B2A28'], ['Abu hangat', '#7A746C'], ['Zaitun', '#4A5240'], ['Perunggu', '#A68A64']];
  return `<h1>Panduan gaya</h1><p style="color:var(--t2);margin:6px 0 22px">Dasar visual Virtual Closet: hangat, tenang, dan netral gender.</p>
    <h3>Warna</h3><div class="row" style="margin:10px 0 24px">${sw.map(s => `<div><div class="sw" style="background:${s[1]}"></div><small>${s[0]}<br>${s[1]}</small></div>`).join('')}</div>
    <h3>Tipografi</h3><div class="card" style="padding:20px;margin:10px 0 24px"><h1>Judul besar 40</h1><h2>Judul bagian 30</h2><h3>Judul kartu 21</h3><p>Teks isi memakai Inter 15. Judul memakai Cormorant Garamond.</p></div>
    <h3>Tombol, input, chip</h3><div class="row" style="margin:10px 0 24px"><button class="btn">Utama</button><button class="btn o">Sekunder</button><input style="max-width:220px" placeholder="Input"><input class="err" style="max-width:220px" value="Error"><button class="chip on">Aktif</button><button class="chip">Atasan</button></div>
    <h3>Kartu dan ikon</h3><div class="row" style="margin-top:10px">${CATS.map((c, i) => `<div class="card it" style="width:130px">${card({ c, k: i, n: c })}<b>${c}</b></div>`).join('')}</div>`;
}

if (checkAuthGuard()) {
  render();
  try {
    if (sessionStorage.vcT) {
      toast(sessionStorage.vcT);
      sessionStorage.vcT = '';
    }
  } catch (_e) {
    toast('');
  }
  if (scr == 'tambah') addFlow();
}
