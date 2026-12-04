/* GET /api/jogo?id=<id do jogo no 365> -> estatísticas e estádio de um jogo do Fluminense de Feira. */
const { Q, get, txt, timeId, estatisticas365 } = require('./_365.js');
module.exports = async (req, res) => {
  const id = Number(req.query && req.query.id);
  if (!Number.isInteger(id) || id <= 0 || id > 1e9) { res.setHeader('Cache-Control', 'no-store'); return res.status(400).json({ error: 'id_invalido' }); }
  try {
    const time = await timeId();
    const { game: g } = await get(`/web/game/?${Q}&gameId=${id}`);
    if (!g || ![g.homeCompetitor?.id, g.awayCompetitor?.id].includes(time)) { res.setHeader('Cache-Control', 'public, s-maxage=3600'); return res.status(404).json({ error: 'jogo_nao_encontrado' }); }
    const estatisticas = g.hasStats ? await get(`/web/game/stats/?${Q}&games=${id}`).then((s) => estatisticas365(s, g.homeCompetitor.id)).catch(() => []) : [];
    const aoVivo = Number(g.statusGroup) === 3;
    res.setHeader('Cache-Control', aoVivo ? 'public, s-maxage=60, stale-while-revalidate=60' : 'public, s-maxage=600, stale-while-revalidate=3600');
    res.status(200).json({ id365: id, aoVivo, estadio: txt(g.venue?.name, 60) || null, estatisticas, atualizadoEm: new Date().toISOString() });
  } catch (e) {
    console.log(JSON.stringify({ rota: 'GET /api/jogo', id, erro: String(e.message || e) }));
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'jogo_indisponivel' });
  }
};
