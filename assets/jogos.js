/* Jogos do Fluminense de Feira — dados (compartilhados com jogo.js) e a lista de jogos (jogos.html).
   Fonte principal: /api/jogos (365Scores). Se a API falhar, usa assets/jogos-2026.json (jogos reais guardados,
   com lances, escalações e estatísticas). A lista só aparece se existir <div id="jx-root" data-lista> na página (jogos.html). */
(function () {
  'use strict';
  var US = 'Fluminense de Feira';
  var WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var FULL_WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var MONTH = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  /* ---------- utilitários ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var slug = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var teamKey = function (s) { return slug(s).replace(/-(fc|ba|ec|ac)$/, ''); };
  var fixUrl = function (u) { return u && u.charAt(0) === '/' && u.charAt(1) !== '/' ? u.slice(1) : u; };
  var getJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); }); };

  var ICON = {
    cal: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>',
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    chev: '<svg class="jg-filter-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    left: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
  };

  /* ---------- datas ---------- */
  function parts(g) { var p = String(g.data).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function kickoff(g) { return new Date(g.data + 'T' + (g.hora || '12:00') + ':00-03:00'); }
  function fmtDate(g) { var d = parts(g); return WEEK[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH[d.getMonth()]; }
  function fmtLong(g) { var d = parts(g); return FULL_WEEK[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTH[d.getMonth()]; }
  function fmtTime(g) { return g.hora ? g.hora.replace(':', 'h') : 'A definir'; }
  function countdown(target) {
    var min = Math.max(0, Math.floor((target.getTime() - Date.now()) / 60000));
    var d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
    if (d > 0) return 'Faltam ' + d + (d === 1 ? ' dia' : ' dias') + ' e ' + h + ' h';
    if (h > 0) return 'Faltam ' + h + ' h e ' + m + ' min';
    return 'Faltam ' + m + ' min';
  }

  /* ---------- escudo (imagem; se falhar, as iniciais) ---------- */
  function crest(url, name, size) {
    var st = size ? ' style="--cs:' + size + 'px"' : '';
    var ini = String(name || '?').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').replace(/[^A-Za-zÀ-ÿ0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    if (!url) return '<span class="jx-crest is-ph"' + st + '>' + esc(ini) + '</span>';
    return '<span class="jx-crest"' + st + '><img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.parentNode.className+=\' is-ph\';this.parentNode.textContent=\'' + esc(ini) + '\'"></span>';
  }

  /* ---------- dados ---------- */
  var state = { status: 'loading', list: [], fallback: [] };
  var subs = [];
  var emit = function () { subs.forEach(function (f) { f(); }); };
  var timer = null;

  function norm(j) {
    var g = {};
    Object.keys(j).forEach(function (k) { g[k] = j[k]; });
    g.escudoCasa = fixUrl(g.escudoCasa);
    g.escudoFora = fixUrl(g.escudoFora);
    g.nossoCasa = g.casa === US;
    g.status = g.status || (g.golsCasa != null ? 'encerrado' : 'agendado');
    g.competicao = g.competicao || '';
    g.fase = g.fase || '';
    return g;
  }
  function findFallback(g, fb) {
    var i, f;
    for (i = 0; i < fb.length; i++) { f = fb[i]; if (f.id365 && g.id365 && f.id365 === g.id365) return f; }
    for (i = 0; i < fb.length; i++) {
      f = fb[i];
      if (f.data === g.data && teamKey(f.casa) === teamKey(g.casa) && teamKey(f.fora) === teamKey(g.fora)) return f;
    }
    return null;
  }
  function findIn(f, list) {
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.id365 && f.id365 && a.id365 === f.id365) return true;
      if (a.data === f.data && teamKey(a.casa) === teamKey(f.casa) && teamKey(a.fora) === teamKey(f.fora)) return true;
    }
    return false;
  }
  var EXTRAS = ['lances', 'escalacoes', 'arbitro', 'estatisticas', 'transmissao'];
  function merge(api, fb) {
    var base = api && api.length ? api.slice() : fb;
    if (api && api.length) { // jogos guardados que a API não devolveu (ex.: temporada 2026) continuam na lista
      fb.forEach(function (f) { if (!findIn(f, api)) base.push(f); });
    }
    return base.map(function (j) {
      var g = norm(j);
      var f = api && api.length ? findFallback(g, fb) : null;
      if (f) {
        EXTRAS.forEach(function (k) { if (f[k] != null && g[k] == null) g[k] = f[k]; });
        g.estadio = g.estadio || f.estadio || null;
        g.escudoCasa = g.escudoCasa || fixUrl(f.escudoCasa);
        g.escudoFora = g.escudoFora || fixUrl(f.escudoFora);
        g.fallbackKey = f.key;
      }
      return g;
    });
  }
  var played = function (g) { return g.status === 'encerrado'; };
  var live = function (g) { return g.status === 'ao_vivo'; };
  var stamp = function (g) { return g.data + (g.hora || ''); };
  function listPlayed() { return state.list.filter(played).sort(function (a, b) { return stamp(b).localeCompare(stamp(a)); }); }
  function listUpcoming() {
    return state.list.filter(function (g) { return !played(g); }).sort(function (a, b) {
      return live(a) ? -1 : live(b) ? 1 : stamp(a).localeCompare(stamp(b));
    });
  }
  function gameDay() {
    var hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date());
    return state.list.some(function (g) { return live(g) || (g.data === hoje && !played(g)); });
  }
  function load() {
    return Promise.all([
      getJson('api/jogos').then(function (d) { return d.jogos; }).catch(function () { return null; }),
      state.fallback.length ? Promise.resolve(state.fallback) : getJson('assets/jogos-2026.json').catch(function () { return []; })
    ]).then(function (r) {
      state.fallback = r[1];
      var list = merge(r[0], r[1]);
      state.list = list;
      state.status = list.length ? 'ready' : 'error';
      state.fromApi = !!(r[0] && r[0].length);
    }).then(function () {
      emit();
      clearTimeout(timer);
      if (subs.length) timer = setTimeout(load, gameDay() ? 60000 : 600000);
    });
  }
  function find(id) {
    id = String(id || '');
    return state.list.filter(function (g) { return g.key === id || String(g.id365) === id || g.fallbackKey === id; })[0] || null;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && subs.length) load(); });

  window.FFC = {
    US: US, state: state, load: load, find: find, played: listPlayed, upcoming: listUpcoming, isPlayed: played, isLive: live,
    subscribe: function (f) { subs.push(f); }, esc: esc, slug: slug, teamKey: teamKey, crest: crest, ICON: ICON,
    fmtDate: fmtDate, fmtLong: fmtLong, fmtTime: fmtTime, kickoff: kickoff, countdown: countdown, MONTH: MONTH,
    label: function (g) { return [g.competicao, g.fase].filter(Boolean).join(', '); },
    href: function (g) { return 'jogo.html?id=' + encodeURIComponent(g.key); }
  };

  /* ================= lista (jogos.html) ================= */
  var root = document.getElementById('jx-root');
  if (!root || !root.hasAttribute('data-lista')) return; // a lista só roda em jogos.html

  var filter = 'todos';
  var year = new URLSearchParams(location.search).get('ano');
  var pages = { p: 1, e: 1 };
  var phone = window.matchMedia('(max-width: 599px)');
  var perPage = function () { return phone.matches ? 5 : 12; };

  function years() {
    var set = {};
    state.list.forEach(function (g) { set[g.data.slice(0, 4)] = 1; });
    return Object.keys(set).sort().reverse();
  }
  function menu(id, value, options, counts) {
    var cur = options.filter(function (o) { return o[0] === value; })[0] || options[0];
    return '<div class="jg-filter" data-menu="' + id + '"><button type="button" class="jg-filter-btn" aria-expanded="false" aria-label="' + (id === 'year' ? 'Escolher a temporada' : 'Filtrar jogos') + '">' +
      esc(cur[1]) + (counts ? '<span class="jg-n">' + counts[cur[0]] + '</span>' : '') + ICON.chev + '</button>' +
      '<div class="jg-filter-drop"><ul>' + options.filter(function (o) { return o[0] !== cur[0]; }).map(function (o) {
        return '<li><button type="button" tabindex="-1" data-menu-id="' + id + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + (counts ? '<span class="jg-n">' + counts[o[0]] + '</span>' : '') + '</button></li>';
      }).join('') + '</ul></div></div>';
  }
  function side(team, crestUrl, score, isHome, lost) {
    return '<div class="jg-team' + (team === US ? ' is-us' : '') + (lost ? ' is-lost' : '') + '">' + crest(crestUrl, team, 26) +
      '<span class="jg-name">' + esc(team) + '</span>' + (score != null ? '<b class="jg-score">' + score + '</b>' : '') + '</div>';
  }
  function card(g) {
    var fim = played(g), vivo = live(g), fora = g.status === 'adiado' || g.status === 'cancelado';
    var temPlacar = (fim || vivo) && g.golsCasa != null && g.golsFora != null;
    var chip = vivo ? '<span class="jg-chip is-alert">' + (g.intervalo ? 'Intervalo' : 'Ao vivo · ' + (g.minuto || 0) + "'") + '</span>'
      : fora ? '<span class="jg-chip is-alert">' + (g.status === 'adiado' ? 'Adiado' : 'Cancelado') + '</span>'
      : '<span class="jg-chip ' + (fim ? 'is-end' : 'is-next') + '">' + (fim ? 'Encerrado' : 'Agendado') + '</span>';
    var lostH = fim && g.golsCasa < g.golsFora, lostA = fim && g.golsFora < g.golsCasa;
    return '<li class="jg-card"><a class="jg-link" href="' + esc(window.FFC.href(g)) + '" aria-label="' + esc(g.casa + ' x ' + g.fora + ', ' + window.FFC.label(g)) + '"></a>' +
      '<div class="jg-head"><span>' + esc(window.FFC.label(g)) + '</span>' + chip + '</div>' +
      '<div class="jg-body"><div class="jg-teams">' + side(g.casa, g.escudoCasa, temPlacar ? g.golsCasa : null, true, lostH) + side(g.fora, g.escudoFora, temPlacar ? g.golsFora : null, false, lostA) + '</div>' +
      (!temPlacar ? '<b class="jg-time">' + (fora ? 'A definir' : esc(fmtTime(g))) + '</b>' : '') + '</div>' +
      '<div class="jg-foot"><span>' + ICON.cal + esc(fmtDate(g)) + (fim ? ' · ' + esc(fmtTime(g)) : '') + '</span>' + (g.estadio ? '<span>' + ICON.pin + esc(g.estadio) + '</span>' : '') + '</div></li>';
  }
  function featured(g) {
    var vivo = live(g);
    var sd = function (t, u) { return '<div class="jg-feat-side' + (t === US ? ' is-us' : '') + '">' + crest(u, t, 64) + '<b>' + esc(t) + '</b></div>'; };
    var placar = vivo && g.golsCasa != null ? g.golsCasa + ' - ' + g.golsFora : esc(fmtTime(g));
    return '<section class="jg-feat" aria-label="Próximo jogo"><a class="jg-link" href="' + esc(window.FFC.href(g)) + '" aria-label="Ver o jogo ' + esc(g.casa + ' x ' + g.fora) + '"></a>' +
      '<div class="jg-feat-top"><span class="jg-feat-comp"><i></i><b>' + esc(g.competicao) + '</b>' + (g.fase ? '<span> · ' + esc(g.fase) + '</span>' : '') + '</span>' +
      (vivo ? '<span class="jx-live"><i></i>Ao vivo · ' + (g.intervalo ? 'Intervalo' : (g.minuto || 0) + "'") + '</span>' : '<span>' + esc(countdown(kickoff(g))) + '</span>') + '</div>' +
      '<div class="jg-feat-board">' + sd(g.casa, g.escudoCasa) + '<div class="jg-feat-time"><b>' + placar + '</b><span>' + (g.nossoCasa ? 'Em casa' : 'Fora') + '</span></div>' + sd(g.fora, g.escudoFora) + '</div>' +
      '<p class="jg-feat-foot"><span>' + ICON.cal + esc(fmtDate(g)) + ' · ' + esc(fmtTime(g)) + '</span>' + (g.estadio ? '<i></i><span>' + ICON.pin + esc(g.estadio) + '</span>' : '') + '</p></section>';
  }
  function group(key, title, games) {
    if (!games.length) return '';
    var per = perPage(), total = Math.ceil(games.length / per), page = Math.min(pages[key], total);
    var view = games.slice((page - 1) * per, page * per);
    var pager = '';
    if (total > 1) {
      pager = '<nav class="jg-pager" aria-label="Páginas de ' + esc(title.toLowerCase()) + '"><button type="button" data-g="' + key + '" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + ' aria-label="Página anterior">' + ICON.left + '</button>';
      for (var p = 1; p <= total; p++) pager += '<button type="button" data-g="' + key + '" data-page="' + p + '"' + (p === page ? ' class="is-current" aria-current="page"' : '') + '>' + p + '</button>';
      pager += '<button type="button" data-g="' + key + '" data-page="' + (page + 1) + '"' + (page === total ? ' disabled' : '') + ' aria-label="Próxima página">' + ICON.right + '</button></nav>';
    }
    return '<section class="jg-group" id="jg-' + key + '"><h2>' + esc(title) + '</h2><ul class="jg-grid">' + view.map(card).join('') + '</ul>' + pager + '</section>';
  }
  function render() {
    if (root.querySelector('.jg-filter.is-open')) return; // não fecha o menu na atualização automática
    if (state.status === 'loading') { root.innerHTML = '<p class="jx-note">Carregando os jogos…</p>'; return; }
    var ys = years();
    if (!year || ys.indexOf(year) < 0) year = ys[0];
    var inYear = function (g) { return g.data.slice(0, 4) === year; };
    var up = listUpcoming().filter(inYear), done = listPlayed().filter(inYear);
    var feat = up[0], next = up.slice(1);
    var count = { todos: next.length + done.length, proximos: next.length, encerrados: done.length };
    var empty = !feat && !next.length && !done.length;
    var opts = [['todos', 'Todos'], ['proximos', 'Próximos'], ['encerrados', 'Encerrados']];
    var prev = ys.filter(function (y) { return y < year; })[0];
    root.innerHTML = '<div class="jg">' + (feat ? featured(feat) : '') +
      '<div class="jg-tools">' + menu('year', year, ys.map(function (y) { return [y, y]; })) + (empty ? '' : menu('filter', filter, opts, count)) + '</div>' +
      (empty ? '<p class="jx-note">Os jogos de ' + esc(year) + ' aparecem aqui assim que forem marcados.' + (prev ? ' Os da temporada anterior estão em <button type="button" class="jx-link" data-v="' + prev + '" data-menu-id="year">' + prev + '</button>.' : '') + '</p>' : '') +
      (!empty && filter !== 'encerrados' ? group('p', 'Próximos', next) : '') +
      (!empty && filter !== 'proximos' ? group('e', 'Encerrados', done) : '') + '</div>';
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('jg-filter-btn')) {
      var box = t.parentNode, open = !box.classList.contains('is-open');
      root.querySelectorAll('.jg-filter.is-open').forEach(function (b) { b.classList.remove('is-open'); b.querySelector('.jg-filter-btn').setAttribute('aria-expanded', 'false'); });
      if (open) { box.classList.add('is-open'); t.setAttribute('aria-expanded', 'true'); box.querySelectorAll('.jg-filter-drop button').forEach(function (b) { b.tabIndex = 0; }); }
      return;
    }
    if (t.dataset.menuId) {
      if (t.dataset.menuId === 'year') year = t.dataset.v; else filter = t.dataset.v;
      pages = { p: 1, e: 1 };
      render();
      return;
    }
    if (t.dataset.page && !t.disabled) {
      pages[t.dataset.g] = Number(t.dataset.page);
      render();
      var el = document.getElementById('jg-' + t.dataset.g);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' });
    }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.jg-filter')) return;
    root.querySelectorAll('.jg-filter.is-open').forEach(function (b) { b.classList.remove('is-open'); b.querySelector('.jg-filter-btn').setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') root.querySelectorAll('.jg-filter.is-open').forEach(function (b) { b.classList.remove('is-open'); });
  });
  if (phone.addEventListener) phone.addEventListener('change', render);

  window.FFC.subscribe(render);
  render();
  setInterval(function () { if (!document.hidden) render(); }, 30000); // contagem regressiva do próximo jogo
  load();
})();
