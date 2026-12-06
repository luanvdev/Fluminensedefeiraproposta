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
      var par = function (x) { return [teamKey(x.casa), teamKey(x.fora)].sort().join(); };
      if (a.data === f.data && par(a) === par(f)) return true; // mesmo dia e mesmos times (mando pode vir trocado)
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
        if (f.competicao) g.competicao = f.competicao;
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
  var comPrazo = function (p, ms) {
    return new Promise(function (ok, no) {
      var t = setTimeout(function () { no(new Error('tempo')); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); });
    });
  };
  function load() {
    var primeira = state.status === 'loading', pronto = false;
    var fbP = state.fallback.length ? Promise.resolve(state.fallback) : getJson('assets/jogos-2026.json').catch(function () { return []; });
    var apiP = comPrazo(getJson('api/jogos'), 12000).then(function (d) {
      try { localStorage.setItem('ffc-jogos', JSON.stringify(d.jogos || [])); } catch (e) {}
      return d.jogos;
    }).catch(function () {
      try { var c = JSON.parse(localStorage.getItem('ffc-jogos') || 'null'); return c && c.length ? c : null; } catch (e) { return null; }
    });
    if (primeira) { // mostra já os jogos guardados; a lista do 365 entra por cima quando chegar
      fbP.then(function (fb) {
        if (pronto || !fb.length) return;
        state.fallback = fb; state.list = merge(null, fb); state.status = 'ready'; state.offline = false; emit();
      });
    }
    return Promise.all([apiP, fbP]).then(function (r) {
      pronto = true;
      state.fallback = r[1];
      var list = merge(r[0], r[1]);
      state.list = list;
      state.status = list.length ? 'ready' : 'error';
      state.fromApi = !!(r[0] && r[0].length);
      state.offline = !state.fromApi;
    }).then(function () {
      emit();
      clearTimeout(timer);
      if (subs.length) timer = setTimeout(load, state.offline ? 20000 : gameDay() ? 60000 : 600000);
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
    result: function (g) {
      if (g.status !== 'encerrado' || g.golsCasa == null || g.golsFora == null || (g.casa !== US && g.fora !== US)) return '';
      var a = g.casa === US ? g.golsCasa : g.golsFora, b = g.casa === US ? g.golsFora : g.golsCasa;
      return a > b ? 'V' : a < b ? 'D' : 'E';
    },
    label: function (g) { return [g.competicao, g.fase].filter(Boolean).join(', '); },
    href: function (g) { return 'jogo.html?id=' + encodeURIComponent(g.key); }
  };

  /* ================= lista (jogos.html) ================= */
  var root = document.getElementById('jx-root');
  if (!root || !root.hasAttribute('data-lista')) return; // a lista só roda em jogos.html

  var MONTH_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  var RES_TXT = { V: 'Vitória', E: 'Empate', D: 'Derrota' };
  var filter = 'todos';
  var year = new URLSearchParams(location.search).get('ano');
  var shown = { p: 1, e: 1 };
  var phone = window.matchMedia('(max-width: 599px)');
  var chunk = function () { return phone.matches ? 6 : 10; };

  function years() {
    var set = {};
    state.list.forEach(function (g) { set[g.data.slice(0, 4)] = 1; });
    return Object.keys(set).sort().reverse();
  }
  function pills(id, value, options, counts, label) {
    return '<div class="jp" role="group" aria-label="' + label + '">' + options.map(function (o) {
      var on = o[0] === value;
      return '<button type="button" class="jp-btn' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-menu-id="' + id + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) +
        (counts ? '<span>' + counts[o[0]] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function row(g) {
    var fim = played(g), vivo = live(g), fora = g.status === 'adiado' || g.status === 'cancelado';
    var tem = (fim || vivo) && g.golsCasa != null && g.golsFora != null;
    var r = window.FFC.result(g), d = parts(g);
    var mid = tem ? '<b class="jr-mid is-score"><em>' + g.golsCasa + '</em><i>×</i><em>' + g.golsFora + '</em></b>'
      : '<b class="jr-mid">' + (fora ? '—' : esc(fmtTime(g))) + '</b>';
    var tag = vivo ? '<span class="jr-tag is-live"><i></i>' + (g.intervalo ? 'Intervalo' : 'Ao vivo · ' + (g.minuto || 0) + "'") + '</span>'
      : fora ? '<span class="jr-tag is-alert">' + (g.status === 'adiado' ? 'Adiado' : 'Cancelado') + '</span>'
      : r ? '<span class="jr-tag is-' + r + '">' + RES_TXT[r] + '</span>'
      : fim ? '<span class="jr-tag">Encerrado</span>' : '<span class="jr-tag is-next">Agendado</span>';
    var team = function (name, url, cls) {
      return '<span class="jr-t ' + cls + (name === US ? ' is-us' : '') + '">' + crest(url, name, 30) + '<span class="jr-n">' + esc(name) + '</span></span>';
    };
    return '<li class="jr' + (r ? ' is-' + r : '') + (vivo ? ' is-live' : '') + '"><a class="jg-link" href="' + esc(window.FFC.href(g)) + '" aria-label="' + esc(g.casa + ' x ' + g.fora + ', ' + window.FFC.label(g)) + '"></a>' +
      '<div class="jr-date"><small>' + WEEK[d.getDay()] + '</small><b>' + d.getDate() + '</b><span>' + MONTH[d.getMonth()] + '</span></div>' +
      '<div class="jr-match">' + team(g.casa, g.escudoCasa, 'jr-h') + mid + team(g.fora, g.escudoFora, 'jr-a') + '</div>' +
      '<div class="jr-meta"><span class="jr-comp">' + esc(window.FFC.label(g) || 'Jogo') + '</span>' + tag +
      (g.estadio ? '<span class="jr-where">' + ICON.pin + esc(g.estadio) + '</span>' : '') + '</div></li>';
  }
  function featured(g) {
    var vivo = live(g), t = kickoff(g);
    var min = Math.max(0, Math.floor((t.getTime() - Date.now()) / 60000));
    var dd = Math.floor(min / 1440), hh = Math.floor((min % 1440) / 60), mm = min % 60;
    var box = function (n, l) { return '<span class="jt-box"><b>' + String(n).padStart(2, '0') + '</b><small>' + l + '</small></span>'; };
    var side = function (name, url) { return '<div class="jt-side' + (name === US ? ' is-us' : '') + '">' + crest(url, name, 76) + '<b>' + esc(name) + '</b></div>'; };
    var centro = vivo && g.golsCasa != null ? '<b class="jt-time">' + g.golsCasa + ' <i>×</i> ' + g.golsFora + '</b>' : '<b class="jt-time">' + esc(fmtTime(g)) + '</b>';
    return '<section class="jt" aria-label="Próximo jogo"><a class="jg-link" href="' + esc(window.FFC.href(g)) + '" aria-label="Ver o jogo ' + esc(g.casa + ' x ' + g.fora) + '"></a>' +
      '<p class="jt-kicker"><span>' + (vivo ? 'Acontecendo agora' : 'Próximo jogo') + '</span><i></i><span>' + esc(window.FFC.label(g)) + '</span></p>' +
      '<div class="jt-board">' + side(g.casa, g.escudoCasa) + '<div class="jt-mid">' + centro + '<span>' + esc(fmtDate(g)) + '</span><em>' + (g.nossoCasa ? 'Em casa' : 'Fora de casa') + '</em></div>' + side(g.fora, g.escudoFora) + '</div>' +
      '<div class="jt-foot">' + (vivo ? '<span class="jx-live"><i></i>Ao vivo · ' + (g.intervalo ? 'Intervalo' : (g.minuto || 0) + "'") + '</span>'
        : '<div class="jt-count" aria-label="' + esc(countdown(t)) + '">' + box(dd, 'dias') + box(hh, 'horas') + box(mm, 'min') + '</div>') +
      (g.estadio ? '<span class="jt-where">' + ICON.pin + esc(g.estadio) + '</span>' : '') + '</div></section>';
  }
  function section(key, title, games) {
    if (!games.length) return '';
    var n = Math.min(games.length, shown[key] * chunk()), out = '', last = '';
    games.slice(0, n).forEach(function (g) {
      var d = parts(g), m = MONTH_FULL[d.getMonth()] + ' de ' + d.getFullYear();
      if (m !== last) { if (last) out += '</ul>'; out += '<h3 class="jr-month">' + m + '</h3><ul class="jr-list">'; last = m; }
      out += row(g);
    });
    out += '</ul>';
    var more = n < games.length ? '<button type="button" class="jr-more" data-more="' + key + '">Mostrar mais ' + Math.min(chunk(), games.length - n) + ' jogos</button>' : '';
    return '<section class="jg-group" id="jg-' + key + '"><div class="jr-sec"><h2>' + esc(title) + '</h2><span>' + games.length + (games.length === 1 ? ' jogo' : ' jogos') + '</span></div>' + out + more + '</section>';
  }
  function render() {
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
    root.innerHTML = '<div class="jg">' +
      (state.offline ? '<p class="jx-warn">Não foi possível atualizar o calendário agora. Mostrando os jogos que estão salvos; tente de novo em instantes.</p>' : '') +
      (feat ? featured(feat) : '') +
      '<div class="jg-tools">' + pills('year', year, ys.map(function (y) { return [y, y]; }), null, 'Temporada') + (empty ? '' : pills('filter', filter, opts, count, 'Filtrar jogos')) + '</div>' +
      (empty ? '<p class="jx-note">Os jogos de ' + esc(year) + ' aparecem aqui assim que forem marcados.' + (prev ? ' Os da temporada anterior estão em <button type="button" class="jx-link" data-v="' + prev + '" data-menu-id="year">' + prev + '</button>.' : '') + '</p>' : '') +
      (!empty && filter !== 'encerrados' ? section('p', 'Próximos', next) : '') +
      (!empty && filter !== 'proximos' ? section('e', 'Encerrados', done) : '') + '</div>';
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.menuId) {
      if (t.dataset.menuId === 'year') year = t.dataset.v; else filter = t.dataset.v;
      shown = { p: 1, e: 1 };
      render();
      return;
    }
    if (t.dataset.more) { shown[t.dataset.more]++; render(); }
  });
  if (phone.addEventListener) phone.addEventListener('change', render);

  window.FFC.subscribe(render);
  render();
  setInterval(function () { if (!document.hidden) render(); }, 30000); // contagem regressiva do próximo jogo
  load();
})();
