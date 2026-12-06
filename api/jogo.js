/* GET /api/jogo?id=<id do jogo no 365> -> detalhes de um jogo do Fluminense de Feira (365Scores):
   estádio, árbitro, estatísticas, lances (gols, cartões, substituições) e escalações.
   Formato dos lances e das escalações igual ao assets/jogos-2026.json (que a página jogo.html também lê).
   O 365 nem sempre publica lances/escalações de jogos da Série B: o que faltar volta vazio (null / []) e a página
   mostra "ainda não foram publicados" ou usa o que estiver guardado no jogos-2026.json. */
const { Q, get, txt, num, timeId, estatisticas365 } = require('./_365.js');

const lista = (x) => (Array.isArray(x) ? x : []);

// tipo do lance pelo texto do 365 (o id serve de reserva)
function tipoDe(ev) {
  const id = Number(ev?.eventType?.id);
  const nome = `${ev?.eventType?.name || ''} ${ev?.eventType?.subTypeName || ''}`.toLowerCase();
  if (id === 1000 || /substitu/.test(nome)) return 'sub';
  if (/amarel|yellow/.test(nome) && /segundo|second|2nd|duplo|double/.test(nome)) return 'second-yellow';
  if (/amarel|yellow/.test(nome) || id === 2) return 'yellow';
  if (/vermelh|red/.test(nome) || id === 3) return 'red';
  if (/penal|pênalti/.test(nome) && /perdid|missed|defendid|saved|miss/.test(nome)) return 'pen-miss';
  if (/anulad|disallow|\bvar\b/.test(nome)) return 'var';
  if (/\bgol\b|goal/.test(nome) || id === 1) return 'goal';
  return null;
}
const notaDe = (ev) => {
  const nome = `${ev?.eventType?.name || ''} ${ev?.eventType?.subTypeName || ''}`.toLowerCase();
  return /contra|own/.test(nome) ? 'contra' : /penal|pênalti/.test(nome) ? 'pênalti' : undefined;
};

function jogadores(g) {
  const por = new Map();
  const add = (m) => { if (m && Number.isInteger(m.id)) por.set(m.id, { ...(por.get(m.id) || {}), ...m }); };
  lista(g.members).forEach(add);
  [g.homeCompetitor, g.awayCompetitor].forEach((c) => lista(c?.lineups?.members).forEach(add));
  return por;
}
const nomeJog = (por, id) => txt(por.get(id)?.name || por.get(id)?.shortName, 40) || null;

function lances365(g, por) {
  const casa = g.homeCompetitor?.id;
  const out = [];
  for (const ev of lista(g.events)) {
    const type = tipoDe(ev);
    if (!type) continue;
    const min = Math.floor(Number(ev.gameTime));
    if (!Number.isFinite(min) || min < 0 || min > 130) continue;
    const plus = Number(ev.addedTime) > 0 ? Math.floor(Number(ev.addedTime)) : undefined;
    const side = ev.competitorId === casa ? 'home' : 'away';
    const jog = nomeJog(por, ev.playerId);
    const outro = nomeJog(por, lista(ev.extraPlayers)[0]); // gol: quem deu o passe; substituição: quem saiu
    if (!jog) continue;
    const l = { min, side, type, player: jog };
    if (plus) l.plus = plus;
    if (outro && (type === 'goal' || type === 'sub')) l.other = outro;
    const nota = type === 'goal' ? notaDe(ev) : undefined;
    if (nota) { l.note = nota; if (nota === 'contra') delete l.other; }
    out.push(l);
  }
  return out.sort((a, b) => (a.min + (a.plus || 0) / 100) - (b.min + (b.plus || 0) / 100));
}

function escalacao365(c, por) {
  const L = c?.lineups;
  const xi = [], bench = [];
  for (const m of lista(L?.members)) {
    const info = por.get(m.id) || {};
    const nome = txt(info.name || m.name, 40);
    if (!nome) continue;
    const camisa = num(info.jerseyNumber ?? m.jerseyNumber ?? info.number ?? m.number);
    const titular = /start|titular/i.test(String(m.statusText || '')) || (!m.statusText && Number(m.status) === 1);
    (titular ? xi : bench).push([camisa, nome]);
  }
  if (xi.length < 7) return null;
  return { formation: txt(L?.formation, 12), coach: txt(L?.coach?.name || c?.coach?.name || L?.coachName, 40), xi, bench };
}

module.exports = async (req, res) => {
  const id = Number(req.query && req.query.id);
  if (!Number.isInteger(id) || id <= 0 || id > 1e9) { res.setHeader('Cache-Control', 'no-store'); return res.status(400).json({ error: 'id_invalido' }); }
  try {
    const time = await timeId();
    const { game: g } = await get(`/web/game/?${Q}&gameId=${id}`);
    if (!g || ![g.homeCompetitor?.id, g.awayCompetitor?.id].includes(time)) { res.setHeader('Cache-Control', 'public, s-maxage=3600'); return res.status(404).json({ error: 'jogo_nao_encontrado' }); }
    if (req.query && req.query.debug) { // GET /api/jogo?id=...&debug=1 -> o que o 365 mandou sobre este jogo (para achar lances/escalações)
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ campos: Object.keys(g), eventos: lista(g.events).length, tiposDeEvento: [...new Set(lista(g.events).map((e) => `${e?.eventType?.id}:${e?.eventType?.name}/${e?.eventType?.subTypeName}`))], jogadores: jogadores(g).size, temEstatisticas: !!g.hasStats, statusTexto: g.statusText });
    }
    const estatisticas = g.hasStats ? await get(`/web/game/stats/?${Q}&games=${id}`).then((s) => estatisticas365(s, g.homeCompetitor.id)).catch(() => []) : [];
    const por = jogadores(g);
    const lances = lances365(g, por);
    const home = escalacao365(g.homeCompetitor, por), away = escalacao365(g.awayCompetitor, por);
    const arbitro = txt(lista(g.officials).find((o) => /ref|[áa]rbitro/i.test(String(o?.status?.name || o?.statusName || '')))?.name || lista(g.officials)[0]?.name, 60) || null;
    const aoVivo = Number(g.statusGroup) === 3;
    res.setHeader('Cache-Control', aoVivo ? 'public, s-maxage=60, stale-while-revalidate=60' : 'public, s-maxage=600, stale-while-revalidate=3600');
    res.status(200).json({
      id365: id, aoVivo, estadio: txt(g.venue?.name, 60) || null, arbitro, estatisticas, lances,
      escalacoes: home && away ? { home, away } : null, atualizadoEm: new Date().toISOString(),
    });
  } catch (e) {
    console.log(JSON.stringify({ rota: 'GET /api/jogo', id, erro: String(e.message || e) }));
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'jogo_indisponivel' });
  }
};
