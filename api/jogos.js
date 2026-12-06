/* GET /api/jogos -> calendário, resultados e placar ao vivo do Fluminense de Feira (365Scores).
   Sem banco: lê na hora; a CDN da Vercel guarda a resposta (1 min em dia de jogo, 10 min no resto).
   GET /api/jogos?achar=1 -> mostra qual time o 365 achou (para conferir o id). */
const { buscar, timeId, get, Q, acharTimes } = require('./_365.js');
const FUSO = 'America/Bahia';
let ultima = null;
const diaDeJogo = (d) => {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
  return d.jogos.some((j) => j.status === 'ao_vivo' || (j.data === hoje && j.status !== 'encerrado'));
};
module.exports = async (req, res) => {
  try {
    if (req.query && req.query.achar) {
      res.setHeader('Cache-Control', 'no-store');
      const j = await get(`/web/search/?${Q}&query=${encodeURIComponent('Fluminense de Feira')}`);
      return res.status(200).json({ usando: await timeId().catch(() => null), candidatos: acharTimes(j) });
    }
    if (req.query && req.query.debug) { // GET /api/jogos?debug=1 -> o que o 365 devolveu, por ano (para conferir se os jogos de 2026 e 2027 vêm)
      res.setHeader('Cache-Control', 'no-store');
      const d = await buscar(), porAno = {};
      d.jogos.forEach((j) => { const a = (porAno[j.data.slice(0, 4)] ||= { jogos: 0, encerrados: 0, agendados: 0 }); a.jogos++; if (j.status === 'encerrado') a.encerrados++; if (j.status === 'agendado') a.agendados++; });
      return res.status(200).json({ time: d.time, total: d.jogos.length, porAno, primeiro: d.jogos[0]?.data || null, ultimo: d.jogos[d.jogos.length - 1]?.data || null });
    }
    const d = await buscar();
    ultima = d;
    res.setHeader('Cache-Control', diaDeJogo(d) ? 'public, s-maxage=60, stale-while-revalidate=60' : 'public, s-maxage=600, stale-while-revalidate=3600');
    res.status(200).json(d);
  } catch (e) {
    console.log(JSON.stringify({ rota: 'GET /api/jogos', erro: String(e.message || e) }));
    if (ultima) { res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(200).json({ ...ultima, atrasada: true }); }
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'jogos_indisponiveis', detalhe: String(e.message || e) });
  }
};
