/*
 * Data layer for the prototype.
 *
 * Replaces the Laravel database: every table (users, programs, licenses, subjects,
 * resource types, resources, favorites, views, downloads, notifications) is kept in
 * ONE object saved to this browser's localStorage. On first visit it is filled with
 * demo data that mirrors the Laravel seeders.
 *
 * Note: localStorage is per browser. Each visitor gets their own copy of the data.
 */
(function () {
  var KEY = 'oer_proto_db_v1';
  var SESSION_KEY = 'oer_proto_session';
  var VERSION = 3;
  var data = null;

  function nowIso() { return new Date().toISOString(); }

  // Deterministic random numbers so the demo stats look the same after every reset.
  function makeRandom(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }

  function daysAgo(n, rand) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(8 + Math.floor((rand ? rand() : 0.4) * 10), Math.floor((rand ? rand() : 0.3) * 60), 0, 0);
    return d.toISOString();
  }

  function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'resource';
  }

  /* ------------------------------------------------------------------ */
  /* Seed data (mirrors database/seeders)                                 */
  /* ------------------------------------------------------------------ */
  function seed() {
    var rand = makeRandom(20260801);

    var programs = [
      ['BPA', 'Bachelor of Public Administration'],
      ['BSNED', 'Bachelor of Special Needs Education'],
      ['BCAED', 'Bachelor of Culture and Arts Education'],
      ['BSTM', 'Bachelor of Science in Tourism Management'],
      ['BSCRIM', 'Bachelor of Science in Criminology'],
      ['BSSW', 'Bachelor of Science in Social Work'],
      ['BACOMM', 'Bachelor of Arts in Communication']
    ].map(function (p, i) {
      return { id: i + 1, code: p[0], name: p[1], created_at: daysAgo(220), updated_at: daysAgo(220) };
    });

    var licenses = [
      ['CC BY', 'Share and adapt freely, even commercially — just credit the creator.', 'https://creativecommons.org/licenses/by/4.0'],
      ['CC BY-SA', 'Same as CC BY, but adaptations must carry the same license.', 'https://creativecommons.org/licenses/by-sa/4.0'],
      ['CC BY-NC', 'Share and adapt for non-commercial purposes, with credit.', 'https://creativecommons.org/licenses/by-nc/4.0'],
      ['CC BY-NC-SA', 'Non-commercial use with credit; adaptations keep the same license.', 'https://creativecommons.org/licenses/by-nc-sa/4.0'],
      ['CC BY-ND', 'Redistribute as-is, with credit — no modifications allowed.', 'https://creativecommons.org/licenses/by-nd/4.0'],
      ['CC0', 'No rights reserved. Use freely, no attribution required.', 'https://creativecommons.org/publicdomain/zero/1.0'],
      ['Public Domain', 'Not covered by copyright — free to use without restriction.', 'https://creativecommons.org/publicdomain/mark/1.0']
    ].map(function (l, i) {
      return { id: i + 1, code: l[0], description: l[1], url: l[2], created_at: daysAgo(220), updated_at: daysAgo(220) };
    });

    var resourceTypes = ['Book', 'E-book', 'Journal', 'Journal Article', 'Module', 'Research Paper', 'Thesis']
      .map(function (n, i) { return { id: i + 1, name: n, created_at: daysAgo(220), updated_at: daysAgo(220) }; });

    var subjects = [];
    ['Research Methods', 'Communication Skills', 'Ethics', 'Information Literacy'].forEach(function (n) {
      subjects.push({ id: subjects.length + 1, name: n, program_id: null, created_at: daysAgo(220), updated_at: daysAgo(220) });
    });
    var byProgram = {
      BPA: ['Public Fiscal Administration', 'Local Governance', 'Public Policy Analysis', 'Administrative Law'],
      BSNED: ['Inclusive Education', 'Behavior Management', 'Assistive Technology', 'Special Education Assessment'],
      BCAED: ['Philippine Arts and Culture', 'Music Education', 'Theater Arts', 'Visual Arts Teaching Methods'],
      BSTM: ['Tourism Planning and Development', 'Hospitality Operations', 'Tour Guiding', 'Event Management'],
      BSCRIM: ['Criminal Law', 'Forensic Science', 'Criminology Theories', 'Law Enforcement Administration'],
      BSSW: ['Social Work Practice', 'Community Development', 'Case Management', 'Social Welfare Policy'],
      BACOMM: ['Broadcast Journalism', 'Media Writing', 'Public Relations', 'Digital Media Production']
    };
    Object.keys(byProgram).forEach(function (code) {
      var pid = programs.find(function (p) { return p.code === code; }).id;
      byProgram[code].forEach(function (n) {
        subjects.push({ id: subjects.length + 1, name: n, program_id: pid, created_at: daysAgo(220), updated_at: daysAgo(220) });
      });
    });

    var users = [
      { first_name: 'Admin', last_name: 'User', email: 'admin@gmail.com', role: 'admin', program_id: null },
      { first_name: 'Librarian', last_name: 'Staff', email: 'librarian@gmail.com', role: 'librarian', program_id: null },
      { first_name: 'Student', last_name: 'Demo', email: 'student@gmail.com', role: 'user', program_id: 1 },
      { first_name: 'Maria', last_name: 'Dela Cruz', email: 'maria.delacruz@example.com', role: 'user', program_id: 2 },
      { first_name: 'Juan', last_name: 'Reyes', email: 'juan.reyes@example.com', role: 'user', program_id: 5 },
      { first_name: 'Kristine', last_name: 'Bautista', email: 'kristine.bautista@example.com', role: 'user', program_id: null, unverified: true },
      { first_name: 'Paolo', last_name: 'Garcia', email: 'paolo.garcia@example.com', role: 'user', program_id: null }
    ].map(function (u, i) {
      var d = daysAgo(200 - i * 15);
      var row = Object.assign({ id: i + 1, password: 'admin123', email_verified_at: u.unverified ? null : d, created_at: d, updated_at: d }, u);
      delete row.unverified;
      return row;
    });

    function pid(code) { return code ? programs.find(function (p) { return p.code === code; }).id : null; }
    function sid(name) { return subjects.find(function (s) { return s.name === name; }).id; }
    function tid(name) { return resourceTypes.find(function (t) { return t.name === name; }).id; }
    function lid(code) { return licenses.find(function (l) { return l.code === code; }).id; }

    var raw = [
      { title: 'Introduction to Public Administration', author: 'R. Mendoza', program: 'BPA', subject: 'Public Policy Analysis', type: 'Book', license: 'CC BY', year: 2022, publisher: 'OpenStax Philippines', status: 'approved', by: 1, age: 170,
        description: 'A foundational text covering the theories, structures, and practice of public administration, with Philippine case studies on bureaucracy and service delivery.' },
      { title: 'Inclusive Education Handbook', author: 'J. Ramos', program: 'BSNED', subject: 'Inclusive Education', type: 'E-book', license: 'CC BY-SA', year: 2021, publisher: 'Open Learning Commons', status: 'approved', by: 2, age: 140,
        description: 'Practical strategies for designing inclusive classrooms, differentiated instruction, and collaboration with families.' },
      { title: 'Fundamentals of Criminal Law', author: 'A. Lim', program: 'BSCRIM', subject: 'Criminal Law', type: 'Book', license: 'CC BY-SA', year: 2021, publisher: 'Open Law Library', status: 'approved', by: 1, age: 70,
        description: 'Explains the general principles of criminal law, felonies, and criminal liability in an accessible format.' },
      { title: 'Media Writing for Beginners', author: 'T. Domingo', program: 'BACOMM', subject: 'Media Writing', type: 'E-book', license: 'CC BY', year: 2024, publisher: 'Open Media Lab', status: 'pending', by: 2, age: 3,
        description: 'News, feature, and broadcast writing basics with exercises and style guidance.' },
      { title: 'Digital Media Production Basics', author: 'N. Herrera', program: 'BACOMM', subject: 'Digital Media Production', type: 'Thesis', license: 'CC BY-ND', year: 2019, publisher: '', status: 'rejected', by: 2, age: 12,
        rejected_reason: 'The attached file is incomplete (chapters 3–5 are missing). Please upload the full document.',
        description: 'Undergraduate thesis on low-budget video production workflows.' }
    ];

    var resources = raw.map(function (r, i) {
      var created = daysAgo(r.age, rand);
      var ext = r.type === 'E-book' ? 'epub' : 'pdf';
      return {
        id: i + 1,
        added_by: r.by, updated_by: null,
        resource_type_id: tid(r.type), subject_id: sid(r.subject), license_id: lid(r.license), program_id: pid(r.program),
        title: r.title, author: r.author, description: r.description, publisher: r.publisher || null,
        publication_year: r.year, language: 'English', identifier: null, source: null, relation: null,
        file_name: slug(r.title) + '.' + ext, file_size: 400 + Math.floor(rand() * 9000), file_type: ext,
        file_data: null, cover_image: null,
        storage_type: 'local', external_url: null,
        status: r.status, rejected_reason: r.rejected_reason || null,
        views_count: 0, downloads_count: 0,
        deleted_at: null, created_at: created, updated_at: created
      };
    });

    // View / download logs for the dashboard and reports
    var students = users.filter(function (u) { return u.role === 'user'; });
    var views = [], downloads = [];
    resources.forEach(function (r) {
      if (r.status !== 'approved') return;
      var ageDays = Math.max(1, Math.round((Date.now() - new Date(r.created_at)) / 86400000));
      var n = 8 + Math.floor(rand() * 45);
      for (var k = 0; k < n; k++) {
        var at = daysAgo(Math.floor(rand() * ageDays), rand);
        var student = students[Math.floor(rand() * students.length)];
        views.push({ id: views.length + 1, oer_resource_id: r.id, user_id: student.id, viewed_at: at });
        if (rand() < 0.35) downloads.push({ id: downloads.length + 1, oer_resource_id: r.id, user_id: student.id, downloaded_at: at });
      }
      r.views_count = views.filter(function (v) { return v.oer_resource_id === r.id; }).length;
      r.downloads_count = downloads.filter(function (d) { return d.oer_resource_id === r.id; }).length;
    });

    var favorites = [
      { id: 1, user_id: 3, oer_resource_id: 1, created_at: daysAgo(10) },
      { id: 2, user_id: 3, oer_resource_id: 3, created_at: daysAgo(5) }
    ];

    var notifications = [];
    function note(userId, title, message, resourceId, extra, read, age) {
      notifications.push(Object.assign({
        id: notifications.length + 1, user_id: userId, title: title, message: message, oer_resource_id: resourceId,
        read_at: read ? daysAgo(age) : null, created_at: daysAgo(age), updated_at: daysAgo(age)
      }, extra || {}));
    }
    resources.forEach(function (r) {
      var age = Math.max(0, Math.round((Date.now() - new Date(r.created_at)) / 86400000));
      if (r.status === 'pending') {
        [1, 2].forEach(function (uid) {
          if (uid !== r.added_by) note(uid, 'New OER Submitted', r.title + ' is waiting for review.', r.id, null, false, age);
        });
      }
      if (r.status === 'approved' && r.added_by === 2) note(2, 'OER Approved', '"' + r.title + '" has been approved and is now available.', r.id, null, true, age);
      if (r.status === 'rejected') note(r.added_by, 'OER Rejected', "'" + r.title + "' was rejected.", r.id, { reason: r.rejected_reason }, false, age);
    });

    return {
      version: VERSION,
      programs: programs, licenses: licenses, resourceTypes: resourceTypes, subjects: subjects,
      users: users, resources: resources, favorites: favorites,
      views: views, downloads: downloads, notifications: notifications
    };
  }

  /* ------------------------------------------------------------------ */
  /* Storage                                                              */
  /* ------------------------------------------------------------------ */
  function load() {
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || data.version !== VERSION) {
      data = seed();
      save();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      alert('Your browser storage is full. Try removing some cover images or uploaded files, or reset the demo data.');
      return false;
    }
  }

  function byId(table, id) {
    id = Number(id);
    return data[table].find(function (r) { return r.id === id; }) || null;
  }

  var DB = {
    save: save,
    reset: function () {
      data = seed();
      save();
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    },
    all: function (table) { return data[table]; },
    get: byId,
    insert: function (table, row) {
      var id = data[table].reduce(function (m, r) { return Math.max(m, r.id); }, 0) + 1;
      var record = Object.assign({ id: id }, row, { created_at: nowIso(), updated_at: nowIso() });
      data[table].push(record);
      save();
      return record;
    },
    update: function (table, id, patch) {
      var r = byId(table, id);
      if (!r) return null;
      Object.assign(r, patch, { updated_at: nowIso() });
      save();
      return r;
    },
    remove: function (table, id) {
      id = Number(id);
      data[table] = data[table].filter(function (r) { return r.id !== id; });
      save();
    },
    removeWhere: function (table, fn) {
      data[table] = data[table].filter(function (r) { return !fn(r); });
      save();
    },

    /* Resource helpers --------------------------------------------- */
    resources: function () { return data.resources.filter(function (r) { return !r.deleted_at; }); },
    trashed: function () { return data.resources.filter(function (r) { return r.deleted_at; }); },
    approved: function () { return DB.resources().filter(function (r) { return r.status === 'approved'; }); },
    usage: function (field, id) {
      return data.resources.filter(function (r) { return r[field] === Number(id); }).length;
    },
    expand: function (r) {
      if (!r) return null;
      return Object.assign({}, r, {
        program: byId('programs', r.program_id),
        license: byId('licenses', r.license_id),
        type: byId('resourceTypes', r.resource_type_id),
        subject: byId('subjects', r.subject_id),
        uploader: byId('users', r.added_by)
      });
    },
    isFavorite: function (userId, resourceId) {
      return data.favorites.some(function (f) { return f.user_id === userId && f.oer_resource_id === Number(resourceId); });
    },
    toggleFavorite: function (userId, resourceId) {
      resourceId = Number(resourceId);
      if (DB.isFavorite(userId, resourceId)) {
        DB.removeWhere('favorites', function (f) { return f.user_id === userId && f.oer_resource_id === resourceId; });
        return false;
      }
      DB.insert('favorites', { user_id: userId, oer_resource_id: resourceId });
      return true;
    },
    logView: function (resourceId, userId) {
      var r = byId('resources', resourceId);
      if (!r) return;
      r.views_count++;
      DB.insert('views', { oer_resource_id: r.id, user_id: userId || null, viewed_at: nowIso() });
    },
    logDownload: function (resourceId, userId) {
      var r = byId('resources', resourceId);
      if (!r) return;
      r.downloads_count++;
      DB.insert('downloads', { oer_resource_id: r.id, user_id: userId || null, downloaded_at: nowIso() });
    },
    notify: function (userIds, payload) {
      userIds.forEach(function (uid) {
        DB.insert('notifications', Object.assign({ user_id: uid, read_at: null }, payload));
      });
    },
    staffIds: function (exceptId) {
      return data.users.filter(function (u) { return (u.role === 'admin' || u.role === 'librarian') && u.id !== exceptId; })
        .map(function (u) { return u.id; });
    },
    adminIds: function (exceptId) {
      return data.users.filter(function (u) { return u.role === 'admin' && u.id !== exceptId; }).map(function (u) { return u.id; });
    }
  };

  /* ------------------------------------------------------------------ */
  /* Auth (demo only — passwords are stored as plain text in the browser) */
  /* ------------------------------------------------------------------ */
  var Auth = {
    user: function () {
      var id = null;
      try { id = localStorage.getItem(SESSION_KEY); } catch (e) {}
      return id ? byId('users', id) : null;
    },
    login: function (email, password) {
      email = String(email || '').trim().toLowerCase();
      var u = data.users.find(function (x) { return x.email.toLowerCase() === email && x.password === password; });
      if (!u) return null;
      try { localStorage.setItem(SESSION_KEY, String(u.id)); } catch (e) {}
      return u;
    },
    loginAs: function (u) {
      try { localStorage.setItem(SESSION_KEY, String(u.id)); } catch (e) {}
    },
    logout: function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      window.location.href = 'login.html';
    },
    isStaff: function (u) { return !!u && (u.role === 'admin' || u.role === 'librarian'); },
    home: function (u) { return Auth.isStaff(u) ? 'dashboard.html' : 'index.html'; },
    // Redirects away when the visitor isn't allowed. Returns the user, or null if redirecting.
    require: function (roles) {
      var u = Auth.user();
      var here = window.location.pathname.split('/').pop() + window.location.search;
      if (!u) {
        window.location.replace('login.html?next=' + encodeURIComponent(here));
        return null;
      }
      if (roles && roles.indexOf(u.role) === -1) {
        window.location.replace(Auth.home(u));
        return null;
      }
      return u;
    }
  };

  load();
  window.DB = DB;
  window.Auth = Auth;
})();
