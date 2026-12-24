(() => {
  'use strict';

  const config = window.MANVEX_CONFIG || {};
  const hasConfig = Boolean(
    config.supabaseUrl &&
    config.supabaseAnonKey &&
    config.supabaseAnonKey !== 'PASTE_PUBLISHABLE_KEY_HERE'
  );
  const supabaseLibrary = window.supabase;
  const db = hasConfig && supabaseLibrary?.createClient
    ? supabaseLibrary.createClient(config.supabaseUrl, config.supabaseAnonKey)
    : null;
  const $ = (id) => document.getElementById(id);

  let works = [];
  let filter = 'الكل';

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const safeImageUrl = (value) => {
    try {
      const url = new URL(String(value || ''), window.location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  };

  function setMessage(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.dataset.state = isError ? 'error' : 'normal';
  }

  function draw() {
    const query = ($('search')?.value || '').trim().toLocaleLowerCase();
    const list = works.filter((work) => {
      const title = String(work.title || '').toLocaleLowerCase();
      return (filter === 'الكل' || work.category === filter) && title.includes(query);
    });

    $('works').replaceChildren();
    if (!list.length) {
      $('works').textContent = db
        ? 'لا توجد أعمال مطابقة حاليًا.'
        : 'تعذر الاتصال بالمكتبة. راجع إعدادات الربط في config.js.';
      return;
    }

    list.forEach((work) => {
      const card = document.createElement('article');
      card.className = 'card';
      const cover = safeImageUrl(work.cover_url);
      card.innerHTML = `<div class="cover">${cover ? `<img alt="غلاف ${esc(work.title)}" src="${esc(cover)}" loading="lazy">` : 'M✦'}</div><div class="info"><h3>${esc(work.title || 'عمل بدون اسم')}</h3><p>${esc(work.category || 'مانهوا')} · ${esc(work.status || 'مستمر')}</p></div>`;
      card.addEventListener('click', () => showWork(work));
      $('works').append(card);
    });
  }

  async function load() {
    if (!db) {
      $('works').textContent = !hasConfig
        ? 'أضف مفتاح Publishable الصحيح في config.js.'
        : 'مكتبة Supabase غير متاحة. تأكد من اتصال الإنترنت وتحميل مكتبة Supabase.';
      $('latestList').textContent = 'تعذر تحميل أحدث الفصول قبل الاتصال بقاعدة البيانات.';
      return;
    }

    $('works').textContent = 'جارٍ تحميل المكتبة...';
    $('latestList').textContent = 'جارٍ تحميل أحدث الفصول...';

    try {
      const [worksResult, chaptersResult] = await Promise.all([
        db.from('manhwas').select('*').order('created_at', { ascending: false }),
        db.from('chapters').select('id,title,chapter_number,manhwa_id,manhwas(title)').order('created_at', { ascending: false }).limit(10)
      ]);

      if (worksResult.error) throw new Error(`المكتبة: ${worksResult.error.message}`);
      works = Array.isArray(worksResult.data) ? worksResult.data : [];
      draw();

      if (chaptersResult.error) {
        $('latestList').textContent = `تعذر تحميل أحدث الفصول: ${chaptersResult.error.message}`;
        return;
      }

      $('latestList').replaceChildren();
      if (!chaptersResult.data?.length) {
        $('latestList').textContent = 'لا توجد فصول مضافة بعد.';
        return;
      }

      chaptersResult.data.forEach((chapterItem) => {
        const item = document.createElement('article');
        item.innerHTML = `<b>${esc(chapterItem.manhwas?.title || 'عمل')}</b><small>${esc(chapterItem.title || 'فصل')} — الفصل ${esc(chapterItem.chapter_number ?? '')}</small>`;
        item.addEventListener('click', () => openChapter(chapterItem));
        $('latestList').append(item);
      });
    } catch (error) {
      $('works').textContent = `حدث خطأ أثناء تحميل البيانات: ${error.message}`;
      $('latestList').textContent = 'تعذر تحميل أحدث الفصول.';
    }
  }

  async function showWork(work) {
    if (!db) return;
    $('detailBody').textContent = 'جارٍ تحميل الفصول...';
    $('detail').showModal();
    try {
      const result = await db.from('chapters').select('*').eq('manhwa_id', work.id).order('chapter_number');
      if (result.error) throw result.error;

      $('detailBody').replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = work.title || 'مانهوا';
      const description = document.createElement('p');
      description.textContent = work.description || '';
      const chapterList = document.createElement('div');
      chapterList.id = 'chapters';
      $('detailBody').append(heading, description, chapterList);

      (result.data || []).forEach((chapterItem) => {
        const button = document.createElement('button');
        button.className = 'chapter';
        button.textContent = chapterItem.title || `الفصل ${chapterItem.chapter_number ?? ''}`;
        button.addEventListener('click', () => openChapter(chapterItem));
        chapterList.append(button);
      });
      if (!result.data?.length) chapterList.textContent = 'لا توجد فصول لهذا العمل.';
    } catch (error) {
      $('detailBody').textContent = `تعذر تحميل الفصول: ${error.message}`;
    }
  }

  async function openChapter(chapterItem) {
    if (!db) return;
    $('detailBody').textContent = 'جارٍ تحميل صفحات الفصل...';
    $('detail').showModal();
    try {
      const result = await db.from('chapter_pages').select('*').eq('chapter_id', chapterItem.id).order('page_number');
      if (result.error) throw result.error;

      $('detailBody').replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = chapterItem.title || `الفصل ${chapterItem.chapter_number ?? ''}`;
      $('detailBody').append(heading);

      (result.data || []).forEach((page) => {
        const imageUrl = safeImageUrl(page.image_url);
        if (!imageUrl) return;
        const image = document.createElement('img');
        image.src = imageUrl;
        image.alt = `صفحة من ${heading.textContent}`;
        image.loading = 'lazy';
        $('detailBody').append(image);
      });
      if (!$('detailBody').querySelector('img')) {
        $('detailBody').append(document.createTextNode('لا توجد صفحات صالحة للعرض في هذا الفصل.'));
      }
    } catch (error) {
      $('detailBody').textContent = `تعذر تحميل صفحات الفصل: ${error.message}`;
    }
  }

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter || 'الكل';
      document.querySelectorAll('[data-filter]').forEach((item) => {
        item.classList.toggle('active', item === button);
      });
      draw();
    });
  });

  $('search').addEventListener('input', draw);
  $('closeAuth').addEventListener('click', () => $('auth').close());
  $('closeDetail').addEventListener('click', () => $('detail').close());

  async function authenticate(mode) {
    const message = $('msg');
    const email = $('email').value.trim();
    const password = $('password').value;
    const signInButton = $('signin');
    const signUpButton = $('signup');

    if (!db) {
      setMessage(message, !hasConfig
        ? 'إعدادات الربط غير مكتملة. راجع config.js.'
        : 'مكتبة Supabase لم تُحمّل. تحقق من الإنترنت ثم أعد فتح الموقع.', true);
      return;
    }
    if (!email || !password) {
      setMessage(message, 'اكتب البريد الإلكتروني وكلمة المرور أولًا.', true);
      return;
    }
    if (password.length < 6) {
      setMessage(message, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.', true);
      return;
    }

    signInButton.disabled = true;
    signUpButton.disabled = true;
    setMessage(message, 'جارٍ تنفيذ الطلب...');

    try {
      const result = mode === 'in'
        ? await db.auth.signInWithPassword({ email, password })
        : await db.auth.signUp({ email, password });
      if (result.error) throw result.error;

      const successText = mode === 'in'
        ? 'تم تسجيل الدخول بنجاح.'
        : (result.data?.session
          ? 'تم إنشاء الحساب وتسجيل الدخول.'
          : 'تم إرسال طلب إنشاء الحساب. راجع بريدك الإلكتروني إذا كان تأكيد البريد مفعّلًا.');
      setMessage(message, successText);
    } catch (error) {
      setMessage(message, error?.message || 'حدث خطأ غير معروف أثناء الاتصال.', true);
    } finally {
      signInButton.disabled = false;
      signUpButton.disabled = false;
    }
  }

  $('signin').addEventListener('click', () => authenticate('in'));
  $('signup').addEventListener('click', () => authenticate('up'));

  load();
})();
