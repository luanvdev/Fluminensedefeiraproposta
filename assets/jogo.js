/* Página de um jogo do Fluminense de Feira (jogo.html?id=<chave do jogo>) — cópia da central de jogo da Central do FFC.
   Precisa do assets/jogos.js (dados). Abas: Resumo, Estatísticas, Escalações, Confrontos (antes do jogo: Prévia e Confrontos).
   Detalhes (lances, escalações, estatísticas): o que estiver guardado em assets/jogos-2026.json e/ou o que vier de /api/jogo?id=. */
(function () {
  'use strict';
  var F = window.FFC, root = document.getElementById('jx-root');
  if (!F || !root) return;
  var US = F.US, esc = F.esc, crest = F.crest, ICON = F.ICON;
  var id = new URLSearchParams(location.search).get('id');
  var apiCache = {}, tab = null, barraOn = false;

  /* ---------- ícones ---------- */
  var I = {
    bola: '<svg class="ev-ico ev-ball" width="16" height="16" viewBox="1 2 20 20" aria-hidden="true"><circle cx="11" cy="12" r="9.6" fill="#fff"/><g clip-path="url(#jx-ball)" fill="#1B1E27"><path d="M10 9.2l3.6 2.6-1.4 4.3H7.8L6.4 11.8z"/><circle cx="11.6" cy="1.6" r="3.3"/><circle cx="20.4" cy="9.6" r="3.3"/><circle cx="17.4" cy="20.6" r="3.3"/><circle cx="4.6" cy="20.6" r="3.3"/><circle cx="1.4" cy="9.4" r="3.3"/></g><circle cx="11" cy="12" r="9.6" fill="none" stroke="#1B1E27" stroke-width="1.2"/></svg>',
    rede: '<svg class="ev-ico ev-goal" width="22" height="20" viewBox="11 12 38 34" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12.9 31V13.9h33.2V31" stroke-width="1.8"/><circle cx="29.5" cy="31.5" r="12" stroke-width="2"/><path d="M29.50 27.30L33.49 30.20L31.97 34.90L27.03 34.90L25.51 30.20ZM29.50 27.30L29.50 23.70M29.50 23.70L24.62 20.54M29.50 23.70L34.38 20.54M33.49 30.20L36.92 29.09M36.92 29.09L38.42 23.47M36.92 29.09L41.43 32.75M31.97 34.90L34.08 37.81M34.08 37.81L39.89 37.50M34.08 37.81L31.99 43.24M27.03 34.90L24.92 37.81M24.92 37.81L27.01 43.24M24.92 37.81L19.11 37.50M25.51 30.20L22.08 29.09M22.08 29.09L17.57 32.75M22.08 29.09L20.58 23.47" stroke-width="1.6"/></svg>',
    perdido: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F43F5E" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>',
    sub: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v14M3 14l4 4 4-4" stroke="#F43F5E"/><path d="M17 20V6M13 10l4-4 4 4" stroke="#10A65C"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    apito: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="14" r="6"/><path d="M13 10 21 6v4l-6 2"/></svg>',
    tv: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/></svg>',
    defs: '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="jx-ball"><circle cx="11" cy="12" r="9.6"/></clipPath></defs></svg>'
  };
  var cartao = function (t) {
    return t === 'second-yellow'
      ? '<span class="ev-ico ev-card2" aria-hidden="true"><i class="ev-card"></i><i class="ev-card is-red"></i></span>'
      : '<i class="ev-ico ev-card' + (t === 'red' ? ' is-red' : '') + '" aria-hidden="true"></i>';
  };
  var CARTAO = { yellow: 'Cartão amarelo', red: 'Cartão vermelho', 'second-yellow': 'Segundo amarelo, expulso' };

  var at = function (i) { return i.min + (i.plus || 0) / 100; };
  var minText = function (i) { return i.min + (i.plus ? '+' + i.plus : ''); };
  var has = function (v) { return v != null && !(Array.isArray(v) && !v.length); };

  /* ---------- detalhes: o guardado e o da API (o guardado vence nos jogos encerrados; ao vivo, a API) ---------- */
  function detail(g) {
    var api = apiCache[g.id365] || {}, d = {}, aoVivo = F.isLive(g);
    ['lances', 'escalacoes', 'estatisticas', 'arbitro', 'transmissao', 'estadio'].forEach(function (k) {
      var a = api[k], b = g[k];
      d[k] = aoVivo ? (has(a) ? a : has(b) ? b : null) : (has(b) ? b : has(a) ? a : null);
    });
    return d;
  }
  function fetchApi(g) {
    if (!g || !g.id365) return;
    fetch('api/jogo?id=' + g.id365).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j) { apiCache[g.id365] = j; draw(); }
    }).catch(function () {});
  }

  /* ---------- confrontos de ida e volta ---------- */
  function otherLeg(g) {
    var m = /^(.*)\((ida|volta)\)\s*$/.exec(g.fase || '');
    if (!m) return null;
    var alvo = m[1].trim() + ' (' + (m[2] === 'ida' ? 'volta' : 'ida') + ')';
    var par = [F.teamKey(g.casa), F.teamKey(g.fora)].sort().join();
    return F.state.list.filter(function (x) {
      return x.fase === alvo && x.competicao === g.competicao && [F.teamKey(x.casa), F.teamKey(x.fora)].sort().join() === par;
    })[0] || null;
  }
  function resultado(x) { // do ponto de vista do Fluminense
    var a = x.casa === US ? x.golsCasa : x.golsFora, b = x.casa === US ? x.golsFora : x.golsCasa;
    return a > b ? 'V' : a < b ? 'D' : 'E';
  }
  var RES = { V: 'Vitória', E: 'Empate', D: 'Derrota' };

  /* ---------- desenho ---------- */
  function draw() {
    var g = F.find(id);
    if (F.state.status === 'loading') { root.innerHTML = '<p class="jx-note">Carregando o jogo…</p>'; return; }
    if (!g) {
      root.innerHTML = '<div class="jx-empty"><h1>Jogo não encontrado</h1><p>Esse jogo não está no nosso calendário. <a href="jogos.html">Ver todos os jogos</a></p></div>';
      return;
    }
    var D = detail(g);
    var vivo = F.isLive(g), fim = F.isPlayed(g);
    var fora = g.status === 'adiado' || g.status === 'cancelado';
    var jogou = (fim || vivo) && g.golsCasa != null && g.golsFora != null && !fora;
    var sigla = function (l) { return l === 'home' ? g.casa : g.fora; };
    var urlDe = function (l) { return l === 'home' ? g.escudoCasa : g.escudoFora; };
    var usHome = g.casa === US;

    var eventos = (D.lances || []).slice().sort(function (a, b) { return at(a) - at(b); });
    var teveProrrog = eventos.some(function (e) { return e.min >= 91; });
    var perna = (/\((ida|volta)\)\s*$/.exec(g.fase || '') || [])[1];
    var ida = perna === 'volta' ? otherLeg(g) : null;
    var agregado = null;
    if (ida && F.isPlayed(ida) && jogou) {
      agregado = F.teamKey(ida.casa) === F.teamKey(g.fora) ? [g.golsCasa + ida.golsFora, g.golsFora + ida.golsCasa] : [g.golsCasa + ida.golsCasa, g.golsFora + ida.golsFora];
    }

    var horas = (F.kickoff(g).getTime() - Date.now()) / 36e5;
    var statusTxt = fora ? (g.status === 'adiado' ? 'Adiado' : 'Cancelado')
      : fim ? (teveProrrog ? 'Encerrado após prorrogação' : 'Encerrado')
      : horas < 0 ? 'Aguardando resultado' : horas < 24 ? 'Hoje' : 'Em ' + Math.ceil(horas / 24) + ' dias';
    var minuto = g.minuto || 0;
    var relogio = g.intervalo
      ? '<span class="mh-live"><span class="jx-sr">Ao vivo, </span>Intervalo</span>'
      : '<span class="mh-live"><span class="jx-sr">Ao vivo, </span>' + (minuto > 45 ? '2º tempo' : '1º tempo') + ' - ' + minuto + '<i aria-hidden="true">\'</i></span>';

    var abas = jogou
      ? [['resumo', 'Resumo'], ['estatisticas', 'Estatísticas'], ['escalacoes', 'Escalações'], ['confrontos', 'Confrontos']]
      : [['previa', 'Prévia'], ['confrontos', 'Confrontos']];
    var h = location.hash.slice(1);
    var atual = tab && abas.some(function (a) { return a[0] === tab; }) ? tab : abas.some(function (a) { return a[0] === h; }) ? h : abas[0][0];

    var vazio = function (t) { return '<section class="jx-card jx-empty"><p>' + t + '</p></section>'; };

    /* --- Resumo --- */
    function resumo() {
      if (!eventos.length && !vivo) return vazio('Os lances desta partida ainda não foram publicados.');
      var m = 0, v = 0;
      var lista = eventos.map(function (e) {
        if (e.type === 'goal') { if (e.side === 'home') m++; else v++; }
        return { e: e, pm: m, pv: v };
      });
      var tempos = [
        { nome: '1º tempo', ev: lista.filter(function (x) { return at(x.e) < 46; }), so: false },
        { nome: '2º tempo', ev: lista.filter(function (x) { return at(x.e) >= 46 && at(x.e) < 91; }), so: false },
        { nome: '1º tempo da prorrogação', ev: lista.filter(function (x) { return at(x.e) >= 91 && at(x.e) < 106; }), so: true },
        { nome: '2º tempo da prorrogação', ev: lista.filter(function (x) { return at(x.e) >= 106; }), so: true }
      ].filter(function (t, i) { return !(vivo && i === 1 && minuto <= 45) && !(t.so && !teveProrrog); });
      var ultimo = '0 - 0';
      var linha = function (x) {
        var e = x.e, lv = e.side === 'home' ? 'm' : 'v', ico = '', pill = '', txt = '';
        if (e.type === 'goal') {
          pill = '<span class="inc-pill' + (e.note === 'contra' ? ' is-contra' : '') + '">' + I.rede + '<span class="inc-ps">' + x.pm + '<i>-</i>' + x.pv + '</span></span>';
          var ex = e.note === 'pênalti' ? 'pênalti' : e.note === 'contra' ? 'gol contra' : e.other ? esc(e.other) : '';
          txt = '<b>' + esc(e.player) + '</b>' + (ex ? '<span>(' + ex + ')</span>' : '');
        } else if (e.type === 'pen-miss') {
          ico = I.perdido; txt = '<b>' + esc(e.player) + '</b><span class="is-erro">(pênalti perdido' + (e.note ? ' · ' + esc(e.note) : '') + ')</span>';
        } else if (e.type === 'var') {
          ico = '<span class="ev-var" aria-hidden="true">VAR</span>'; txt = '<b class="is-anulado">' + esc(e.player) + '</b><span>(gol anulado pelo VAR)</span>';
        } else if (e.type === 'sub') {
          ico = I.sub; txt = '<b>' + esc(e.player) + '</b><span>' + esc(e.other || '') + (e.note === 'lesão' ? '<i class="is-erro"> (lesão)</i>' : '') + '</span>';
        } else {
          ico = cartao(e.type); txt = '<b>' + esc(e.player) + '</b>' + (e.staff ? '<span>(' + esc(e.staff) + ')</span>' : e.note ? '<span>(' + esc(e.note) + ')</span>' : '');
        }
        var rot = e.type === 'goal' ? 'Gol de ' + e.player + ', placar ' + x.pm + ' a ' + x.pv : CARTAO[e.type] || e.type;
        return '<li class="inc inc-' + lv + '"><span class="jx-sr">' + minText(e) + ' minutos, ' + esc(sigla(e.side)) + ': ' + esc(rot) + '</span>' +
          '<span class="inc-min" aria-hidden="true">' + minText(e) + '\'</span>' + (ico ? '<span class="inc-ico" aria-hidden="true">' + ico + '</span>' : '') +
          (pill ? '<span aria-hidden="true">' + pill + '</span>' : '') + '<span class="inc-txt" aria-hidden="true">' + txt + '</span></li>';
      };
      var blocos = tempos.map(function (t) {
        var gols = t.ev.filter(function (x) { return x.e.type === 'goal'; });
        if (gols.length) ultimo = gols[gols.length - 1].pm + ' - ' + gols[gols.length - 1].pv;
        return '<li class="inc-period"><span>' + t.nome + '</span><b>' + ultimo + '</b></li>' +
          (t.ev.length ? t.ev.map(linha).join('') : !vivo ? '<li class="inc inc-none">Sem lances</li>' : '');
      });
      return '<section class="jx-card"><h2 class="jx-sr">Lance a lance</h2><ol class="inc-list">' + blocos.join('') + '</ol></section>';
    }

    /* --- Estatísticas --- */
    var ESTAT = [
      ['Visão geral', [['Posse de bola', '%'], ['Total de finalizações'], ['Finalizações no alvo'], ['Finalizações para fora'], ['Finalizações bloqueadas'], ['Escanteios'], ['Defesas do goleiro']]],
      ['Bola parada', [['Tiros livres'], ['Tiros de meta'], ['Laterais']]],
      ['Passes', [['Passes'], ['Passes certos'], ['Precisão dos passes', '%']]],
      ['Defesa e disciplina', [['Desarmes'], ['Faltas cometidas'], ['Impedimentos'], ['Cartões amarelos'], ['Cartões vermelhos']]]
    ];
    function estatisticas() {
      var S = {};
      (D.estatisticas || []).forEach(function (r) { S[r[0]] = [r[1], r[2]]; });
      if (S['Passes'] && S['Passes certos']) {
        var p = S['Passes'], c = S['Passes certos'];
        S['Precisão dos passes'] = [p[0] ? Math.round(c[0] / p[0] * 100) : 0, p[1] ? Math.round(c[1] / p[1] * 100) : 0];
      }
      if (eventos.length) { // cartões contados pelos lances (o segundo amarelo conta como amarelo e vermelho)
        var n = function (t, l) { return eventos.filter(function (e) { return e.type === t && e.side === l && !e.staff; }).length; };
        S['Cartões amarelos'] = [n('yellow', 'home') + n('second-yellow', 'home'), n('yellow', 'away') + n('second-yellow', 'away')];
        var vm = [n('red', 'home') + n('second-yellow', 'home'), n('red', 'away') + n('second-yellow', 'away')];
        if (vm[0] + vm[1]) S['Cartões vermelhos'] = vm;
      }
      var grupos = ESTAT.map(function (gr) {
        return [gr[0], gr[1].filter(function (it) { return S[it[0]] && ((D.estatisticas || []).length || it[0].indexOf('Cart') !== 0); })];
      }).filter(function (gr) { return gr[1].length; });
      if (!(D.estatisticas || []).length || !grupos.length) return vazio('As estatísticas desta partida ainda não foram publicadas.');
      var html = '<section class="jx-card"><div class="st-teams">' + crest(g.escudoCasa, g.casa, 22) + '<b>' + esc(g.casa) + '</b><span class="st-gap"></span><b>' + esc(g.fora) + '</b>' + crest(g.escudoFora, g.fora, 22) + '</div>';
      grupos.forEach(function (gr) {
        html += '<h2 class="st-title">' + gr[0] + '</h2><ul class="st-list">';
        gr[1].forEach(function (it) {
          var v = S[it[0]], a = v[0], b = v[1], tot = a + b || 1;
          var f = function (x) { return it[1] === '%' ? x + '%' : x.toLocaleString('pt-BR'); };
          html += '<li><div class="st-head"><b class="' + (a >= b ? '' : 'is-less') + '">' + f(a) + '</b><span>' + it[0] + '</span><b class="' + (b >= a ? '' : 'is-less') + '">' + f(b) + '</b></div>' +
            '<div class="st-track" aria-hidden="true"><span class="st-half st-left"><i class="' + (usHome ? 'is-us' : 'is-rival') + '" style="width:' + (a / tot * 100) + '%"></i></span>' +
            '<span class="st-half"><i class="' + (usHome ? 'is-rival' : 'is-us') + '" style="width:' + (b / tot * 100) + '%"></i></span></div></li>';
        });
        html += '</ul>';
      });
      return html + '</section>';
    }

    /* --- Escalações --- */
    function selos(nome, l) {
      var meus = eventos.filter(function (e) { return e.side === l && !e.staff; });
      var ct = ['red', 'second-yellow', 'yellow'].map(function (t) { return meus.filter(function (e) { return e.type === t && e.player === nome; })[0]; }).filter(Boolean)[0];
      return {
        gl: meus.filter(function (e) { return e.type === 'goal' && e.player === nome && e.note !== 'contra'; }).length,
        ct: ct,
        saiu: meus.filter(function (e) { return e.type === 'sub' && e.other === nome; })[0],
        entrou: meus.filter(function (e) { return e.type === 'sub' && e.player === nome; })[0]
      };
    }
    function linhaJog(r, l, banco) {
      var s = selos(r[1], l);
      return '<li class="lj' + (banco && !s.entrou ? ' is-unused' : '') + '"><span class="lj-face">' + r[0] + '</span><span class="lj-nm"><span class="lj-top"><span>' + esc(r[1]) + '</span>' +
        ((s.gl > 0 || s.ct) ? '<span class="lj-facts">' + (s.gl > 0 ? I.bola + (s.gl > 1 ? '<b>' + s.gl + '</b>' : '') : '') + (s.ct ? cartao(s.ct.type) : '') + '</span>' : '') + '</span>' +
        (s.saiu ? '<span class="lj-sub">' + I.sub + 'saiu ' + minText(s.saiu) + '\'</span>' : '') +
        (s.entrou ? '<span class="lj-sub">' + I.sub + 'entrou ' + minText(s.entrou) + '\'</span>' : '') + '</span></li>';
    }
    function escalacoes(provavel) {
      var E = D.escalacoes;
      if (!E || !E.home || !E.away) return vazio('As escalações saem perto do início do jogo.');
      var col = function (l) {
        var reservas = (E[l].bench || []).slice().sort(function (a, b) { return Number(!!selos(b[1], l).entrou) - Number(!!selos(a[1], l).entrou); });
        return '<div class="lu-col"><h3>' + crest(urlDe(l), sigla(l), 20) + esc(sigla(l)) + (E[l].formation ? '<span class="lu-form">' + esc(E[l].formation) + '</span>' : '') + '</h3>' +
          '<p class="lu-sub">Titulares</p><ul>' + (E[l].xi || []).map(function (r) { return linhaJog(r, l, false); }).join('') + '</ul>' +
          (reservas.length ? '<p class="lu-sub">Reservas</p><ul>' + reservas.map(function (r) { return linhaJog(r, l, true); }).join('') + '</ul>' : '') +
          (E[l].coach ? '<p class="lu-coach"><span>Técnico</span><b>' + esc(E[l].coach) + '</b></p>' : '') + '</div>';
      };
      return '<section class="jx-card"><h2 class="jx-title">' + (provavel ? 'Prováveis titulares' : 'Escalações') + '</h2><div class="lu-cols">' + col('home') + col('away') + '</div></section>';
    }
    function previa() {
      if (fora) return vazio('Este jogo não vai acontecer na data marcada.');
      if (!D.escalacoes) return vazio('A prévia desta partida ainda não foi publicada.');
      return escalacoes(true);
    }

    /* --- Confrontos --- */
    function confrontos() {
      var a = F.teamKey(g.casa), b = F.teamKey(g.fora);
      var ant = F.state.list.filter(function (x) {
        var k = [F.teamKey(x.casa), F.teamKey(x.fora)];
        return x.key !== g.key && F.isPlayed(x) && x.golsCasa != null && k.indexOf(a) >= 0 && k.indexOf(b) >= 0;
      }).sort(function (x, y) { return (y.data + (y.hora || '')).localeCompare(x.data + (x.hora || '')); });
      if (!ant.length) return vazio('Não há confrontos anteriores entre os dois times nos nossos dados.');
      var vm = 0, em = 0, vv = 0;
      ant.forEach(function (x) {
        var xa = F.teamKey(x.casa) === a ? x.golsCasa : x.golsFora, xb = F.teamKey(x.casa) === a ? x.golsFora : x.golsCasa;
        if (xa > xb) vm++; else if (xa < xb) vv++; else em++;
      });
      var d2 = function (n) { return String(n).padStart(2, '0'); };
      var lista = ant.map(function (x) {
        var r = resultado(x), p = x.data.split('-');
        var ganhou = function (home) { return home ? x.golsCasa > x.golsFora : x.golsFora > x.golsCasa; };
        return '<li><a href="' + esc(F.href(x)) + '"><span class="h2h-when"><b>' + p[2] + '/' + p[1] + '/' + p[0].slice(2) + '</b><small>' + esc(x.competicao) + '</small></span>' +
          '<span class="h2h-home' + (ganhou(true) ? ' is-win' : '') + '"><em>' + esc(x.casa) + '</em>' + crest(x.escudoCasa, x.casa, 22) + '<b class="h2h-g">' + x.golsCasa + '</b></span>' +
          '<span class="h2h-score">' + x.golsCasa + ' - ' + x.golsFora + '</span>' +
          '<span class="h2h-away' + (ganhou(false) ? ' is-win' : '') + '">' + crest(x.escudoFora, x.fora, 22) + '<em>' + esc(x.fora) + '</em><b class="h2h-g">' + x.golsFora + '</b></span>' +
          (x.casa === US || x.fora === US ? '<i class="fb fb-' + r + '" title="' + RES[r] + '">' + r + '</i>' : '<i></i>') + '</a></li>';
      }).join('');
      return '<section class="jx-card"><h2 class="jx-title">Retrospecto</h2><div role="img" aria-label="' + vm + ' vitórias de ' + esc(g.casa) + ', ' + em + ' empates e ' + vv + ' vitórias de ' + esc(g.fora) + '">' +
        '<div class="rs-top"><span class="rs-team">' + crest(g.escudoCasa, g.casa, 28) + '<b>' + vm + '</b></span><span class="rs-draw"><b>' + em + '</b> ' + (em === 1 ? 'empate' : 'empates') + '</span><span class="rs-team"><b>' + vv + '</b>' + crest(g.escudoFora, g.fora, 28) + '</span></div>' +
        '<div class="rs-bar">' + (vm ? '<i class="w-m" style="flex:' + vm + '"></i>' : '') + (em ? '<i class="w-e" style="flex:' + em + '"></i>' : '') + (vv ? '<i class="w-v" style="flex:' + vv + '"></i>' : '') + '</div>' +
        '<div class="rs-names"><span>' + esc(g.casa) + '</span><span>' + esc(g.fora) + '</span></div></div></section>' +
        '<section class="jx-card"><h2 class="jx-title">Confrontos diretos</h2><ul class="h2h-list">' + lista + '</ul></section>';
    }

    var painel = atual === 'resumo' ? resumo() : atual === 'previa' ? previa() : atual === 'estatisticas' ? estatisticas() : atual === 'escalacoes' ? escalacoes(false) : confrontos();

    /* --- lateral --- */
    var info = [[I.pin, 'Estádio', D.estadio || g.estadio], [I.apito, 'Árbitro', D.arbitro], [I.tv, 'Transmissão', D.transmissao]];
    var forma = function (nome) {
      if (nome !== US) return null;
      var r = F.played().slice(0, 5).map(resultado).reverse();
      return r.length ? r : null;
    };
    var aside = '<section class="jx-card"><h2 class="jx-title">Informações</h2><ul class="info">' + info.map(function (r) {
      return '<li>' + r[0] + '<span>' + r[1] + '</span>' + (r[2] ? '<b>' + esc(r[2]) + '</b>' : '<b class="is-empty">Não informado</b>') + '</li>';
    }).join('') + '</ul></section>' +
      '<section class="jx-card"><h2 class="jx-title">Forma recente</h2><ul class="form-list">' + [g.casa, g.fora].map(function (t) {
        var f = forma(t), u = t === g.casa ? g.escudoCasa : g.escudoFora;
        return '<li>' + crest(u, t, 22) + '<b>' + esc(t) + '</b>' + (f ? '<span class="fm-badges">' + f.map(function (r) { return '<i class="fb fb-' + r + '" title="' + RES[r] + '">' + r + '</i>'; }).join('') + '</span>' : '<span class="fm-empty">Não informado</span>') + '</li>';
      }).join('') + '</ul></section>';

    /* --- cabeçalho --- */
    var lado = function (l) {
      return '<div class="mh-team"><span class="mh-crest">' + crest(urlDe(l), sigla(l)) + '</span><p class="mh-name' + (sigla(l) === US ? ' is-us' : '') + '">' + esc(sigla(l)) + '</p></div>';
    };
    var hora = fora ? 'A definir' : F.fmtTime(g);
    var placar = jogou
      ? '<p class="mh-score" aria-label="placar ' + g.golsCasa + ' a ' + g.golsFora + '"><span>' + g.golsCasa + '</span><i>-</i><span>' + g.golsFora + '</span></p>'
      : '<p class="mh-score is-time">' + esc(hora) + '</p>';
    var statusHtml = vivo ? relogio : '<span class="mh-status' + (fim ? '' : ' is-next') + (fora ? ' is-alert' : '') + '">' + statusTxt + '</span>';

    root.innerHTML = I.defs +
      '<div class="jx-barra' + (barraOn ? ' is-on' : '') + '" id="jx-barra" aria-hidden="true"><button type="button" tabindex="-1">' + crest(g.escudoCasa, g.casa, 30) + '<span class="jx-barra-mid">' +
      (jogou ? '<span class="jx-barra-sc">' + g.golsCasa + '<i>-</i>' + g.golsFora + '</span>' : '<span class="jx-barra-sc is-time">' + esc(hora) + '</span>') +
      (vivo ? '<span class="jx-barra-sub">' + (g.intervalo ? 'Intervalo' : minuto + "'") + '</span>' : '') + '</span>' + crest(g.escudoFora, g.fora, 30) + '</button></div>' +
      '<div class="jx-layout"><div class="jx-main"><section>' +
      '<div class="mh-crumb"><a class="mh-back" href="jogos.html" aria-label="Voltar para Jogos">' + ICON.left + '</a>' +
      '<span class="mh-comp"><i></i>' + esc(g.competicao || 'Jogo') + '</span>' + (g.fase ? '<span class="mh-sep" aria-hidden="true">›</span><span class="mh-phase">' + esc(g.fase) + '</span>' : '') +
      '<span class="mh-date">' + esc(F.fmtLong(g)) + ', ' + esc(hora) + '</span></div>' +
      '<div class="mh-board" id="jx-board">' + lado('home') + '<div class="mh-mid">' +
      (agregado ? '<span class="mh-agg">Agregado ' + agregado[0] + ' - ' + agregado[1] + '</span>' : '') + placar + statusHtml + '</div>' + lado('away') + '</div>' +
      (perna ? '<p class="mh-leg"><b>Jogo de ' + perna + '</b>' + '</p>' : '') +
      '<nav class="mh-tabs" role="tablist" aria-label="Partida">' + abas.map(function (a) {
        return '<button type="button" class="mh-tab" role="tab" id="tab-' + a[0] + '" aria-controls="painel" aria-selected="' + (a[0] === atual) + '" data-tab="' + a[0] + '">' + a[1] + '</button>';
      }).join('') + '</nav></section>' +
      '<div class="jx-panel" id="painel" role="tabpanel" aria-labelledby="tab-' + atual + '">' + painel + '</div></div>' +
      '<aside class="jx-aside">' + aside + '</aside></div>';
    document.title = g.casa + ' x ' + g.fora + ' | Fluminense de Feira';
  }

  /* ---------- eventos ---------- */
  root.addEventListener('click', function (e) {
    var t = e.target.closest('.mh-tab');
    if (t) { tab = t.dataset.tab; history.replaceState(null, '', '#' + tab); draw(); return; }
    if (e.target.closest('.jx-barra')) window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  root.addEventListener('keydown', function (e) {
    var t = e.target.closest('.mh-tab');
    if (!t || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    var tabs = [].slice.call(root.querySelectorAll('.mh-tab')), i = tabs.indexOf(t);
    var nx = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    tab = nx.dataset.tab; history.replaceState(null, '', '#' + tab); draw();
    var f = document.getElementById('tab-' + tab); if (f) f.focus();
  });
  // barra fixa do placar: aparece quando o placar grande passa por baixo do topo do site (só no celular)
  var cel = window.matchMedia('(max-width:560px)');
  window.addEventListener('scroll', function () {
    var el = document.getElementById('jx-board'), b = document.getElementById('jx-barra');
    if (!el || !b) return;
    var on = cel.matches && el.getBoundingClientRect().bottom < 76;
    if (on !== barraOn) { barraOn = on; b.classList.toggle('is-on', on); }
  }, { passive: true });

  F.subscribe(function () {
    var g = F.find(id);
    if (g && F.isLive(g)) fetchApi(g);
    draw();
  });
  var first = true;
  F.subscribe(function () { if (first) { first = false; fetchApi(F.find(id)); } });
  draw();
  F.load();
})();
