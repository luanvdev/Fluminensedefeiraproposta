/* GET /api/tabela -> classificação da competição que o Fluminense de Feira está disputando (365Scores). */
const { Q, get, txt, num, buscar, nomeDe, escudoDe, timeId } = require('./_365.js');
let ultima = null;
module.exports = async (req, res) => {
  try {
    const id = await timeId();
    const { jogos } = await buscar();
    // da competição do jogo mais recente para trás; fica com a primeira que tem tabela
    const refs = [];
    for (const j of [...jogos].reverse()) if (j.ref.c && j.ref.s && !refs.some((r) => r.c === j.ref.c && r.s === j.ref.s && r.st === j.ref.st)) refs.push({ ...j.ref, nome: j.competicao });
    let out = null;
    for (const r of refs.slice(0, 4)) {
      const st = (await get(`/web/standings/?${Q}&competitions=${r.c}&seasonNum=${r.s}&stageNum=${r.st}&live=false`).catch(() => null))?.standings?.[0];
      if (!st?.rows?.length) continue;
      const zonas = Object.fromEntries((st.destinations || []).map((d) => [d.num, txt(d.name, 30)]));
      out = {
        competicao: r.nome,
        times: st.rows.map((x) => ({
          pos: num(x.position), nome: nomeDe(x.competitor, id), escudo: escudoDe(x.competitor, id), nosso: x.competitor?.id === id,
          pts: num(x.points), j: num(x.gamesPlayed), v: num(x.gamesWon), e: num(x.gamesEven), d: num(x.gamesLost),
          gp: num(x.for), gc: num(x.against), sg: num(x.for) - num(x.against), zona: zonas[x.destinationNum] || null,
        })),
        atualizadoEm: new Date().toISOString(),
      };
      break;
    }
    if (!out) throw new Error('sem tabela');
    ultima = out;
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).json(out);
  } catch (e) {
    console.log(JSON.stringify({ rota: 'GET /api/tabela', erro: String(e.message || e) }));
    if (ultima) { res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(200).json({ ...ultima, atrasada: true }); }
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'tabela_indisponivel' });
  }
};
