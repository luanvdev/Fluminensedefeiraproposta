/* Rodapé do Fluminense de Feira — edite SÓ este arquivo para mudar o rodapé em todas as páginas. (O menu fica em navbar.js) */
(function () {
  var LINKS = [
    ['index.html', 'Início'], ['o-clube.html', 'Clube'], ['historia.html', 'História'], ['noticias.html', 'Notícias'],
    ['jogos.html', 'Jogos'], ['elenco.html', 'Elenco'], ['a-base.html', 'Base'], ['galeria.html', 'Galeria'],
    ['loja.html', 'Loja'], ['documentos.html', 'Documentos'], ['parceiros.html', 'Parceiros'], ['contato.html', 'Contato']
  ];
  var LOGO = 'assets/logo.png';
  var html =
    '<footer><div class="w"><div class="fg">' +
    '<a class="logo" href="index.html" aria-label="Fluminense de Feira — ir para o início">' +
    '<img class="lg" src="' + LOGO + '" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
    '<span class="mk" style="display:none"><i></i><i></i><i></i></span>Fluminense de Feira</a>' +
    '<ul>' + LINKS.map(function (i) { return '<li><a href="' + i[0] + '">' + i[1] + '</a></li>'; }).join('') + '</ul></div>' +
    '<div class="cp">© ' + new Date().getFullYear() + ' Fluminense de Feira Futebol Clube. Todos os direitos reservados.</div></div></footer>';
  var cs = document.currentScript;
  var d = document.createElement('div'); d.innerHTML = html;
  cs.parentNode.insertBefore(d.firstChild, cs);
})();
