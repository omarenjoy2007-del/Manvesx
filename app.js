(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cfg = window.MANVEX_CONFIG || {};
  const siteUrl = 'https://omarenjoy2007-del.github.io/Manvesx/';
  const hasConfig = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && cfg.supabaseAnonKey.startsWith('sb_publishable_'));
  const client = hasConfig && window.supabase?.createClient
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
      }) : null;

  let works = [], chapters = [], favorites = new Set(), currentUser = null;
  let activeFilter = 'الكل', readerPages = [], readerIndex = 0, toastTimer;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const titleOf = (w) => w?.title || w?.name || 'عمل بدون اسم';
  const safeImage = (value) => {
    if (!value) return '';
    try { const u = new URL(String(value), siteUrl); return ['https:','http:'].includes(u.protocol) ? u.href : ''; }
    catch { return ''; }
  };
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3400);
  }
  function state(container, message, isError = false) {
    $(container).innerHTML = `<div class="state-card${isError ? ' error' : ''}">${esc(message)}</div>`;
  }
  function setMessage(message, kind = '') {
    $('msg').textContent = message;
    $('msg').className = `message ${kind}`.trim();
  }
  function setBusy(busy) {
    ['signin','signup','forgotPassword','googleAuth'].forEach(id => { $(id).disabled = busy; });
  }
  function renderFilters() {
    const categories = ['الكل', ...new Set(works.map(w => w.category).filter(Boolean))];
    if (!categories.includes(activeFilter)) activeFilter = 'الكل';
    $('filters').innerHTML = categories.map(c => `<button class="filter${c === activeFilter ? ' active' : ''}" data-filter="${esc(c)}">${esc(c)}</button>`).join('');
  }
  function workCard(work) {
    const cover = safeImage(work.cover_url || work.cover || work.image_url);
    const saved = favorites.has(String(work.id));
    return `<article class="work-card" data-work="${esc(work.id)}" tabindex="0" role="button" aria-label="فتح ${esc(titleOf(work))}">
      <div class="cover">${cover ? `<img src="${esc(cover)}" alt="غلاف ${esc(titleOf(work))}" loading="lazy">` : '<span class="cover-placeholder">M<span>✦</span></span>'}<span class="cover-tag">${esc(work.status || 'متاح')}</span></div>
      <div class="work-info"><h3>${esc(titleOf(work))}</h3><p>${esc(work.category || 'قصص مصوّرة')}</p></div>
      <button class="favorite-btn${saved ? ' saved' : ''}" data-favorite="${esc(work.id)}" type="button" aria-label="${saved ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}">${saved ? '♥ محفوظ' : '♡ حفظ'}</button>
    </article>`;
  }
  function renderWorks() {
    const query = $('search').value.trim().toLocaleLowerCase();
    const list = works.filter(w => {
      const title = titleOf(w).toLocaleLowerCase();
      const category = String(w.category || '').toLocaleLowerCase();
      return (activeFilter === 'الكل' || w.category === activeFilter) && (!query || title.includes(query) || category.includes(query));
    });
    $('resultCount').textContent = `${list.length} نتيجة`;
    $('works').innerHTML = list.length ? list.map(workCard).join('') : `<div class="state-card">${works.length ? 'لا توجد نتائج مطابقة لبحثك.' : 'لا توجد أعمال مضافة بعد.'}</div>`;
  }
  function renderLatest() {
    const recent = [...chapters].sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0,8);
    $('latestList').innerHTML = recent.length ? recent.map(ch => {
      const work = works.find(w => String(w.id) === String(ch.manhwa_id));
      return `<button class="latest-card" data-chapter="${esc(ch.id)}" type="button"><span class="latest-symbol">▤</span><span class="latest-copy"><b>${esc(titleOf(work || {}))}</b><small>${esc(ch.title || 'فصل')} · ${esc(ch.chapter_number ?? '')}</small></span><span class="latest-arrow">←</span></button>`;
    }).join('') : '<div class="state-card">لا توجد فصول مضافة بعد.</div>';
  }
  async function loadFavorites() {
    if (!client || !currentUser) {
      state('favoritesList', 'سجّل الدخول لعرض مفضلتك.');
      favorites.clear();
      return;
    }
    const { data, error } = await client.from('favorites').select('manhwa_id').eq('user_id', currentUser.id);
    if (error) {
      state('favoritesList', `تعذر تحميل المفضلة: ${error.message}`, true);
      return;
    }
    favorites = new Set((data || []).map(row => String(row.manhwa_id)));
    renderFavorites();
  }
  function renderFavorites() {
    if (!currentUser) return state('favoritesList', 'سجّل الدخول لعرض مفضلتك.');
    const saved = works.filter(w => favorites.has(String(w.id)));
    $('favoritesList').innerHTML = saved.length ? saved.map(workCard).join('') : '<div class="state-card">لم تحفظ أي عمل بعد. اضغط «حفظ» على العمل الذي يعجبك.</div>';
  }
  async function toggleFavorite(id) {
    if (!client || !currentUser) {
      $('auth').showModal();
      setMessage('سجّل الدخول أولًا حتى تحفظ أعمالك.');
      return;
    }
    const key = String(id), exists = favorites.has(key);
    const result = exists
      ? await client.from('favorites').delete().eq('user_id', currentUser.id).eq('manhwa_id', id)
      : await client.from('favorites').insert({ user_id: currentUser.id, manhwa_id: id });
    if (result.error) {
      toast(`تعذر تحديث المفضلة: ${result.error.message}`);
      return;
    }
    if (exists) favorites.delete(key); else favorites.add(key);
    renderWorks(); renderFavorites();
    toast(exists ? 'تمت الإزالة من المفضلة.' : 'تمت الإضافة إلى المفضلة.');
  }
  async function showWork(work) {
    const cover = safeImage(work.cover_url || work.cover || work.image_url);
    $('detailBody').innerHTML = `<div class="work-detail">${cover ? `<img class="detail-cover" src="${esc(cover)}" alt="">` : '<div class="detail-cover detail-placeholder">M✦</div>'}<div class="detail-copy"><span class="eyebrow">${esc(work.category || 'مانهوا')} · ${esc(work.status || 'متاح')}</span><h2>${esc(titleOf(work))}</h2><p>${esc(work.description || 'لا يوجد وصف لهذا العمل حتى الآن.')}</p><div class="detail-actions"><button id="detailFavorite" class="favorite-btn${favorites.has(String(work.id)) ? ' saved' : ''}" type="button">${favorites.has(String(work.id)) ? '♥ محفوظ' : '♡ أضف للمفضلة'}</button></div><h3>الفصول</h3><div id="chapterList" class="chapter-list"><div class="state-card">جارٍ تحميل الفصول...</div></div></div></div>`;
    $('detail').showModal();
    $('detailFavorite').addEventListener('click', () => toggleFavorite(work.id));
    const { data, error } = await client.from('chapters').select('*').eq('manhwa_id', work.id).order('chapter_number', { ascending: true });
    const list = $('chapterList');
    if (error) { list.innerHTML = `<div class="state-card error">تعذر تحميل الفصول: ${esc(error.message)}</div>`; return; }
    list.innerHTML = data?.length ? data.map(ch => `<button class="chapter-button" type="button" data-chapter="${esc(ch.id)}">${esc(ch.title || `الفصل ${ch.chapter_number ?? ''}`)}</button>`).join('') : '<div class="state-card">لا توجد فصول لهذا العمل بعد.</div>';
  }
  async function openChapter(chapterId) {
    const chapter = chapters.find(ch => String(ch.id) === String(chapterId));
    if (!chapter || !client) return;
    $('readerTitle').textContent = chapter.title || `الفصل ${chapter.chapter_number ?? ''}`;
    state('readerPages', 'جارٍ تحميل صفحات الفصل...');
    $('reader').showModal();
    const { data, error } = await client.from('chapter_pages').select('*').eq('chapter_id', chapter.id).order('page_number', { ascending: true });
    if (error) { state('readerPages', `تعذر تحميل الصفحات: ${error.message}`, true); return; }
    readerPages = (data || []).map(p => ({ url: safeImage(p.image_url), number: p.page_number })).filter(p => p.url);
    readerIndex = 0;
    renderReader();
    if (!readerPages.length) state('readerPages', 'لا توجد صفحات صالحة للعرض في هذا الفصل.');
  }
  function renderReader() {
    const container = $('readerPages');
    container.replaceChildren();
    if (!readerPages.length) {
      $('pageIndicator').textContent = '—'; $('prevPage').disabled = $('nextPage').disabled = true; return;
    }
    const page = readerPages[readerIndex], img = document.createElement('img');
    img.src = page.url; img.alt = `صفحة ${page.number ?? readerIndex + 1}`; img.loading = 'eager';
    img.onerror = () => { img.alt = 'تعذر تحميل صورة الصفحة'; img.classList.add('image-error'); };
    container.append(img);
    $('pageIndicator').textContent = `صفحة ${readerIndex + 1} من ${readerPages.length}`;
    $('prevPage').disabled = readerIndex === 0; $('nextPage').disabled = readerIndex >= readerPages.length - 1;
  }
  async function loadLibrary() {
    if (!client) {
      state('works', 'تعذر تهيئة الاتصال. تحقق من تحميل مكتبة Supabase وإعدادات المشروع.', true);
      state('latestList', 'تعذر الاتصال بقاعدة البيانات.', true);
      return;
    }
    state('works', 'جارٍ تحميل المكتبة...'); state('latestList', 'جارٍ تحميل أحدث الفصول...');
    const [wr, cr] = await Promise.all([
      client.from('manhwas').select('*').order('created_at', { ascending: false }),
      client.from('chapters').select('*').order('created_at', { ascending: false }).limit(40)
    ]);
    if (wr.error) state('works', `تعذر تحميل المكتبة: ${wr.error.message}`, true);
    else {
      works = wr.data || [];
      $('workCount').textContent = works.length.toLocaleString('ar-EG');
      renderFilters(); renderWorks();
    }
    if (cr.error) state('latestList', `تعذر تحميل الفصول: ${cr.error.message}`, true);
    else {
      chapters = cr.data || [];
      $('chapterCount').textContent = chapters.length.toLocaleString('ar-EG');
      renderLatest();
    }
    if (currentUser) await loadFavorites();
  }
  async function signInWithGoogle() {
    if (!client) return setMessage('الاتصال بقاعدة البيانات غير جاهز.', 'error');
    setBusy(true); setMessage('جارٍ تحويلك إلى Google...');
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: siteUrl, queryParams: { access_type: 'offline', prompt: 'select_account' } }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error.message || 'تعذر بدء تسجيل الدخول باستخدام Google.', 'error');
      setBusy(false);
    }
  }

  async function authenticate(mode) {
    const email = $('email').value.trim(), password = $('password').value;
    if (!client) return setMessage('الاتصال بقاعدة البيانات غير جاهز.', 'error');
    if (!email) return setMessage('اكتب البريد الإلكتروني.', 'error');
    if (mode !== 'reset' && password.length < 6) return setMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'error');
    setBusy(true); setMessage('جارٍ تنفيذ الطلب...');
    try {
      let result;
      if (mode === 'in') result = await client.auth.signInWithPassword({ email, password });
      else if (mode === 'up') result = await client.auth.signUp({ email, password, options: { emailRedirectTo: siteUrl } });
      else result = await client.auth.resetPasswordForEmail(email, { redirectTo: siteUrl });
      if (result.error) throw result.error;
      if (mode === 'in') setMessage('تم تسجيل الدخول بنجاح.', 'success');
      else if (mode === 'up') setMessage(result.data?.session ? 'تم إنشاء الحساب وتسجيل الدخول.' : 'تم إرسال رسالة التأكيد. افتح الرسالة واضغط رابط التأكيد.', 'success');
      else setMessage('إذا كان البريد مسجلًا، ستصلك رسالة استعادة كلمة المرور.', 'success');
    } catch (error) {
      setMessage(error.message || 'حدث خطأ أثناء الاتصال.', 'error');
    } finally { setBusy(false); }
  }
  function updateAccount(user) {
    currentUser = user || null;
    $('userLabel').textContent = user?.email || '';
    $('account').innerHTML = user ? 'تسجيل الخروج <span>↗</span>' : 'حسابي <span>↗</span>';
    if (user) loadFavorites(); else { favorites.clear(); state('favoritesList', 'سجّل الدخول لعرض مفضلتك.'); renderWorks(); }
  }

  $('account').addEventListener('click', async () => {
    if (currentUser) {
      const { error } = await client.auth.signOut();
      if (error) toast(error.message); else { updateAccount(null); toast('تم تسجيل الخروج.'); }
    } else $('auth').showModal();
  });
  $('join').addEventListener('click', () => $('auth').showModal());
  $('closeAuth').addEventListener('click', () => $('auth').close());
  $('closeDetail').addEventListener('click', () => $('detail').close());
  $('closeReader').addEventListener('click', () => $('reader').close());
  $('googleAuth').addEventListener('click', signInWithGoogle);
  $('signin').addEventListener('click', () => authenticate('in'));
  $('signup').addEventListener('click', () => authenticate('up'));
  $('forgotPassword').addEventListener('click', () => authenticate('reset'));
  $('search').addEventListener('input', renderWorks);
  $('clearSearch').addEventListener('click', () => { $('search').value = ''; renderWorks(); $('search').focus(); });
  $('filters').addEventListener('click', e => {
    const button = e.target.closest('[data-filter]'); if (!button) return;
    activeFilter = button.dataset.filter;
    document.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button));
    renderWorks();
  });
  document.addEventListener('click', e => {
    const fav = e.target.closest('[data-favorite]');
    if (fav) { e.stopPropagation(); toggleFavorite(fav.dataset.favorite); return; }
    const workCardEl = e.target.closest('[data-work]');
    if (workCardEl) { const work = works.find(w => String(w.id) === workCardEl.dataset.work); if (work) showWork(work); return; }
    const chapterButton = e.target.closest('[data-chapter]');
    if (chapterButton) { $('detail').close(); openChapter(chapterButton.dataset.chapter); }
  });
  document.addEventListener('keydown', e => {
    const workCardEl = e.target.closest?.('[data-work]');
    if (workCardEl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const work = works.find(w => String(w.id) === workCardEl.dataset.work); if (work) showWork(work); }
  });
  $('prevPage').addEventListener('click', () => { if (readerIndex > 0) { readerIndex--; renderReader(); } });
  $('nextPage').addEventListener('click', () => { if (readerIndex < readerPages.length - 1) { readerIndex++; renderReader(); } });
  $('mobileMenu').addEventListener('click', () => $('main-nav')?.classList.toggle('open'));
  document.querySelectorAll('.main-nav a').forEach(a => a.addEventListener('click', () => document.querySelector('.main-nav').classList.remove('open')));
  $('reader').addEventListener('click', e => { if (e.target === $('reader')) $('reader').close(); });
  $('detail').addEventListener('click', e => { if (e.target === $('detail')) $('detail').close(); });

  if (client) {
    client.auth.getSession().then(({ data, error }) => {
      if (error) console.warn('Auth session:', error.message);
      updateAccount(data?.session?.user || null);
    });
    client.auth.onAuthStateChange((_event, session) => updateAccount(session?.user || null));
  } else updateAccount(null);
  loadLibrary();
  if (location.hash.includes('error_description')) {
    const params = new URLSearchParams(location.hash.slice(1));
    toast(decodeURIComponent(params.get('error_description') || 'تعذر تأكيد البريد الإلكتروني.'));
    history.replaceState(null, '', location.pathname + location.search);
  }
})();
