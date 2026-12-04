/* Rodapé do Fluminense de Feira — edite SÓ este arquivo para mudar o rodapé em todas as páginas. (O menu fica em navbar.js) */
(function () {
  var LOGO = 'assets/logo.png';
  var html =
    '<footer><div class="w"><div class="fg">' +
    '<a class="logo" href="index.html" aria-label="Fluminense de Feira — ir para o início">' +
    '<img class="lg" src="' + LOGO + '" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
    '<span class="mk" style="display:none"><i></i><i></i><i></i></span>Fluminense de Feira</a>' +
    '</div>' +
    '<div class="cp">© ' + new Date().getFullYear() + ' Fluminense de Feira Futebol Clube. Todos os direitos reservados.</div></div></footer>';
  var cs = document.currentScript;
  var d = document.createElement('div'); d.innerHTML = html;
  cs.parentNode.insertBefore(d.firstChild, cs);
})();
