(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cfg = window.MANVEX_CONFIG || {};
  const configured = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey &&
    cfg.supabaseAnonKey !== 'PASTE_PUBLISHABLE_KEY_HERE');
  const client = configured && window.supabase?.createClient
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      }) : null;

  let works = [], chapters = [], activeFilter = 'الكل', readerPages = [], readerIndex = 0;
  let toastTimer;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
  const imageUrl = (v) => {
    if (!v) return '';
    try { const u = new URL(String(v), location.href); return ['https:','http:'].includes(u.protocol) ? u.href : ''; }
    catch { return ''; }
  };
  const notify = (msg) => {
    $('toast').textContent = msg; $('toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200);
  };
  const showState = (id, msg, error = false) => {
    $(id).innerHTML = `<div class="state-card ${error ? 'error' : ''}">${esc(msg)}</div>`;
  };
  const getTitle = w => w?.title || w?.name || 'عمل بدون اسم';

  function renderWorks() {
    const q = ($('search').value || '').trim().toLocaleLowerCase();
    const found = works.filter(w => {
      const title = getTitle(w).toLocaleLowerCase();
      const category = String(w.category || '').toLocaleLowerCase();
      return (activeFilter === 'الكل' || w.category === activeFilter) &&
        (!q || title.includes(q) || category.includes(q));
    });
    $('resultCount').textContent = `${found.length} نتيجة`;
    $('works').replaceChildren();
    if (!found.length) { showState('works', works.length ? 'لا توجد نتائج مطابقة لبحثك.' : 'لا توجد أعمال مضافة بعد.'); return; }
    found.forEach(w => {
      const card = document.createElement('article'); card.className = 'work-card'; card.tabIndex = 0;
      const cover = imageUrl(w.cover_url || w.cover || w.image_url);
      card.innerHTML = `<div class="cover">${cover ? `<img src="${esc(cover)}" alt="غلاف ${esc(getTitle(w))}" loading="lazy">` : '<span class="cover-placeholder">M<span>✦</span></span>'}<span class="cover-tag">${esc(w.status || 'متاح')}</span></div><div class="work-info"><h3>${esc(getTitle(w))}</h3><p>${esc(w.category || 'قصص مصوّرة')}</p></div>`;
      card.addEventListener('click', () => showWork(w));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showWork(w); } });
      $('works').append(card);
    });
  }

  function renderLatest() {
    $('latestList').replaceChildren();
    if (!chapters.length) { showState('latestList', 'لا توجد فصول مضافة بعد.'); return; }
    chapters.slice(0, 8).forEach(ch => {
      const title = ch.manhwas?.title || works.find(w => w.id === ch.manhwa_id)?.title || 'عمل';
      const item = document.createElement('button'); item.type = 'button'; item.className = 'latest-card';
      item.innerHTML = `<span class="latest-symbol">▤</span><span class="latest-copy"><b>${esc(title)}</b><small>${esc(ch.title || 'فصل')} · الفصل ${esc(ch.chapter_number ?? '')}</small></span><span class="latest-arrow">←</span>`;
      item.addEventListener('click', () => openChapter(ch)); $('latestList').append(item);
    });
  }

  async function loadLibrary() {
    if (!client) {
      showState('works', configured ? 'تعذر تحميل مكتبة Supabase. تحقق من الاتصال بالإنترنت.' : 'إعدادات Supabase غير مكتملة. أضف مفتاح Publishable في config.js.');
      showState('latestList', 'أحدث الفصول ستظهر بعد إتمام ربط قاعدة البيانات.');
      return;
    }
    showState('works', 'جارٍ تحميل المكتبة...');
    showState('latestList', 'جارٍ تحميل أحدث الفصول...');
    try {
      const [wr, cr] = await Promise.all([
        client.from('manhwas').select('*').order('created_at', { ascending: false }),
        client.from('chapters').select('id,title,chapter_number,manhwa_id,created_at,manhwas(title)').order('created_at', { ascending: false }).limit(8)
      ]);
      if (wr.error) throw new Error(`تحميل المكتبة: ${wr.error.message}`);
      works = Array.isArray(wr.data) ? wr.data : [];
      chapters = cr.error ? [] : (Array.isArray(cr.data) ? cr.data : []);
      $('workCount').textContent = works.length.toLocaleString('ar-EG');
      $('chapterCount').textContent = chapters.length.toLocaleString('ar-EG');
      renderWorks();
      if (cr.error) showState('latestList', `تعذر تحميل الفصول: ${cr.error.message}`, true);
      else renderLatest();
    } catch (e) {
      showState('works', e.message || 'حدث خطأ أثناء تحميل المكتبة.', true);
      showState('latestList', 'تعذر تحميل أحدث الفصول.', true);
    }
  }

  async function showWork(work) {
    $('detailBody').innerHTML = '<div class="state-card">جارٍ تحميل تفاصيل العمل...</div>';
    $('detail').showModal();
    if (!client) return;
    try {
      const { data, error } = await client.from('chapters').select('*').eq('manhwa_id', work.id).order('chapter_number', { ascending: true });
      if (error) throw error;
      const cover = imageUrl(work.cover_url || work.cover || work.image_url);
      $('detailBody').innerHTML = `<div class="work-detail">${cover ? `<img class="detail-cover" src="${esc(cover)}" alt="">` : '<div class="detail-cover detail-placeholder">M✦</div>'}<div class="detail-copy"><span class="eyebrow">${esc(work.category || 'مانهوا')} · ${esc(work.status || 'متاح')}</span><h2>${esc(getTitle(work))}</h2><p>${esc(work.description || 'لا يوجد وصف لهذا العمل حتى الآن.')}</p><h3>الفصول</h3><div id="chapterList" class="chapter-list"></div></div></div>`;
      const list = $('chapterList');
      (data || []).forEach(ch => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'chapter-button';
        b.textContent = ch.title || `الفصل ${ch.chapter_number ?? ''}`;
        b.addEventListener('click', () => openChapter(ch)); list.append(b);
      });
      if (!data?.length) list.textContent = 'لا توجد فصول لهذا العمل بعد.';
    } catch (e) { $('detailBody').textContent = `تعذر تحميل الفصول: ${e.message}`; }
  }

  async function openChapter(ch) {
    if (!client) return;
    $('readerTitle').textContent = ch.title || `الفصل ${ch.chapter_number ?? ''}`;
    $('readerPages').innerHTML = '<div class="state-card">جارٍ تحميل صفحات الفصل...</div>';
    $('reader').showModal();
    try {
      const { data, error } = await client.from('chapter_pages').select('*').eq('chapter_id', ch.id).order('page_number', { ascending: true });
      if (error) throw error;
      readerPages = (data || []).map(p => ({ url: imageUrl(p.image_url), number: p.page_number })).filter(p => p.url);
      readerIndex = 0; renderReader();
      if (!readerPages.length) $('readerPages').innerHTML = '<div class="state-card">لا توجد صفحات صالحة للعرض في هذا الفصل.</div>';
    } catch (e) { $('readerPages').textContent = `تعذر تحميل صفحات الفصل: ${e.message}`; }
  }
  function renderReader() {
    $('readerPages').replaceChildren();
    if (!readerPages.length) { $('pageIndicator').textContent = '—'; $('prevPage').disabled = $('nextPage').disabled = true; return; }
    const p = readerPages[readerIndex], img = document.createElement('img');
    img.src = p.url; img.alt = `صفحة ${p.number ?? readerIndex + 1}`; img.loading = 'eager';
    $('readerPages').append(img);
    $('pageIndicator').textContent = `${readerIndex + 1} / ${readerPages.length}`;
    $('prevPage').disabled = readerIndex === 0; $('nextPage').disabled = readerIndex === readerPages.length - 1;
  }

  async function authenticate(mode) {
    const email = $('email').value.trim(), password = $('password').value;
    if (!client) { $('msg').textContent = 'إعدادات الاتصال غير مكتملة. راجع config.js.'; $('msg').className = 'message error'; return; }
    if (!email || !password) { $('msg').textContent = 'اكتب البريد الإلكتروني وكلمة المرور.'; $('msg').className = 'message error'; return; }
    if (password.length < 6) { $('msg').textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.'; $('msg').className = 'message error'; return; }
    const buttons = [$('signin'), $('signup')]; buttons.forEach(b => b.disabled = true);
    $('msg').textContent = 'جارٍ تنفيذ الطلب...'; $('msg').className = 'message';
    try {
      const options = { email, password };
      if (mode === 'up') options.options = { emailRedirectTo: 'https://omarenjoy2007-del.github.io/Manvesx/' };
      const { data, error } = mode === 'in' ? await client.auth.signInWithPassword({ email, password }) : await client.auth.signUp(options);
      if (error) throw error;
      $('msg').textContent = mode === 'in' ? 'تم تسجيل الدخول بنجاح.' :
        (data.session ? 'تم إنشاء الحساب وتسجيل الدخول.' : 'تم إرسال رسالة التأكيد إلى بريدك الإلكتروني.');
      $('msg').className = 'message success';
    } catch (e) {
      $('msg').textContent = e.message || 'حدث خطأ أثناء الاتصال.'; $('msg').className = 'message error';
    } finally { buttons.forEach(b => b.disabled = false); }
  }

  $('account').addEventListener('click', () => $('auth').showModal());
  $('join').addEventListener('click', () => $('auth').showModal());
  $('closeAuth').addEventListener('click', () => $('auth').close());
  $('closeDetail').addEventListener('click', () => $('detail').close());
  $('closeReader').addEventListener('click', () => $('reader').close());
  $('signin').addEventListener('click', () => authenticate('in'));
  $('signup').addEventListener('click', () => authenticate('up'));
  $('search').addEventListener('input', renderWorks);
  $('clearSearch').addEventListener('click', () => { $('search').value = ''; renderWorks(); $('search').focus(); });
  $('filters').addEventListener('click', e => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    activeFilter = b.dataset.filter; document.querySelectorAll('.filter').forEach(x => x.classList.toggle('active', x === b)); renderWorks();
  });
  $('prevPage').addEventListener('click', () => { if (readerIndex > 0) { readerIndex--; renderReader(); } });
  $('nextPage').addEventListener('click', () => { if (readerIndex < readerPages.length - 1) { readerIndex++; renderReader(); } });
  $('reader').addEventListener('click', e => { if (e.target === $('reader')) $('reader').close(); });
  $('detail').addEventListener('click', e => { if (e.target === $('detail')) $('detail').close(); });
  loadLibrary();
})();
