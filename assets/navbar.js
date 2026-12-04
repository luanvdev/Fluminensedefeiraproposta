/* Navbar do Fluminense de Feira — edite SÓ este arquivo para mudar o menu em todas as páginas. (O rodapé fica em rodape.js) */
(function () {
  var MENU = [
    ['index.html', 'Início'], ['o-clube.html', 'Clube'], ['noticias.html', 'Notícias'],
    ['jogos.html', 'Jogos'], ['elenco.html', 'Elenco'], ['a-base.html', 'Base'], ['loja.html', 'Loja']
  ];
  var LOGO = 'assets/logo.png';
  var cur = location.pathname.split('/').pop() || 'index.html';
  if (cur.indexOf('.') < 0) cur += '.html';
  function ativo(h) { return h === 'a-base.html' ? cur.indexOf('a-base') === 0 : h === 'noticias.html' ? cur.indexOf('noticia') === 0 : h === 'jogos.html' ? cur.indexOf('jogo') === 0 : h === cur; }
  function links(L) {
    return L.map(function (i) {
      return '<a href="' + i[0] + '"' + (ativo(i[0]) ? ' class="on" aria-current="page"' : '') + '>' + i[1] + '</a>';
    }).join('');
  }
  function logo(extra) {
    return '<a class="logo" href="index.html" aria-label="Fluminense de Feira — ir para o início"' + (extra || '') + '>' +
      '<img class="lg" src="' + LOGO + '" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
      '<span class="mk" style="display:none"><i></i><i></i><i></i></span>Fluminense de Feira</a>';
  }
  var header =
    '<header><div class="w nav">' + logo() +
    '<nav>' + links(MENU) + '</nav>' +
    '<div class="act"><a class="btn r" href="socio-torcedor.html">Seja sócio</a>' +
    '<button class="mb" aria-label="Abrir menu" onclick="document.querySelector(\'header\').classList.toggle(\'open\')"><i></i><i></i></button></div></div>' +
    '<div class="menu">' + links(MENU) + '</div><div class="stripe"></div></header>';
  var cs = document.currentScript;
  var h = document.createElement('div'); h.innerHTML = header;
  cs.parentNode.insertBefore(h.firstChild, cs);
})();
