/*
 * Shared layout + UI helpers.
 * Load at the END of <body>, after db.js and before the page's own script.
 *
 * <body data-layout="public|staff|auth" data-active="..." data-roles="admin,librarian">
 *   public → injects the top nav into #nav and the footer into #footer
 *   staff  → injects the dashboard header into #staff-header and sidebar into #staff-sidebar
 */
(function () {
  /* ---------------------------------------------------------------- */
  /* Helpers                                                            */
  /* ---------------------------------------------------------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function param(name) { return new URLSearchParams(window.location.search).get(name); }

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function timeAgo(iso) {
    var s = Math.floor((Date.now() - new Date(iso)) / 1000);
    if (s < 60) return 'just now';
    var m = Math.floor(s / 60); if (m < 60) return m + ' min ago';
    var h = Math.floor(m / 60); if (h < 24) return h + ' hour' + (h > 1 ? 's' : '') + ' ago';
    var d = Math.floor(h / 24); if (d < 30) return d + ' day' + (d > 1 ? 's' : '') + ' ago';
    return formatDate(iso);
  }

  function paginate(list, page, perPage) {
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / perPage));
    page = Math.min(Math.max(1, page), pages);
    var start = (page - 1) * perPage;
    return {
      items: list.slice(start, start + perPage), page: page, pages: pages, total: total,
      from: total ? start + 1 : 0, to: Math.min(start + perPage, total)
    };
  }

  function themeToggle() {
    var dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('oer_theme', dark ? 'dark' : 'light'); } catch (e) {}
  }

  function fullName(u) { return u ? (u.first_name + ' ' + (u.last_name || '')).trim() : 'Unknown'; }

  function initials(u) {
    if (!u) return '?';
    return ((u.first_name || '')[0] || '') + ((u.last_name || '')[0] || '');
  }

  // Resize an uploaded image to a small JPEG data URL so it fits in localStorage.
  function imageToDataUrl(file, maxSize) {
    maxSize = maxSize || 480;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function toCsv(rows) {
    return rows.map(function (row) {
      return row.map(function (v) {
        v = v == null ? '' : String(v);
        return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
  }

  /* ---------------------------------------------------------------- */
  /* Icons                                                              */
  /* ---------------------------------------------------------------- */
  var ICON = {
    book: 'M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25',
    doc: 'M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-1.519-2.639L11.983 13m2.269-1.61L15.75 9.75m-3.769 5.86L9.75 17.25m0 0l1.06-3.108M9.75 17.25L8.69 14.142M6 20.25h12A2.25 2.25 0 0020.25 18V9.75L14.25 3.75H6a2.25 2.25 0 00-2.25 2.25v12A2.25 2.25 0 006 20.25z',
    eye: '<path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />',
    download: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 12m0 0l4.5-4.5M12 12V3" />',
    moon: '<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 21a9 9 0 0 1-.5-17.986V3c-.354.966-.5 1.911-.5 3a9 9 0 0 0 9 9c.239 0 .254.018.488 0A9.004 9.004 0 0 1 12 21Z"/>',
    sun: '<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5V3m0 18v-2M7.05 7.05 5.636 5.636m12.728 12.728L16.95 16.95M5 12H3m18 0h-2M7.05 16.95l-1.414 1.414M18.364 5.636 16.95 7.05M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"/>'
  };

  function typeIcon(typeName) {
    return (typeName === 'Book' || typeName === 'E-book') ? ICON.book : ICON.doc;
  }

  var themeButtonInner =
    '<svg class="w-5 h-5 dark:hidden" fill="none" viewBox="0 0 24 24" aria-hidden="true">' + ICON.moon + '</svg>' +
    '<svg class="w-5 h-5 hidden dark:block" fill="none" viewBox="0 0 24 24" aria-hidden="true">' + ICON.sun + '</svg>';

  /* ---------------------------------------------------------------- */
  /* Resource card (public)                                             */
  /* ---------------------------------------------------------------- */
  function resourceCard(r, view) {
    var href = 'resource.html?id=' + r.id;
    var program = esc(r.program ? r.program.code : 'ALL');
    var license = esc(r.license ? r.license.code : '');
    var iconPath = typeIcon(r.type ? r.type.name : '');
    var meta = esc(r.author || 'Unknown author') + (r.publication_year ? ' · ' + esc(r.publication_year) : '');
    var stats =
      '<span class="flex items-center gap-1.5"><svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">' + ICON.eye + '</svg>' + r.views_count + '</span>' +
      '<span class="flex items-center gap-1.5 font-semibold"><svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">' + ICON.download + '</svg>' + r.downloads_count + '</span>';
    var badges =
      '<span class="inline-block px-2 py-0.5 text-[10.5px] font-semibold rounded bg-primary-700 text-white dark:bg-primary-600">' + program + '</span>' +
      '<span class="inline-block px-2 py-0.5 text-[10.5px] font-semibold rounded bg-accent-100 text-accent-800 dark:bg-accent-500/20 dark:text-accent-300">' + license + '</span>';

    if (view === 'grid') {
      var coverG = r.cover_image
        ? '<div class="h-24 sm:h-28 w-full shrink-0 overflow-hidden bg-support-100 dark:bg-primary-800"><img src="' + esc(r.cover_image) + '" alt="" class="h-full w-full object-cover" /></div>'
        : '<div class="h-24 sm:h-28 flex items-center justify-center shrink-0 bg-support-100 dark:bg-primary-800"><svg class="w-7 h-7 text-support-600 dark:text-primary-300" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="' + iconPath + '" /></svg></div>';
      return '<a href="' + href + '" class="font-sans group relative flex flex-col rounded-lg overflow-hidden cursor-pointer transition-all duration-200 ease-out bg-white border-2 border-gray-200 shadow-[0_2px_10px_rgba(27,58,92,0.06)] hover:border-primary-500 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(27,58,92,0.18)] dark:bg-primary-900 dark:border-primary-700 dark:hover:border-primary-400 dark:shadow-none">' +
        coverG +
        '<div class="p-3 sm:p-4 flex flex-col flex-1">' +
        '<div class="flex items-center gap-1.5 mb-2 flex-wrap">' + badges + '</div>' +
        '<h3 class="text-[13.5px] sm:text-[14.5px] font-semibold leading-snug mb-1 text-ink dark:text-white">' + esc(r.title) + '</h3>' +
        '<p class="text-[11.5px] sm:text-[12px] mb-3 text-ink-soft dark:text-primary-300">' + meta + '</p>' +
        '<div class="mt-auto flex items-center justify-between text-sm text-ink-soft dark:text-primary-300">' + stats + '</div>' +
        '</div></a>';
    }

    var coverL = r.cover_image
      ? '<div class="w-24 h-24 md:w-28 md:h-28 rounded-md overflow-hidden shrink-0 bg-support-100 dark:bg-primary-800"><img src="' + esc(r.cover_image) + '" alt="" class="h-full w-full object-cover" /></div>'
      : '<div class="w-24 h-24 md:w-28 md:h-28 rounded-md flex items-center justify-center shrink-0 bg-support-100 dark:bg-primary-800"><svg class="w-[26px] h-[26px] text-support-600 dark:text-primary-300" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="' + iconPath + '" /></svg></div>';
    return '<a href="' + href + '" class="font-sans group flex gap-4 p-4 rounded-lg cursor-pointer transition-all duration-200 ease-out bg-white border-2 border-transparent shadow-[0_2px_10px_rgba(27,58,92,0.06)] hover:border-primary-500 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(27,58,92,0.18)] dark:bg-primary-900 dark:border-primary-700 dark:hover:border-primary-400 dark:shadow-none">' +
      coverL +
      '<div class="flex-1 min-w-0 flex flex-col"><div class="min-w-0">' +
      '<div class="flex items-center gap-1.5 mb-1.5 flex-wrap">' + badges +
      '<span class="text-[11px] text-ink-soft dark:text-primary-300">' + esc(r.subject ? r.subject.name : '') + '</span></div>' +
      '<h3 class="text-[15px] font-semibold leading-snug text-ink dark:text-white">' + esc(r.title) + '</h3>' +
      '<p class="text-[12.5px] mt-0.5 text-ink-soft dark:text-primary-300">' + meta + '</p></div>' +
      '<div class="mt-auto flex items-center justify-between pt-2">' +
      '<div class="flex items-center gap-4 text-sm text-ink-soft dark:text-primary-300">' + stats + '</div>' +
      '<span class="text-[12.5px] font-semibold flex items-center gap-1 text-primary-700 dark:text-accent-400">View resource <svg class="w-[13px] h-[13px]" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H3" /></svg></span>' +
      '</div></div></a>';
  }

  /* ---------------------------------------------------------------- */
  /* Public nav + footer                                                */
  /* ---------------------------------------------------------------- */
  function publicNav(active, user) {
    var links = [['index.html', 'Home', 'home'], ['resources.html', 'E-Resources', 'resources'], ['guidelines.html', 'Guidelines', 'guidelines']];
    var desktopLinks = links.map(function (l) {
      var on = l[2] === active;
      return '<a href="' + l[0] + '" class="relative py-2 text-lg font-medium transition-colors ' +
        (on ? 'text-primary-700 dark:text-white after:absolute after:left-0 after:right-0 after:-bottom-px after:h-0.5 after:bg-accent-500'
            : 'text-ink-soft hover:text-primary-700 dark:hover:text-white') + '">' + l[1] + '</a>';
    }).join('');
    var mobileLinks = links.map(function (l) {
      var on = l[2] === active;
      return '<a href="' + l[0] + '" class="px-3 py-3 mt-1 rounded text-[16px] font-medium ' +
        (on ? 'bg-accent-100 text-primary-700 dark:bg-primary-800 dark:text-white' : 'text-ink-soft dark:text-primary-200') + '">' + l[1] + '</a>';
    }).join('');

    var dashHref = user ? (Auth.isStaff(user) ? 'dashboard.html' : 'favorites.html') : '';
    var dashLabel = user ? (Auth.isStaff(user) ? 'Dashboard' : 'My Favorites') : '';
    var authDesktop = user
      ? '<a href="' + dashHref + '" class="px-5 py-2.5 rounded text-[14px] font-semibold text-primary-700 border border-border hover:bg-surface transition-colors dark:text-white dark:border-primary-700 dark:hover:bg-primary-800">' + dashLabel + '</a>' +
        '<button type="button" onclick="Auth.logout()" class="px-5 py-2.5 rounded text-[14px] font-semibold bg-primary-700 text-white hover:bg-primary-800 transition-colors">Log out</button>'
      : '<a href="login.html" class="px-5 py-2.5 rounded-lg text-[14px] font-semibold text-primary-700 border border-border hover:bg-surface transition-colors dark:text-white dark:border-primary-700 dark:hover:bg-primary-800">Log in</a>' +
        '<a href="register.html" class="px-5 py-2.5 rounded-lg text-[14px] font-semibold bg-accent-500 text-primary-900 hover:bg-accent-400 transition-colors">Sign up</a>';
    var authMobile = user
      ? '<a href="' + dashHref + '" class="flex-1 text-center px-4 py-2.5 rounded text-[14px] font-semibold text-primary-700 border border-border dark:text-white dark:border-primary-700">' + dashLabel + '</a>' +
        '<button type="button" onclick="Auth.logout()" class="flex-1 px-4 py-2.5 rounded text-[14px] font-semibold bg-primary-700 text-white">Log out</button>'
      : '<a href="login.html" class="flex-1 text-center px-4 py-2.5 rounded text-[14px] font-semibold text-primary-700 border border-border dark:text-white dark:border-primary-700">Log in</a>' +
        '<a href="register.html" class="flex-1 text-center px-4 py-2.5 rounded text-[14px] font-semibold bg-accent-500 text-primary-900">Sign up</a>';

    return '<header x-data="{ mobileOpen: false }" class="sticky top-0 z-40 px-5 md:px-8 bg-surface-raised border-b border-border dark:bg-primary-900 dark:border-primary-800">' +
      '<div class="max-w-6xl mx-auto flex items-center justify-between h-18">' +
      '<a href="index.html" class="flex items-center gap-3 min-w-0">' +
      '<div class="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-primary-700 overflow-hidden"><img src="assets/logo.png" alt="Maco de Oro College seal" class="w-11 h-11 object-contain"></div>' +
      '<p class="text-base sm:text-xl font-semibold text-primary-700 dark:text-white truncate">MACO DE ORO COLLEGE</p></a>' +
      '<nav class="hidden md:flex items-center gap-8">' + desktopLinks + '</nav>' +
      '<div class="hidden md:flex items-center gap-3">' + authDesktop +
      '<button type="button" onclick="UI.themeToggle()" aria-label="Toggle dark mode" class="p-2 rounded text-ink-soft hover:bg-surface dark:text-primary-200 dark:hover:bg-primary-800">' + themeButtonInner + '</button></div>' +
      '<button type="button" class="md:hidden text-primary-700 dark:text-white" aria-label="Menu" x-on:click="mobileOpen = !mobileOpen">' +
      '<svg x-show="!mobileOpen" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>' +
      '<svg x-show="mobileOpen" x-cloak class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>' +
      '</div>' +
      '<div x-show="mobileOpen" x-cloak class="md:hidden pb-4 flex flex-col gap-1 border-t border-border dark:border-primary-800">' + mobileLinks +
      '<button type="button" onclick="UI.themeToggle()" class="flex items-center gap-2 px-3 py-3 rounded text-[16px] font-medium text-ink-soft hover:bg-surface dark:text-primary-200 dark:hover:bg-primary-800">' + themeButtonInner + '<span>Theme mode</span></button>' +
      '<div class="flex gap-2 mt-3">' + authMobile + '</div></div>' +
      '</header>';
  }

  function publicFooter() {
    return '<footer class="bg-primary-900 mt-16 font-sans">' +
      '<div class="mx-auto w-full max-w-7xl px-5 py-8 md:px-8 lg:py-10">' +
      '<div class="md:flex md:justify-between">' +
      '<div class="mb-8 md:mb-0"><a href="index.html" class="flex items-center"><img src="assets/logo.png" alt="" class="w-11 h-11 object-contain">' +
      '<span class="ms-3 self-center text-xl font-bold text-white">Maco de Oro College Library</span></a>' +
      '<p class="mt-3 max-w-sm text-base leading-7 text-primary-200">Open Educational Resources, freely shared for every program.</p></div>' +
      '<div class="grid grid-cols-2 gap-8 sm:gap-12">' +
      '<div><h2 class="mb-4 text-sm font-bold uppercase tracking-[0.06em] text-accent-400">Explore</h2>' +
      '<ul class="space-y-3 text-base font-medium text-primary-200">' +
      '<li><a href="resources.html" class="transition-colors hover:text-white">E-Resources</a></li>' +
      '<li><a href="guidelines.html" class="transition-colors hover:text-white">Guidelines</a></li>' +
      '<li><a href="index.html#programs" class="transition-colors hover:text-white">Programs</a></li></ul></div>' +
      '<div><h2 class="mb-4 text-sm font-bold uppercase tracking-[0.06em] text-accent-400">Library</h2>' +
      '<ul class="space-y-3 text-base font-medium text-primary-200">' +
      '<li><a href="guidelines.html#submit" class="transition-colors hover:text-white">Submit a resource</a></li>' +
      '<li><a href="login.html" class="transition-colors hover:text-white">Staff login</a></li>' +
      '<li><button type="button" onclick="UI.resetDemo()" class="transition-colors hover:text-white text-left">Reset demo data</button></li></ul></div>' +
      '</div></div>' +
      '<hr class="my-7 border-primary-700 lg:my-8" />' +
      '<div class="sm:flex sm:items-center sm:justify-between">' +
      '<span class="text-sm text-primary-300">© ' + new Date().getFullYear() + ' <a href="index.html" class="font-semibold text-primary-100 hover:text-white hover:underline">Maco de Oro College Library</a>. All Rights Reserved.</span>' +
      '<span class="mt-3 sm:mt-0 block text-xs text-primary-300">Prototype build · data is saved in this browser</span>' +
      '</div></div></footer>';
  }

  /* ---------------------------------------------------------------- */
  /* Staff (admin / librarian) header + sidebar                         */
  /* ---------------------------------------------------------------- */
  function staffHeader(user) {
    return '<nav class="fixed z-30 w-full bg-white border-b border-gray-200 dark:bg-gray-800 dark:border-gray-700">' +
      '<div class="px-3 py-3 lg:px-5 lg:pl-3"><div class="flex items-center justify-between">' +
      '<div class="flex items-center">' +
      '<button type="button" x-on:click="$store.ui.sidebar = !$store.ui.sidebar" aria-label="Toggle sidebar" class="p-2 text-gray-600 rounded cursor-pointer lg:hidden hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">' +
      '<svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd"></path></svg></button>' +
      '<a href="dashboard.html" class="flex items-center ml-2 md:mr-24"><img src="assets/logo.png" class="h-8 mr-3" alt="" />' +
      '<span class="self-center text-xl font-semibold sm:text-2xl whitespace-nowrap text-gray-900 dark:text-white">Maco OER</span></a></div>' +
      '<div class="flex items-center gap-1">' +
      // Notifications dropdown
      '<div class="relative" x-data="notifDropdown" x-on:click.outside="open = false">' +
      '<button type="button" x-on:click="toggle()" aria-label="Notifications" class="relative p-2.5 text-gray-500 rounded-lg hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700">' +
      '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"></path></svg>' +
      '<span x-show="unread > 0" x-text="unread > 9 ? \'9+\' : unread" class="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-4 text-center"></span></button>' +
      '<div x-show="open" x-cloak x-transition class="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] z-50 bg-white rounded-lg shadow-lg border border-gray-200 dark:bg-gray-700 dark:border-gray-600 overflow-hidden">' +
      '<div class="flex items-center justify-between px-4 py-2.5 bg-gray-50 dark:bg-gray-800"><span class="text-sm font-semibold text-gray-700 dark:text-gray-200">Notifications</span>' +
      '<button type="button" x-show="unread > 0" x-on:click="markAll()" class="text-xs font-medium text-primary-700 hover:underline dark:text-primary-300">Mark all as read</button></div>' +
      '<div class="divide-y divide-gray-100 dark:divide-gray-600 max-h-96 overflow-y-auto">' +
      '<template x-for="n in items" :key="n.id"><a :href="link(n)" x-on:click="read(n)" class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-600" :class="n.read_at ? \'\' : \'bg-primary-50/60 dark:bg-gray-800/60\'">' +
      '<span class="mt-1.5 w-2 h-2 rounded-full shrink-0" :class="n.read_at ? \'bg-transparent\' : \'bg-primary-600\'"></span>' +
      '<div class="min-w-0"><p class="text-sm font-semibold text-gray-900 dark:text-white" x-text="n.title"></p>' +
      '<p class="text-sm text-gray-500 dark:text-gray-300" x-text="n.message"></p>' +
      '<p class="text-xs text-primary-700 mt-1 dark:text-primary-300" x-text="UI.timeAgo(n.created_at)"></p></div></a></template>' +
      '<p x-show="items.length === 0" class="px-4 py-6 text-sm text-center text-gray-500 dark:text-gray-400">No notifications yet.</p></div>' +
      '<a href="notifications.html" class="block py-2.5 text-sm font-medium text-center text-gray-900 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-600">View all</a>' +
      '</div></div>' +
      // Theme
      '<button type="button" onclick="UI.themeToggle()" aria-label="Toggle dark mode" class="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-2.5">' + themeButtonInner + '</button>' +
      // User menu
      '<div class="relative ml-2" x-data="{ open: false }" x-on:click.outside="open = false">' +
      '<button type="button" x-on:click="open = !open" class="flex items-center justify-center w-9 h-9 rounded-full bg-primary-700 text-white text-sm font-semibold uppercase" aria-label="Open user menu">' + esc(initials(user)) + '</button>' +
      '<div x-show="open" x-cloak x-transition class="absolute right-0 mt-2 w-56 z-50 bg-white rounded-lg shadow-lg border border-gray-200 divide-y divide-gray-100 dark:bg-gray-700 dark:border-gray-600 dark:divide-gray-600">' +
      '<div class="px-4 py-3"><p class="text-sm text-gray-900 dark:text-white">' + esc(fullName(user)) + '</p>' +
      '<p class="text-sm font-medium text-gray-500 truncate dark:text-gray-300">' + esc(user.email) + '</p>' +
      '<p class="mt-1 text-xs font-semibold uppercase tracking-wide text-accent-600 dark:text-accent-300">' + esc(user.role) + '</p></div>' +
      '<ul class="py-1">' +
      '<li><a href="profile.html" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white">Profile</a></li>' +
      '<li><a href="index.html" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white">View public site</a></li>' +
      '<li><button type="button" onclick="Auth.logout()" class="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white">Sign out</button></li>' +
      '</ul></div></div>' +
      '</div></div></div></nav>';
  }

  var SIDE_ICONS = {
    dashboard: 'M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm16 14a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2ZM4 13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6Zm16-2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6Z',
    resources: 'M5 19V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13H7a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h12M9 3v14m7 0v4',
    add: 'M12 7.757v8.486M7.757 12h8.486M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    archive: 'M10 12v1h4v-1m4 7H6a1 1 0 0 1-1-1V9h14v9a1 1 0 0 1-1 1ZM4 5h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    students: 'M16 19h4a1 1 0 0 0 1-1v-1a3 3 0 0 0-3-3h-2m-2.236-4a3 3 0 1 0 0-4M3 18v-1a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm8-10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    staff: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0 0a8.949 8.949 0 0 0 4.951-1.488A3.987 3.987 0 0 0 13 16h-2a3.987 3.987 0 0 0-3.951 3.512A8.948 8.948 0 0 0 12 21Zm3-11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    programs: 'M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342',
    subjects: 'M5 19V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13H7a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h12M9 3v14',
    types: 'M4 6h16M4 12h16M4 18h7',
    licenses: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    reports: 'M4 4v15a1 1 0 0 0 1 1h15M8 16l2.5-5.5 3 3L17.273 7 20 9.667',
    bell: 'M12 5.365V3m0 2.365a5.338 5.338 0 0 1 5.133 5.368v1.8c0 2.386 1.867 2.982 1.867 4.175 0 .593 0 1.292-.538 1.292H5.538C5 18 5 17.301 5 16.708c0-1.193 1.867-1.789 1.867-4.175v-1.8A5.338 5.338 0 0 1 12 5.365ZM8.733 18c.094.852.306 1.54.944 2.112a3.48 3.48 0 0 0 4.646 0c.638-.572 1.236-1.236 1.33-2.112h-6.92Z',
    profile: 'M15 9h3m-3 3h3m-3 3h3m-6 1c-.306-.613-.933-1-1.618-1H7.618c-.685 0-1.312.387-1.618 1M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm7 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'
  };

  function staffSidebar(active, user) {
    var pending = DB.resources().filter(function (r) { return r.status === 'pending'; }).length;
    var isAdmin = user.role === 'admin';
    var linkCls = function (on) {
      return on ? 'bg-primary-50 text-primary-700 font-semibold dark:bg-gray-700 dark:text-white'
                : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700';
    };
    var icon = function (name) {
      return '<svg class="shrink-0 w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="' + SIDE_ICONS[name] + '"/></svg>';
    };
    var pill = function (n) {
      return n ? '<span class="ml-auto mr-1.5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">' + n + '</span>' : '';
    };
    // Plain link: [href, label, icon, activeKey]
    var link = function (it) {
      return '<li><a href="' + it[0] + '" class="flex items-center px-2 py-2 rounded-lg ' + linkCls(it[3] === active) + '">' +
        icon(it[2]) + '<span class="flex-1 ms-3 whitespace-nowrap">' + it[1] + '</span></a></li>';
    };
    // Collapsible group: label, icon, badge, children [href, label, activeKey, badge]
    var dropdown = function (label, iconName, badge, children) {
      var isOpen = children.some(function (c) { return c[2] === active; });
      var kids = children.map(function (c) {
        return '<li><a href="' + c[0] + '" class="flex items-center justify-between py-2 pl-10 pr-2 rounded-lg ' + linkCls(c[2] === active) + '">' +
          '<span>' + c[1] + '</span>' + pill(c[3]) + '</a></li>';
      }).join('');
      return '<li x-data="{ open: ' + isOpen + ' }">' +
        '<button type="button" x-on:click="open = !open" :aria-expanded="open" class="flex items-center w-full px-2 py-2 rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">' +
        icon(iconName) + '<span class="flex-1 ms-3 text-left whitespace-nowrap">' + label + '</span>' + pill(badge) +
        '<svg class="w-5 h-5 transition-transform duration-200" :class="open ? \'rotate-180\' : \'\'" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m19 9-7 7-7-7"/></svg>' +
        '</button>' +
        '<ul x-show="open"' + (isOpen ? '' : ' x-cloak') + ' class="py-1 space-y-1">' + kids + '</ul></li>';
    };

    var manage =
      link(['dashboard.html', 'Dashboard', 'dashboard', 'dashboard']) +
      dropdown('OER', 'resources', pending, [
        ['manage-resources.html', 'Resources', 'resources', pending],
        ['archived.html', 'Archived', 'archived']
      ]) +
      (isAdmin ? dropdown('Users', 'students', 0, [
        ['students.html', 'Student / Guest List', 'students'],
        ['staff.html', 'Management Staff', 'staff']
      ]) : '') +
      link(['lookups.html?t=subjects', 'Subjects', 'subjects', 'lookup-subjects']) +
      link(['lookups.html?t=licenses', 'Licenses', 'licenses', 'lookup-licenses']) +
      link(['lookups.html?t=resourceTypes', 'Resource Types', 'types', 'lookup-resourceTypes']) +
      link(['lookups.html?t=programs', 'Programs', 'programs', 'lookup-programs']);

    var insights =
      link(['reports.html', 'Reports', 'reports', 'reports']) +
      link(['notifications.html', 'Notifications', 'bell', 'notifications']);

    var heading = function (t, first) {
      return '<p class="px-2 ' + (first ? 'pt-1' : 'pt-4') + ' pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide dark:text-gray-500">' + t + '</p>';
    };
    var html = '<div>' + heading('Manage', true) + '<ul class="pb-2 space-y-1">' + manage + '</ul></div>' +
      '<div>' + heading('Insights') + '<ul class="space-y-1">' + insights + '</ul></div>';

    return '<div x-show="$store.ui.sidebar" x-cloak x-on:click="$store.ui.sidebar = false" class="fixed inset-0 z-10 bg-gray-900/50 lg:hidden"></div>' +
      '<aside class="fixed top-0 left-0 z-20 flex flex-col w-64 h-full pt-16 transition-transform -translate-x-full lg:translate-x-0" :class="$store.ui.sidebar ? \'translate-x-0\' : \'-translate-x-full\'" aria-label="Sidebar">' +
      '<div class="flex flex-col flex-1 min-h-0 bg-white border-r border-gray-200 dark:bg-gray-800 dark:border-gray-700">' +
      '<div class="flex-1 px-3 pt-5 pb-4 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700 text-sm">' + html + '</div>' +
      '<div class="px-4 py-3 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">Signed in as <span class="font-semibold capitalize text-gray-700 dark:text-gray-200">' + esc(user.role) + '</span></div>' +
      '</div></aside>';
  }

  /* ---------------------------------------------------------------- */
  /* Toasts                                                             */
  /* ---------------------------------------------------------------- */
  var toastHtml =
    '<div class="fixed top-20 right-4 z-[60] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm" aria-live="polite">' +
    '<template x-for="t in $store.toasts.items" :key="t.id">' +
    '<div x-transition class="flex items-center gap-3 p-4 rounded-lg shadow-lg border text-sm font-medium bg-white dark:bg-gray-800" ' +
    ':class="t.type === \'success\' ? \'border-green-200 text-green-800 dark:border-green-800 dark:text-green-300\' : (t.type === \'error\' ? \'border-red-200 text-red-800 dark:border-red-800 dark:text-red-300\' : \'border-gray-200 text-gray-800 dark:border-gray-700 dark:text-gray-200\')">' +
    '<span class="w-2 h-2 rounded-full shrink-0" :class="t.type === \'success\' ? \'bg-green-500\' : (t.type === \'error\' ? \'bg-red-500\' : \'bg-gray-400\')"></span>' +
    '<span class="flex-1" x-text="t.message"></span>' +
    '<button type="button" class="text-gray-400 hover:text-gray-700 dark:hover:text-white" x-on:click="$store.toasts.dismiss(t.id)" aria-label="Dismiss">✕</button>' +
    '</div></template></div>';

  document.addEventListener('alpine:init', function () {
    Alpine.store('ui', { sidebar: false });
    Alpine.store('toasts', {
      items: [],
      push: function (message, type) {
        var id = Date.now() + Math.random();
        this.items.push({ id: id, message: message, type: type || 'success' });
        var self = this;
        setTimeout(function () { self.dismiss(id); }, 4000);
      },
      dismiss: function (id) { this.items = this.items.filter(function (t) { return t.id !== id; }); }
    });

    Alpine.data('notifDropdown', function () {
      return {
        open: false,
        tick: 0,
        toggle: function () { this.open = !this.open; this.tick++; },
        get me() { return Auth.user(); },
        get all() {
          this.tick;
          var me = this.me;
          return DB.all('notifications').filter(function (n) { return me && n.user_id === me.id; })
            .sort(function (a, b) { return b.created_at.localeCompare(a.created_at); });
        },
        get items() { return this.all.slice(0, 5); },
        get unread() { return this.all.filter(function (n) { return !n.read_at; }).length; },
        link: function (n) { return n.oer_resource_id ? 'manage-resources.html?focus=' + n.oer_resource_id : 'notifications.html'; },
        read: function (n) { if (!n.read_at) DB.update('notifications', n.id, { read_at: new Date().toISOString() }); },
        markAll: function () {
          var me = this.me;
          DB.all('notifications').forEach(function (n) { if (n.user_id === me.id && !n.read_at) n.read_at = new Date().toISOString(); });
          DB.save();
          this.tick++;
        },
        init: function () {
          var self = this;
          window.addEventListener('notifications-changed', function () { self.tick++; });
        }
      };
    });
  });

  document.addEventListener('alpine:initialized', function () {
    try {
      var f = sessionStorage.getItem('oer_flash');
      if (f) {
        sessionStorage.removeItem('oer_flash');
        f = JSON.parse(f);
        Alpine.store('toasts').push(f.m, f.t);
      }
    } catch (e) {}
  });

  /* ---------------------------------------------------------------- */
  /* Public API                                                         */
  /* ---------------------------------------------------------------- */
  window.UI = {
    esc: esc, param: param, formatDate: formatDate, timeAgo: timeAgo, paginate: paginate,
    themeToggle: themeToggle, fullName: fullName, initials: initials, typeIcon: typeIcon, ICON: ICON,
    imageToDataUrl: imageToDataUrl, downloadText: downloadText, toCsv: toCsv,
    resourceCard: resourceCard,
    toast: function (m, t) { Alpine.store('toasts').push(m, t); },
    flash: function (m, t) { try { sessionStorage.setItem('oer_flash', JSON.stringify({ m: m, t: t || 'success' })); } catch (e) {} },
    resetDemo: function () {
      if (confirm('Reset all demo data? Everything you added or changed in this browser will be replaced with the original sample data.')) {
        DB.reset();
        window.location.href = 'index.html';
      }
    },
    statusClass: function (s) {
      return {
        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
        approved: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
        rejected: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
      }[s] || 'bg-gray-100 text-gray-800';
    }
  };

  /* ---------------------------------------------------------------- */
  /* Mount                                                              */
  /* ---------------------------------------------------------------- */
  var body = document.body;
  var layout = body.dataset.layout;
  var active = body.dataset.active;
  var roles = body.dataset.roles;
  var user = Auth.user();

  if (roles) {
    user = Auth.require(roles === '*' ? null : roles.split(','));
    if (!user) { body.innerHTML = ''; window.__redirecting = true; return; }
  }
  window.ME = user;

  if (layout === 'public') {
    var nav = document.getElementById('nav');
    var foot = document.getElementById('footer');
    if (nav) nav.outerHTML = publicNav(active, user);
    if (foot) foot.outerHTML = publicFooter();
  }
  if (layout === 'staff') {
    var h = document.getElementById('staff-header');
    var s = document.getElementById('staff-sidebar');
    if (h) h.outerHTML = staffHeader(user);
    if (s) s.outerHTML = staffSidebar(active, user);
  }
  body.insertAdjacentHTML('beforeend', toastHtml);
})();
