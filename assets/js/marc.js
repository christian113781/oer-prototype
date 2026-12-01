/*
 * MARC 21 helpers for the prototype.
 *
 * A record is stored on the resource as:
 *   resource.marc = { leader: '24 chars', locked: false, fields: [
 *     { tag: '008', value: '40 chars' },                                  // control field (00X)
 *     { tag: '245', ind1: '1', ind2: '0', subfields: [{ code: 'a', value: '...' }] }  // data field
 *   ]}
 * Resources without a saved record get one generated from their metadata.
 */
(function () {
  var LEADER = '00000nam a2200000 i 4500'; // pos 18 'i' = RDA (matches 264 / 336-338)

  // Tags that must be filled for a record to count as complete (single source of truth)
  var REQUIRED = ['245', '264', '300', '336', '337', '338', '520', '538', '540', '650', '655'];

  var TAGS = {
    LDR: ['Leader', 'a fixed field that comprises the first 24 character positions (00-23) of each record and provides information for the processing of the record.'],
    '001': ['Control Number', 'the control number assigned by the organization creating, using, or distributing the record.'],
    '003': ['Control Number Identifier', 'the MARC code for the organization whose control number is in field 001.'],
    '005': ['Date and Time of Latest Transaction', 'when the record was last changed (yyyymmddhhmmss.f).'],
    '008': ['Fixed-Length Data Elements', 'forty character positions (00-39) with coded information about the record as a whole, such as dates, place and language.'],
    '020': ['International Standard Book Number', 'the ISBN of the resource.'],
    '022': ['International Standard Serial Number', 'the ISSN of a serial.'],
    '024': ['Other Standard Identifier', 'a standard number such as a DOI that has no field of its own.'],
    '040': ['Cataloging Source', 'the organization that created the record and the rules used (e.g. $e rda).'],
    '041': ['Language Code', 'codes for the languages of the resource.'],
    '050': ['Library of Congress Call Number', 'a call number from the LC classification.'],
    '082': ['Dewey Decimal Classification Number', 'a Dewey classification number ($2 gives the edition).'],
    '100': ['Main Entry – Personal Name', 'the person chiefly responsible for the work (the author).'],
    '110': ['Main Entry – Corporate Name', 'an organization chiefly responsible for the work.'],
    '245': ['Title Statement', 'the title and statement of responsibility. Ind1 = title added entry, ind2 = non-filing characters.'],
    '246': ['Varying Form of Title', 'other titles the resource is known by.'],
    '250': ['Edition Statement', 'the edition of the resource.'],
    '264': ['Production, Publication, Distribution, Manufacture', 'place, publisher and date. Ind2 1 = publication.'],
    '300': ['Physical Description', 'extent, other physical details and dimensions.'],
    '336': ['Content Type', 'the form of communication of the content (RDA).'],
    '337': ['Media Type', 'the type of device needed to view the content (RDA).'],
    '338': ['Carrier Type', 'the format of the storage medium (RDA).'],
    '490': ['Series Statement', 'the series the resource belongs to.'],
    '500': ['General Note', 'general information not covered elsewhere.'],
    '504': ['Bibliography, Etc. Note', 'information about bibliographies or indexes in the resource.'],
    '505': ['Formatted Contents Note', 'the table of contents.'],
    '506': ['Restrictions on Access Note', 'who can access the resource (e.g. open access).'],
    '520': ['Summary, Etc.', 'a summary or abstract of the resource.'],
    '521': ['Target Audience Note', 'the intended audience or reading level.'],
    '538': ['System Details Note', 'technical requirements needed to use the resource.'],
    '540': ['Terms Governing Use and Reproduction Note', 'the license or terms of use ($u = license URL).'],
    '546': ['Language Note', 'the language of the resource in words.'],
    '590': ['Local Note', 'a note for local use (here: the intended program).'],
    '600': ['Subject Added Entry – Personal Name', 'a person the resource is about.'],
    '650': ['Subject Added Entry – Topical Term', 'a topical subject. Ind2 7 + $2 gives the subject list used.'],
    '653': ['Index Term – Uncontrolled', 'a keyword not from a controlled list.'],
    '655': ['Index Term – Genre/Form', 'the genre or form of the resource. Ind2 7 requires $2.'],
    '700': ['Added Entry – Personal Name', 'other people associated with the work (editors, illustrators).'],
    '710': ['Added Entry – Corporate Name', 'other organizations associated with the work.'],
    '786': ['Data Source Entry', 'the resource this one was derived from.'],
    '787': ['Other Relationship Entry', 'a related resource.'],
    '856': ['Electronic Location and Access', 'where the resource can be accessed online. Ind1 4 = HTTP, ind2 0 = the resource itself.']
  };

  var LANG = { english: 'eng', filipino: 'fil', tagalog: 'tgl', spanish: 'spa', cebuano: 'ceb', japanese: 'jpn', chinese: 'chi' };
  var SYSTEM = { pdf: 'PDF reader', docx: 'word processor (DOCX)', doc: 'word processor (DOC)', pptx: 'presentation software (PPTX)', epub: 'EPUB e-book reader', mobi: 'MOBI e-book reader' };

  function isControl(tag) { return /^00\d$/.test(tag); }

  function describe(tag) {
    if (TAGS[tag]) return TAGS[tag];
    if (/^\d{3}$/.test(tag)) {
      if (tag[0] === '9') return ['Local Field', 'a field defined for local use.'];
      if (tag[1] === '9') return ['Local Field', 'a field defined for local use.'];
      return ['Field ' + tag, 'see the MARC 21 Bibliographic format for this tag.'];
    }
    return ['New field', 'enter a three-digit tag (010–999).'];
  }

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  function build008(r) {
    var d = new Date(r.created_at || Date.now());
    var entered = pad(d.getFullYear() % 100, 2) + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
    var year = r.publication_year ? pad(r.publication_year, 4) : '    ';
    var lang = LANG[String(r.language || '').trim().toLowerCase()] || 'und';
    // 00-05 entered | 06 s | 07-10 date1 | 11-14 date2 | 15-17 place | 18-34 book elements (23 = o online) | 35-37 lang | 38-39
    return entered + (year.trim() ? 's' : 'n') + year + '    ' + 'xx ' + '     o           ' + lang + ' d';
  }

  function nonFiling(title) {
    var m = /^(the |a |an )/i.exec(title || '');
    return m ? String(m[1].length) : '0';
  }

  function sf(code, value) { return { code: code, value: value == null ? '' : String(value) }; }
  function field(tag, ind1, ind2, subs) { return { tag: tag, ind1: ind1, ind2: ind2, subfields: subs }; }

  // Build a record from the resource's metadata (r should be DB.expand(resource))
  function generate(r) {
    var author = (r.author || '').trim();
    var title = (r.title || '').trim();
    var id = (r.identifier || '').trim();
    var digits = id.replace(/[-\s]/g, '');
    var fields = [];

    fields.push({ tag: '001', value: 'OER' + pad(r.id || 0, 6) });
    fields.push({ tag: '003', value: 'MdOC' });
    fields.push({ tag: '008', value: build008(r) });

    if (id) {
      if (/^(97[89])?\d{9}[\dX]$/i.test(digits)) fields.push(field('020', ' ', ' ', [sf('a', digits)]));
      else if (/^10\.\d{4,}\//.test(id)) fields.push(field('024', '7', ' ', [sf('a', id), sf('2', 'doi')]));
      else fields.push(field('024', '8', ' ', [sf('a', id)]));
    }
    fields.push(field('040', ' ', ' ', [sf('a', 'MdOC'), sf('b', 'eng'), sf('e', 'rda'), sf('c', 'MdOC')]));
    if (author) fields.push(field('100', '1', ' ', [sf('a', /[.,]$/.test(author) ? author : author + '.')]));

    var t245 = [sf('a', title ? title + (author ? ' /' : '.') : '')];
    if (author) t245.push(sf('c', author + '.'));
    fields.push(field('245', author ? '1' : '0', nonFiling(title), t245));

    fields.push(field('264', ' ', '1', [
      sf('a', '[Place of publication not identified] :'),
      sf('b', r.publisher ? r.publisher + ',' : '[publisher not identified],'),
      sf('c', r.publication_year ? r.publication_year + '.' : '[date of publication not identified]')
    ]));
    fields.push(field('300', ' ', ' ', [sf('a', '1 online resource')]));
    fields.push(field('336', ' ', ' ', [sf('a', 'text'), sf('b', 'txt'), sf('2', 'rdacontent')]));
    fields.push(field('337', ' ', ' ', [sf('a', 'computer'), sf('b', 'c'), sf('2', 'rdamedia')]));
    fields.push(field('338', ' ', ' ', [sf('a', 'online resource'), sf('b', 'cr'), sf('2', 'rdacarrier')]));
    if (r.description) fields.push(field('520', ' ', ' ', [sf('a', r.description)]));
    fields.push(field('538', ' ', ' ', [sf('a', 'Mode of access: World Wide Web. System requirements: ' + (SYSTEM[String(r.file_type || '').toLowerCase()] || 'software that can open ' + String(r.file_type || 'the').toUpperCase() + ' files') + '.')]));
    if (r.license) {
      var lic = [sf('a', 'Licensed under ' + r.license.code + '.')];
      if (r.license.url) lic.push(sf('u', r.license.url));
      fields.push(field('540', ' ', ' ', lic));
    }
    if (r.language) fields.push(field('546', ' ', ' ', [sf('a', 'In ' + r.language + '.')]));
    if (r.program) fields.push(field('590', ' ', ' ', [sf('a', 'Primarily for ' + r.program.code + ' program use.')]));
    if (r.subject) fields.push(field('650', ' ', '7', [sf('a', r.subject.name + '.'), sf('2', 'local')]));
    if (r.type) fields.push(field('655', ' ', '7', [sf('a', r.type.name + '.'), sf('2', 'local')]));
    if (r.source) fields.push(field('786', '0', ' ', [sf('t', r.source)]));
    if (r.relation) fields.push(field('787', '0', ' ', [sf('t', r.relation)]));

    var url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'resource.html?id=' + r.id;
    fields.push(field('856', '4', '0', [sf('u', url), sf('z', 'Full text access')]));

    return { leader: LEADER, locked: false, fields: fields };
  }

  function get(resource) {
    return resource.marc ? resource.marc : generate(DB.expand(resource));
  }

  // Replace the auto-generated tags with fresh values; keep fields the librarian added (e.g. 082, 490, 700)
  function regenerate(record, r) {
    var fresh = generate(r);
    var managed = {};
    fresh.fields.forEach(function (f) { managed[f.tag] = true; });
    ['020', '024', '100', '520', '540', '546', '590', '650', '655', '786', '787'].forEach(function (t) { managed[t] = true; });
    var kept = record.fields.filter(function (f) { return !managed[f.tag]; });
    return { leader: record.leader || LEADER, locked: record.locked, fields: sortFields(fresh.fields.concat(kept)) };
  }

  function sortFields(fields) {
    return fields.map(function (f, i) { return [f, i]; })
      .sort(function (a, b) { return a[0].tag === b[0].tag ? a[1] - b[1] : (a[0].tag < b[0].tag ? -1 : 1); })
      .map(function (x) { return x[0]; });
  }

  function normInd(v) {
    v = v == null ? '' : String(v);
    return (v === '' || v === '#' || v === '-' || v === '_') ? ' ' : v;
  }

  // Validate + clean a draft. Returns { record, errors }. Empty subfields / fields are dropped.
  function clean(draft) {
    var errors = [];
    var leader = String(draft.leader || '');
    if (leader.length !== 24) errors.push('The Leader must be exactly 24 characters (it has ' + leader.length + ').');
    var fields = [];
    draft.fields.forEach(function (f, i) {
      var tag = String(f.tag || '').trim();
      var where = 'Field ' + (i + 1) + (tag ? ' (' + tag + ')' : '');
      if (!/^\d{3}$/.test(tag)) { errors.push(where + ': the tag must be three digits.'); return; }
      if (isControl(tag)) {
        var v = String(f.value || '');
        if (!v.trim()) return;
        if (tag === '008' && v.length !== 40) errors.push('008 must be exactly 40 characters (it has ' + v.length + ').');
        fields.push({ tag: tag, value: v });
        return;
      }
      var i1 = normInd(f.ind1), i2 = normInd(f.ind2);
      if (!/^[0-9 ]$/.test(i1) || !/^[0-9 ]$/.test(i2)) errors.push(where + ': indicators must be a digit or blank (#).');
      var subs = [];
      (f.subfields || []).forEach(function (s) {
        var code = String(s.code || '').trim().toLowerCase();
        var value = String(s.value || '').trim();
        if (!value) return;
        if (!/^[a-z0-9]$/.test(code)) { errors.push(where + ': subfield codes must be a lowercase letter or digit.'); return; }
        subs.push({ code: code, value: value });
      });
      if (!subs.length) return; // a data field must contain data
      if (i2 === '7' && /^6[0-9][0-9]$/.test(tag) && !subs.some(function (s) { return s.code === '2'; }))
        errors.push(tag + ': second indicator 7 needs a $2 source (e.g. local).');
      fields.push({ tag: tag, ind1: i1, ind2: i2, subfields: subs });
    });
    if (!fields.some(function (f) { return f.tag === '245'; })) errors.push('A record must have a 245 title statement.');
    return { record: { leader: leader, locked: !!draft.locked, fields: fields }, errors: errors };
  }

  function completeness(record) {
    var filled = {};
    record.fields.forEach(function (f) {
      if (f.subfields && f.subfields.some(function (s) { return String(s.value || '').trim(); })) filled[f.tag] = true;
    });
    var missing = REQUIRED.filter(function (t) { return !filled[t]; });
    return { filled: REQUIRED.length - missing.length, total: REQUIRED.length, missing: missing, complete: missing.length === 0 };
  }

  // MARCMaker (.mrk) text: =245  10$aTitle /$cAuthor.
  function toText(record) {
    var lines = ['=LDR  ' + record.leader];
    record.fields.forEach(function (f) {
      if (isControl(f.tag)) { lines.push('=' + f.tag + '  ' + String(f.value).replace(/ /g, '\\')); return; }
      var ind = (f.ind1 === ' ' ? '\\' : f.ind1) + (f.ind2 === ' ' ? '\\' : f.ind2);
      lines.push('=' + f.tag + '  ' + ind + f.subfields.map(function (s) { return '$' + s.code + s.value; }).join(''));
    });
    return lines.join('\n');
  }

  window.MARC = {
    LEADER: LEADER, REQUIRED: REQUIRED,
    isControl: isControl, describe: describe, generate: generate, get: get,
    regenerate: regenerate, clean: clean, completeness: completeness, toText: toText, sortFields: sortFields,
    showInd: function (v) { return v === ' ' || v == null || v === '' ? '-' : v; }
  };
})();
