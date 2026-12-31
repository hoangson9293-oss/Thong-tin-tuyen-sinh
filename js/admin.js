// js/admin.js - Giao diện chỉnh sửa toàn bộ nội dung và xuất file data.json (Phương án 3)

const PREVIEW_STORAGE_KEY = 'hue_admission_preview_data';
let state = null;

function showAdminToast(message) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 250);
  }, 3500);
}

function slugifyId(text) {
  return (text || 'muc-moi')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || ('id-' + Date.now());
}

async function fetchInitialData(ignorePreview = false) {
  if (!ignorePreview) {
    const draft = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (draft) {
      try {
        return JSON.parse(draft);
      } catch {}
    }
  }

  try {
    const res = await fetch(`./data.json?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) return await res.json();
  } catch {}

  return JSON.parse(JSON.stringify(window.DEFAULT_SITE_DATA || {}));
}

function syncCourseIdsInAdmissions() {
  (state.admissions || []).forEach(adm => {
    adm.courseIds = (state.courses || [])
      .filter(c => c.admissionId === adm.id)
      .map(c => c.id);
  });
}

// --- RENDER TAB 1: SITE ---
function renderSiteTab() {
  const s = state.site || {};
  document.getElementById('site-schoolName').value = s.schoolName || '';
  document.getElementById('site-schoolSubtitle').value = s.schoolSubtitle || '';
  document.getElementById('site-logoUrl').value = s.logoUrl || '';
  document.getElementById('site-bannerImage').value = s.bannerImage || '';
  document.getElementById('site-bannerBadge').value = s.bannerBadge || '';
  document.getElementById('site-adminPassword').value = s.adminPassword || 'hue2026';
  document.getElementById('site-bannerTitle').value = s.bannerTitle || '';
  document.getElementById('site-bannerDescription').value = s.bannerDescription || '';
  document.getElementById('site-highlights').value = (s.highlights || []).join('\n');
  document.getElementById('site-footerText').value = s.footerText || '';
}

function bindSiteInputs() {
  const map = [
    ['site-schoolName', 'schoolName'],
    ['site-schoolSubtitle', 'schoolSubtitle'],
    ['site-logoUrl', 'logoUrl'],
    ['site-bannerImage', 'bannerImage'],
    ['site-bannerBadge', 'bannerBadge'],
    ['site-adminPassword', 'adminPassword'],
    ['site-bannerTitle', 'bannerTitle'],
    ['site-bannerDescription', 'bannerDescription'],
    ['site-footerText', 'footerText']
  ];
  map.forEach(([id, key]) => {
    document.getElementById(id).addEventListener('input', (e) => {
      state.site[key] = e.target.value;
    });
  });
  document.getElementById('site-highlights').addEventListener('input', (e) => {
    state.site.highlights = e.target.value
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
  });
}

// --- RENDER TAB 2: ADMISSIONS ---
function renderAdmissionsTab() {
  const container = document.getElementById('admissions-editor-list');
  container.innerHTML = '';

  (state.admissions || []).forEach((adm, idx) => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 p-6 space-y-4';
    card.innerHTML = `
      <div class="flex items-center justify-between border-b border-slate-100 pb-3">
        <div class="font-bold text-slate-900">Phần tuyển sinh #${idx + 1}: <span class="text-hue">${adm.title || '(Chưa đặt tên)'}</span></div>
        <button type="button" class="btn-del-adm text-xs text-red-600 hover:underline font-semibold cursor-pointer">Xóa phần này</button>
      </div>
      <div class="grid sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Số thứ tự (VD: 01)</label>
          <input data-field="number" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Nhãn hệ đào tạo</label>
          <input data-field="badge" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Tiêu đề phần tuyển sinh</label>
        <input data-field="title" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium">
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Mô tả tóm tắt</label>
        <textarea data-field="summary" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"></textarea>
      </div>
      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-hue mb-1">Link Google Form đăng ký</label>
          <input data-field="googleFormUrl" type="url" placeholder="https://docs.google.com/forms/d/e/..."
                 class="w-full px-3 py-2 rounded-xl border border-red-200 bg-red-50/30 text-sm">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Chữ hiển thị trên nút đăng ký</label>
          <input data-field="registerButtonText" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Ảnh đại diện (VD: images/course-english.svg hoặc link ảnh)</label>
        <input data-field="image" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
      </div>
    `;

    card.querySelectorAll('[data-field]').forEach(input => {
      const field = input.dataset.field;
      input.value = adm[field] || '';
      input.addEventListener('input', (e) => {
        adm[field] = e.target.value;
        if (field === 'title') {
          card.querySelector('.text-hue').textContent = e.target.value || '(Chưa đặt tên)';
        }
      });
    });

    card.querySelector('.btn-del-adm').addEventListener('click', () => {
      if (confirm(`Xóa phần tuyển sinh "${adm.title}"?`)) {
        state.admissions.splice(idx, 1);
        renderAdmissionsTab();
        renderCoursesTab();
      }
    });

    container.appendChild(card);
  });
}

// --- RENDER TAB 3: COURSES ---
function renderCoursesTab() {
  const container = document.getElementById('courses-editor-list');
  container.innerHTML = '';

  const admissionOptions = (state.admissions || []).map(a =>
    `<option value="${a.id}">${a.title || a.id}</option>`
  ).join('');

  (state.courses || []).forEach((course, cIdx) => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 p-6 space-y-4';
    card.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <span class="text-xs font-mono text-slate-400">khoa-hoc.html?id=${course.id}</span>
          <div class="font-bold text-slate-900 text-base">${course.name || '(Khóa học chưa đặt tên)'}</div>
        </div>
        <button type="button" class="btn-del-course text-xs text-red-600 hover:underline font-semibold cursor-pointer">Xóa khóa học</button>
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Thuộc phần tuyển sinh nào?</label>
          <select data-cfield="admissionId" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            ${admissionOptions}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Nhãn khóa học</label>
          <input data-cfield="badge" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Tên khóa học / ngành học</label>
          <input data-cfield="name" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Ghi chú ngắn ở trang chủ</label>
          <input data-cfield="shortNote" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Thời gian đào tạo</label>
          <input data-cfield="duration" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Hình thức học</label>
          <input data-cfield="studyMode" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Đối tượng tuyển sinh</label>
          <input data-cfield="targetAudience" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Học phí dự kiến</label>
          <input data-cfield="tuition" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Ảnh khóa học</label>
          <input data-cfield="image" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Link Google Form riêng (để trống = dùng link của phần tuyển sinh)</label>
          <input data-cfield="googleFormUrl" type="url" placeholder="Tùy chọn..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100">
        <div class="flex items-center justify-between mb-3">
          <div class="text-xs font-bold uppercase text-slate-600">Các mục nội dung chi tiết khóa học</div>
          <button type="button" class="btn-add-sec px-3 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 cursor-pointer">
            + Thêm mục nội dung
          </button>
        </div>
        <div class="sections-list space-y-3"></div>
      </div>
    `;

    card.querySelectorAll('[data-cfield]').forEach(input => {
      const field = input.dataset.cfield;
      input.value = course[field] || '';
      input.addEventListener('input', (e) => {
        course[field] = e.target.value;
        if (field === 'admissionId') syncCourseIdsInAdmissions();
      });
    });

    const secList = card.querySelector('.sections-list');
    const renderSections = () => {
      secList.innerHTML = '';
      (course.sections || []).forEach((sec, sIdx) => {
        const box = document.createElement('div');
        box.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5';
        box.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <input type="text" placeholder="Tiêu đề mục (VD: 1. Giới thiệu chung)" class="sec-heading flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold">
            <button type="button" class="btn-del-sec text-xs text-red-600 hover:underline cursor-pointer">Xóa mục</button>
          </div>
          <textarea rows="3" placeholder="Nội dung chi tiết (hỗ trợ xuống dòng)..." class="sec-content w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"></textarea>
        `;
        const hInput = box.querySelector('.sec-heading');
        const cInput = box.querySelector('.sec-content');
        hInput.value = sec.heading || '';
        cInput.value = sec.content || '';
        hInput.addEventListener('input', e => sec.heading = e.target.value);
        cInput.addEventListener('input', e => sec.content = e.target.value);
        box.querySelector('.btn-del-sec').addEventListener('click', () => {
          course.sections.splice(sIdx, 1);
          renderSections();
        });
        secList.appendChild(box);
      });
    };
    renderSections();

    card.querySelector('.btn-add-sec').addEventListener('click', () => {
      if (!Array.isArray(course.sections)) course.sections = [];
      course.sections.push({ heading: `${course.sections.length + 1}. Tiêu đề mục mới`, content: '' });
      renderSections();
    });

    card.querySelector('.btn-del-course').addEventListener('click', () => {
      if (confirm(`Xóa khóa học "${course.name}"?`)) {
        state.courses.splice(cIdx, 1);
        syncCourseIdsInAdmissions();
        renderCoursesTab();
      }
    });

    container.appendChild(card);
  });
}

// --- RENDER TAB 4: CONTACT ---
function renderContactTab() {
  const c = state.contact || {};
  document.getElementById('contact-title-input').value = c.title || '';
  document.getElementById('contact-subtitle-input').value = c.subtitle || '';
  document.getElementById('contact-email-input').value = c.email || '';
  document.getElementById('contact-address-input').value = c.address || '';
  document.getElementById('contact-hours-input').value = c.workingHours || '';
  document.getElementById('contact-zalo-input').value = c.zaloUrl || '';

  const list = document.getElementById('phones-editor-list');
  list.innerHTML = '';
  (c.phones || []).forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-12 gap-3 items-end';
    row.innerHTML = `
      <div class="sm:col-span-5">
        <label class="block text-xs font-bold text-slate-500 mb-1">Tên bộ phận / Chương trình tư vấn</label>
        <input data-pfield="label" type="text" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
      </div>
      <div class="sm:col-span-3">
        <label class="block text-xs font-bold text-hue mb-1">Số điện thoại</label>
        <input data-pfield="number" type="text" class="w-full px-3 py-2 rounded-lg border border-red-200 bg-white text-sm font-bold">
      </div>
      <div class="sm:col-span-3">
        <label class="block text-xs font-bold text-slate-500 mb-1">Ghi chú nhỏ</label>
        <input data-pfield="note" type="text" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
      </div>
      <div class="sm:col-span-1 text-right">
        <button type="button" class="btn-del-phone text-xs text-red-600 font-semibold hover:underline cursor-pointer pb-2">Xóa</button>
      </div>
    `;
    row.querySelectorAll('[data-pfield]').forEach(inp => {
      const f = inp.dataset.pfield;
      inp.value = p[f] || '';
      inp.addEventListener('input', e => p[f] = e.target.value);
    });
    row.querySelector('.btn-del-phone').addEventListener('click', () => {
      state.contact.phones.splice(idx, 1);
      renderContactTab();
    });
    list.appendChild(row);
  });
}

function bindContactInputs() {
  const map = [
    ['contact-title-input', 'title'],
    ['contact-subtitle-input', 'subtitle'],
    ['contact-email-input', 'email'],
    ['contact-address-input', 'address'],
    ['contact-hours-input', 'workingHours'],
    ['contact-zalo-input', 'zaloUrl']
  ];
  map.forEach(([id, key]) => {
    document.getElementById(id).addEventListener('input', e => {
      state.contact[key] = e.target.value;
    });
  });
}

function renderAllTabs() {
  renderSiteTab();
  renderAdmissionsTab();
  renderCoursesTab();
  renderContactTab();
}

function exportJsonFile() {
  syncCourseIdsInAdmissions();
  const jsonText = JSON.stringify(state, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'data.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showAdminToast('Đã tải xuống file data.json! Hãy kéo thả file này đè lên file cũ trên GitHub.');
}

// Khởi chạy trang Admin
document.addEventListener('DOMContentLoaded', async () => {
  state = await fetchInitialData();

  const loginScreen = document.getElementById('admin-login-screen');
  const appScreen = document.getElementById('admin-app');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('login-error');

  const unlockAdmin = () => {
    loginScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    renderAllTabs();
  };

  if (sessionStorage.getItem('hue_admin_unlocked') === '1') {
    unlockAdmin();
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('admin-password-input').value.trim();
    const expected = (state.site && state.site.adminPassword) ? state.site.adminPassword : 'hue2026';
    if (entered === expected) {
      sessionStorage.setItem('hue_admin_unlocked', '1');
      loginError.classList.add('hidden');
      unlockAdmin();
    } else {
      loginError.classList.remove('hidden');
    }
  });

  bindSiteInputs();
  bindContactInputs();

  // Chuyển Tab
  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      document.querySelectorAll('.admin-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`tab-${target}`).classList.remove('hidden');
    });
  });

  // Thêm phần tuyển sinh
  document.getElementById('btn-add-admission').addEventListener('click', () => {
    const num = String((state.admissions || []).length + 1).padStart(2, '0');
    state.admissions.push({
      id: 'dot-' + Date.now(),
      number: num,
      badge: 'Hệ đào tạo mới',
      title: 'Chương trình tuyển sinh mới',
      summary: 'Nhập mô tả ngắn cho chương trình tuyển sinh này.',
      image: 'images/banner-campus.svg',
      googleFormUrl: '',
      registerButtonText: 'Đăng ký ngay (Google Form)',
      courseIds: []
    });
    renderAdmissionsTab();
    renderCoursesTab();
  });

  // Thêm khóa học
  document.getElementById('btn-add-course').addEventListener('click', () => {
    const defaultAdmId = state.admissions[0] ? state.admissions[0].id : '';
    const newId = slugifyId('khoa-hoc-' + (state.courses.length + 1)) + '-' + String(Date.now()).slice(-3);
    state.courses.push({
      id: newId,
      admissionId: defaultAdmId,
      badge: 'Tuyển sinh',
      name: 'Khóa học / Ngành học mới',
      shortNote: 'Bấm xem chi tiết khóa học',
      image: 'images/course-english.svg',
      duration: 'Đang cập nhật',
      studyMode: 'Đang cập nhật',
      targetAudience: 'Đang cập nhật',
      tuition: 'Đang cập nhật',
      googleFormUrl: '',
      sections: [
        { heading: '1. Giới thiệu khóa học', content: 'Nhập thông tin chi tiết khóa học tại đây.' }
      ]
    });
    syncCourseIdsInAdmissions();
    renderCoursesTab();
  });

  // Thêm số điện thoại tư vấn
  document.getElementById('btn-add-phone').addEventListener('click', () => {
    if (!Array.isArray(state.contact.phones)) state.contact.phones = [];
    state.contact.phones.push({
      label: 'Tư vấn tuyển sinh',
      number: '0900 000 000',
      note: 'Hỗ trợ gọi điện & Zalo'
    });
    renderContactTab();
  });

  // Xem trước
  document.getElementById('btn-preview-site').addEventListener('click', () => {
    syncCourseIdsInAdmissions();
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
    showAdminToast('Đã lưu bản xem trước! Đang mở Trang chủ...');
    window.open('index.html', '_blank');
  });

  // Tải về data.json
  document.getElementById('btn-export-json').addEventListener('click', exportJsonFile);

  // Nhập file data.json từ máy tính
  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed.site || !parsed.admissions) {
          throw new Error('Cấu trúc JSON không hợp lệ');
        }
        state = parsed;
        renderAllTabs();
        showAdminToast('Đã nhập thành công dữ liệu từ file data.json!');
      } catch (err) {
        alert('File không hợp lệ. Vui lòng chọn đúng file data.json đã xuất trước đó.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  });

  // Khôi phục dữ liệu gốc trên web
  document.getElementById('btn-reset-live').addEventListener('click', async () => {
    if (confirm('Hủy các chỉnh sửa nháp và tải lại dữ liệu đang chạy trên website?')) {
      localStorage.removeItem(PREVIEW_STORAGE_KEY);
      state = await fetchInitialData(true);
      renderAllTabs();
      showAdminToast('Đã tải lại dữ liệu gốc trên website.');
    }
  });
});
