// js/main.js - Tải dữ liệu từ data.json (hoặc bản Xem trước từ Admin) và hiển thị lên giao diện

const PREVIEW_STORAGE_KEY = 'hue_admission_preview_data';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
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

async function loadSiteData() {
  // Kiểm tra xem có đang bật chế độ Xem trước từ trang Admin không
  const previewRaw = localStorage.getItem(PREVIEW_STORAGE_KEY);
  if (previewRaw) {
    try {
      const parsed = JSON.parse(previewRaw);
      showPreviewBanner();
      return parsed;
    } catch (e) {
      localStorage.removeItem(PREVIEW_STORAGE_KEY);
    }
  }

  // Tải từ file data.json trên GitHub Pages (thêm tham số thời gian để tránh cache cũ)
  try {
    const res = await fetch(`./data.json?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.info('Không đọc được data.json qua fetch (có thể đang mở trực tiếp file cục bộ), dùng dữ liệu mặc định.');
  }

  return window.DEFAULT_SITE_DATA || {};
}

function showPreviewBanner() {
  if (document.getElementById('preview-mode-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'preview-mode-bar';
  bar.className = 'bg-amber-50 border-b border-amber-200 text-amber-900 text-sm px-4 py-2.5 flex flex-wrap items-center justify-center gap-3 sticky top-0 z-50';
  bar.innerHTML = `
    <span class="font-medium">Đang xem bản nháp (Xem trước) từ trang Admin trên trình duyệt này.</span>
    <a href="admin.html" class="underline font-semibold hover:text-amber-700">Quay lại Admin</a>
    <button id="exit-preview-btn" class="px-3 py-1 bg-amber-900 text-white rounded-md text-xs font-semibold hover:bg-amber-800 cursor-pointer">
      Thoát chế độ xem trước
    </button>
  `;
  document.body.prepend(bar);
  document.getElementById('exit-preview-btn').addEventListener('click', () => {
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    window.location.reload();
  });
}

function renderSharedChrome(data) {
  const site = data.site || {};
  document.querySelectorAll('[data-site-logo]').forEach(img => {
    img.src = site.logoUrl || 'images/logo.png';
    img.alt = site.schoolName || 'Đại Học Huế';
  });
  document.querySelectorAll('[data-site-name]').forEach(el => {
    el.textContent = site.schoolName || 'ĐẠI HỌC HUẾ';
  });
  document.querySelectorAll('[data-site-subtitle]').forEach(el => {
    el.textContent = site.schoolSubtitle || 'Cổng Thông Tin Tuyển Sinh';
  });
  document.querySelectorAll('[data-site-footer]').forEach(el => {
    el.textContent = site.footerText || '© Đại Học Huế — Cổng Thông Tin Tuyển Sinh';
  });
}

function handleRegisterClick(event, url, title) {
  const cleanUrl = (url || '').trim();
  if (!cleanUrl || cleanUrl === '#') {
    event.preventDefault();
    showToast(`Link Google Form cho "${title}" đang được cập nhật. Vui lòng xem mục Liên hệ để được tư vấn trực tiếp.`);
    return false;
  }
  return true;
}

// 1. HIỂN THỊ TRANG CHÍNH (index.html)
function renderHomePage(data) {
  const site = data.site || {};
  const admissions = data.admissions || [];
  const courses = data.courses || [];

  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };

  setElText('banner-badge', site.bannerBadge);
  setElText('banner-title', site.bannerTitle);
  setElText('banner-description', site.bannerDescription);

  const bannerImg = document.getElementById('banner-image');
  if (bannerImg) {
    bannerImg.src = site.bannerImage || 'images/banner-campus.svg';
    bannerImg.alt = site.bannerTitle || 'Banner Tuyển Sinh Đại Học Huế';
    bannerImg.onerror = () => {
      bannerImg.src = 'images/banner-campus.svg';
    };
  }

  const highlightsEl = document.getElementById('banner-highlights');
  if (highlightsEl && Array.isArray(site.highlights)) {
    highlightsEl.innerHTML = site.highlights.map(item => `
      <div class="flex items-center gap-2.5 text-sm text-slate-700">
        <span class="w-5 h-5 rounded-full bg-red-50 text-hue flex items-center justify-center flex-shrink-0">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
          </svg>
        </span>
        <span>${escapeHtml(item)}</span>
      </div>
    `).join('');
  }

  const admissionsContainer = document.getElementById('admissions-list');
  if (!admissionsContainer) return;

  if (admissions.length === 0) {
    admissionsContainer.innerHTML = `
      <div class="col-span-full text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500">
        Chưa có chương trình tuyển sinh nào. Vui lòng cập nhật tại trang quản trị.
      </div>
    `;
    return;
  }

  admissionsContainer.innerHTML = admissions.map((adm, idx) => {
    // Lấy các khóa học thuộc phần tuyển sinh này
    const relatedCourses = courses.filter(c =>
      c.admissionId === adm.id || (Array.isArray(adm.courseIds) && adm.courseIds.includes(c.id))
    );

    const hasFormLink = adm.googleFormUrl && adm.googleFormUrl.trim() !== '' && adm.googleFormUrl.trim() !== '#';
    const formHref = hasFormLink ? adm.googleFormUrl.trim() : '#';
    const btnText = adm.registerButtonText || 'Đăng ký ngay (Google Form)';
    const numLabel = adm.number || String(idx + 1).padStart(2, '0');

    const coursesHtml = relatedCourses.length > 0
      ? relatedCourses.map(course => `
          <a href="khoa-hoc.html?id=${encodeURIComponent(course.id)}"
             class="course-link-item group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
            <div class="flex items-start gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-red-50 text-hue flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
                </svg>
              </div>
              <div class="min-w-0">
                <div class="font-semibold text-slate-900 group-hover:text-hue transition-colors">
                  ${escapeHtml(course.name)}
                </div>
                <div class="text-xs text-slate-500 mt-0.5">
                  ${escapeHtml(course.shortNote || 'Xem chi tiết thông tin khóa học')}
                </div>
              </div>
            </div>
            <span class="text-xs font-semibold text-hue flex items-center gap-1 flex-shrink-0">
              Chi tiết
              <svg class="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
              </svg>
            </span>
          </a>
        `).join('')
      : `<p class="text-sm text-slate-400 italic">Đang cập nhật danh sách ngành/môn học...</p>`;

    return `
      <article class="card-elevated rounded-2xl overflow-hidden flex flex-col justify-between">
        <div>
          <div class="relative h-56 bg-slate-50 border-b border-slate-100 overflow-hidden">
            <img src="${escapeHtml(adm.image || 'images/course-english.svg')}"
                 alt="${escapeHtml(adm.title)}"
                 onerror="this.src='images/banner-campus.svg'"
                 class="w-full h-full object-cover">
            <div class="absolute top-4 left-4 flex items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-white/95 backdrop-blur text-xs font-bold text-hue shadow-sm border border-red-100">
                Chương trình ${escapeHtml(numLabel)}
              </span>
              ${adm.badge ? `<span class="px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-medium backdrop-blur">${escapeHtml(adm.badge)}</span>` : ''}
            </div>
          </div>

          <div class="p-6 sm:p-7">
            <h3 class="font-serif-heading text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              ${escapeHtml(adm.title)}
            </h3>
            <p class="text-slate-600 text-sm sm:text-base leading-relaxed mt-3">
              ${escapeHtml(adm.summary)}
            </p>

            <div class="mt-6">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Chọn ngành / khóa học để xem chi tiết
              </div>
              <div class="space-y-2.5">
                ${coursesHtml}
              </div>
            </div>
          </div>
        </div>

        <div class="px-6 sm:px-7 pb-7 pt-2">
          <a href="${escapeHtml(formHref)}"
             ${hasFormLink ? 'target="_blank" rel="noopener noreferrer"' : ''}
             data-register-btn="true"
             data-form-url="${escapeHtml(adm.googleFormUrl || '')}"
             data-form-title="${escapeHtml(adm.title)}"
             class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-hue text-white font-semibold text-sm sm:text-base shadow-sm transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <span>${escapeHtml(btnText)}</span>
            <svg class="w-4 h-4 opacity-80" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
            </svg>
          </a>
        </div>
      </article>
    `;
  }).join('');

  // Gắn sự kiện kiểm tra link Google Form
  admissionsContainer.querySelectorAll('[data-register-btn="true"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      handleRegisterClick(e, btn.dataset.formUrl, btn.dataset.formTitle);
    });
  });
}

// 2. HIỂN THỊ TRANG THÔNG TIN KHÓA HỌC (khoa-hoc.html)
function renderCoursePage(data) {
  const params = new URLSearchParams(window.location.search);
  const courseId = params.get('id');
  const courses = data.courses || [];
  const admissions = data.admissions || [];

  const course = courses.find(c => c.id === courseId) || courses[0];
  const container = document.getElementById('course-detail-container');
  if (!container) return;

  if (!course) {
    container.innerHTML = `
      <div class="text-center py-16">
        <h1 class="text-2xl font-bold text-slate-900">Không tìm thấy thông tin khóa học</h1>
        <p class="text-slate-600 mt-2">Khóa học này có thể đã được thay đổi hoặc chưa được cập nhật.</p>
        <a href="index.html" class="inline-block mt-6 px-5 py-2.5 rounded-xl bg-hue text-white font-semibold">Quay về trang chủ</a>
      </div>
    `;
    return;
  }

  document.title = `${course.name} — ${data.site?.schoolName || 'Đại Học Huế'}`;

  const parentAdm = admissions.find(a =>
    a.id === course.admissionId || (Array.isArray(a.courseIds) && a.courseIds.includes(course.id))
  );

  // Ưu tiên link Google Form riêng của khóa học, nếu trống thì dùng link của phần tuyển sinh cha
  const effectiveFormUrl = (course.googleFormUrl && course.googleFormUrl.trim())
    ? course.googleFormUrl.trim()
    : (parentAdm?.googleFormUrl || '').trim();
  const hasForm = effectiveFormUrl !== '' && effectiveFormUrl !== '#';

  const sectionsHtml = (course.sections || []).map(sec => `
    <section class="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
      <h2 class="font-serif-heading text-lg sm:text-xl font-bold text-slate-900 pb-3 border-b border-slate-100">
        ${escapeHtml(sec.heading)}
      </h2>
      <div class="mt-4 text-slate-700 leading-relaxed text-sm sm:text-base whitespace-pre-line-content">
        ${escapeHtml(sec.content)}
      </div>
    </section>
  `).join('');

  const otherCourses = courses.filter(c => c.id !== course.id);
  const otherCoursesHtml = otherCourses.length > 0 ? `
    <section class="mt-14 pt-10 border-t border-slate-200">
      <h3 class="font-serif-heading text-xl font-bold text-slate-900 mb-5">Các khóa học tuyển sinh khác</h3>
      <div class="grid sm:grid-cols-2 gap-4">
        ${otherCourses.map(oc => `
          <a href="khoa-hoc.html?id=${encodeURIComponent(oc.id)}"
             class="card-elevated rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <span class="text-xs font-semibold text-hue bg-red-50 px-2.5 py-0.5 rounded-full">${escapeHtml(oc.badge || 'Tuyển sinh')}</span>
              <div class="font-bold text-slate-900 mt-2">${escapeHtml(oc.name)}</div>
              <div class="text-xs text-slate-500 mt-1">${escapeHtml(oc.shortNote || 'Xem chi tiết khóa học')}</div>
            </div>
            <svg class="w-5 h-5 text-hue flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
            </svg>
          </a>
        `).join('')}
      </div>
    </section>
  ` : '';

  container.innerHTML = `
    <nav class="flex items-center gap-2 text-sm text-slate-500 mb-6 flex-wrap">
      <a href="index.html" class="hover:text-hue transition-colors">Trang chủ</a>
      <span>/</span>
      <span class="text-slate-400">Thông tin khóa học</span>
      <span>/</span>
      <span class="text-slate-900 font-medium">${escapeHtml(course.name)}</span>
    </nav>

    <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      <div class="grid lg:grid-cols-12">
        <div class="lg:col-span-5 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-100">
          <img src="${escapeHtml(course.image || 'images/course-english.svg')}"
               alt="${escapeHtml(course.name)}"
               onerror="this.src='images/banner-campus.svg'"
               class="w-full h-64 lg:h-full object-cover">
        </div>
        <div class="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-hue text-xs font-bold">
              ${escapeHtml(course.badge || parentAdm?.badge || 'Chương trình tuyển sinh')}
            </div>
            <h1 class="font-serif-heading text-2xl sm:text-3xl font-bold text-slate-900 mt-3 leading-tight">
              ${escapeHtml(course.name)}
            </h1>
            ${parentAdm ? `<p class="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">${escapeHtml(parentAdm.summary)}</p>` : ''}

            <div class="grid sm:grid-cols-2 gap-3.5 mt-6">
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div class="text-xs text-slate-500 font-medium">Thời gian đào tạo</div>
                <div class="text-sm font-semibold text-slate-900 mt-0.5">${escapeHtml(course.duration || 'Đang cập nhật')}</div>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div class="text-xs text-slate-500 font-medium">Hình thức học</div>
                <div class="text-sm font-semibold text-slate-900 mt-0.5">${escapeHtml(course.studyMode || 'Đang cập nhật')}</div>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div class="text-xs text-slate-500 font-medium">Đối tượng tuyển sinh</div>
                <div class="text-sm font-semibold text-slate-900 mt-0.5">${escapeHtml(course.targetAudience || 'Đang cập nhật')}</div>
              </div>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div class="text-xs text-slate-500 font-medium">Học phí dự kiến</div>
                <div class="text-sm font-semibold text-slate-900 mt-0.5">${escapeHtml(course.tuition || 'Đang cập nhật')}</div>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-3 mt-7 pt-5 border-t border-slate-100">
            <a id="course-register-btn"
               href="${escapeHtml(hasForm ? effectiveFormUrl : '#')}"
               ${hasForm ? 'target="_blank" rel="noopener noreferrer"' : ''}
               class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-hue text-white font-semibold text-sm sm:text-base shadow-sm transition-colors">
              <span>Đăng ký khóa học (Google Form)</span>
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
              </svg>
            </a>
            <a href="lien-he.html"
               class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm sm:text-base hover:border-hue hover:text-hue transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
              </svg>
              <span>Gọi tư vấn</span>
            </a>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-8 space-y-6">
      ${sectionsHtml}
    </div>

    ${otherCoursesHtml}
  `;

  const regBtn = document.getElementById('course-register-btn');
  if (regBtn) {
    regBtn.addEventListener('click', (e) => {
      handleRegisterClick(e, effectiveFormUrl, course.name);
    });
  }
}

// 3. HIỂN THỊ TRANG LIÊN HỆ (lien-he.html)
function renderContactPage(data) {
  const contact = data.contact || {};
  const titleEl = document.getElementById('contact-title');
  const subtitleEl = document.getElementById('contact-subtitle');
  const phonesEl = document.getElementById('contact-phones');
  const extraEl = document.getElementById('contact-extra');

  if (titleEl) titleEl.textContent = contact.title || 'Liên Hệ Tư Vấn Tuyển Sinh';
  if (subtitleEl) subtitleEl.textContent = contact.subtitle || '';

  if (phonesEl) {
    const phones = contact.phones || [];
    if (phones.length === 0) {
      phonesEl.innerHTML = '<p class="text-slate-500 text-center">Đang cập nhật số điện thoại tư vấn.</p>';
    } else {
      phonesEl.innerHTML = phones.map(p => {
        const cleanTel = (p.number || '').replace(/[^0-9+]/g, '');
        return `
          <div class="card-elevated rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-start gap-4">
              <div class="w-12 h-12 rounded-2xl bg-red-50 text-hue flex items-center justify-center flex-shrink-0">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                </svg>
              </div>
              <div>
                <div class="text-sm font-medium text-slate-600">${escapeHtml(p.label)}</div>
                <a href="tel:${escapeHtml(cleanTel)}" class="text-2xl sm:text-3xl font-extrabold text-hue tracking-tight hover:underline block mt-0.5">
                  ${escapeHtml(p.number)}
                </a>
                ${p.note ? `<div class="text-xs text-slate-500 mt-1">${escapeHtml(p.note)}</div>` : ''}
              </div>
            </div>
            <div class="flex items-center gap-2 sm:flex-col sm:items-stretch">
              <a href="tel:${escapeHtml(cleanTel)}"
                 class="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-hue text-white text-sm font-semibold">
                Gọi ngay
              </a>
              <button type="button"
                      data-copy-phone="${escapeHtml(p.number)}"
                      class="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                Sao chép số
              </button>
            </div>
          </div>
        `;
      }).join('');

      phonesEl.querySelectorAll('[data-copy-phone]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const num = btn.dataset.copyPhone;
          try {
            await navigator.clipboard.writeText(num);
            showToast(`Đã sao chép số điện thoại: ${num}`);
          } catch {
            showToast(`Số điện thoại tư vấn: ${num}`);
          }
        });
      });
    }
  }

  if (extraEl) {
    const items = [];
    if (contact.workingHours) {
      items.push({ label: 'Giờ làm việc', value: contact.workingHours });
    }
    if (contact.email) {
      items.push({ label: 'Email hỗ trợ', value: contact.email, href: `mailto:${contact.email}` });
    }
    if (contact.address) {
      items.push({ label: 'Địa chỉ tiếp nhận hồ sơ', value: contact.address });
    }

    let html = items.map(item => `
      <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-400">${escapeHtml(item.label)}</div>
        ${item.href
          ? `<a href="${escapeHtml(item.href)}" class="text-slate-900 font-semibold mt-1.5 block hover:text-hue">${escapeHtml(item.value)}</a>`
          : `<div class="text-slate-800 font-medium mt-1.5 leading-relaxed">${escapeHtml(item.value)}</div>`
        }
      </div>
    `).join('');

    if (contact.zaloUrl && contact.zaloUrl.trim()) {
      html += `
        <div class="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-4 sm:col-span-full">
          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-blue-600">Tư vấn trực tuyến</div>
            <div class="text-slate-900 font-semibold mt-1">Nhắn tin trực tiếp qua Zalo Tư vấn Tuyển sinh</div>
          </div>
          <a href="${escapeHtml(contact.zaloUrl.trim())}" target="_blank" rel="noopener noreferrer"
             class="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex-shrink-0">
            Mở Zalo
          </a>
        </div>
      `;
    }

    extraEl.innerHTML = html;
  }
}

// Khởi chạy tự động theo từng trang
document.addEventListener('DOMContentLoaded', async () => {
  const data = await loadSiteData();
  renderSharedChrome(data);

  const page = document.body.dataset.page;
  if (page === 'home') renderHomePage(data);
  if (page === 'course') renderCoursePage(data);
  if (page === 'contact') renderContactPage(data);
});
