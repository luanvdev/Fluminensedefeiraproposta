/* Cliente do 365Scores para o Fluminense de Feira (arquivo com "_" não vira rota na Vercel).
   O time é achado sozinho pelo nome. Se o 365 achar o time errado, defina TIME_365 (id do time) nas variáveis da Vercel:
   o id é o número no fim do endereço da página do time no 365scores.com (…/fluminense-de-feira-12345). */
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const BASE = 'https://webws.365scores.com';
const Q = 'appTypeId=5&langId=31&timezoneName=America/Bahia&userCountryId=21';
const NOME = 'Fluminense de Feira';
const ANO_INICIAL = Number(process.env.ANO_INICIAL) || 2026; // jogos antes deste ano não entram

async function get(u, tentativas = 2) {
  let erro;
  for (let i = 0; i < tentativas; i++) { // o 365 às vezes recusa pedidos vindos de servidor: tenta de novo
    try {
      const r = await fetch(u.startsWith('http') ? u : BASE + u, {
        headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*', 'Accept-Language': 'pt-BR,pt;q=0.9', Origin: 'https://www.365scores.com', Referer: 'https://www.365scores.com/' },
        signal: AbortSignal.timeout(7000),
      });
      if (!r.ok) throw new Error(`365 ${r.status}`);
      return await r.json();
    } catch (e) {
      erro = e;
      if (i < tentativas - 1) await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
    }
  }
  throw erro;
}
// do site de fora só passam textos curtos, números pequenos e datas
const txt = (s, n = 60) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);
const gol = (x) => { const n = Number(x); return Number.isInteger(n) && n >= 0 && n < 100 ? n : null; };
const num = (x) => { const n = Number(x); return Number.isFinite(n) && n > -1000 && n < 100000 ? Math.round(n) : 0; };
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// acha os times com esse nome em qualquer formato de resposta da busca
function acharTimes(o, saida = []) {
  if (Array.isArray(o)) o.forEach((x) => acharTimes(x, saida));
  else if (o && typeof o === 'object') {
    if (Number.isInteger(o.id) && typeof o.name === 'string' && /fluminense\s+de\s+feira/i.test(o.name)) saida.push({ id: o.id, name: o.name });
    Object.values(o).forEach((v) => acharTimes(v, saida));
  }
  return saida;
}
let timeCache = null;
async function timeId() {
  const env = Number(process.env.TIME_365);
  if (env) return env;
  if (timeCache) return timeCache;
  let t = null;
  for (const consulta of [NOME, 'Fluminense Feira', 'Fluminense de Feira BA']) {
    t = acharTimes(await get(`/web/search/?${Q}&query=${encodeURIComponent(consulta)}`).catch(() => null))[0];
    if (t) break;
  }
  if (!t) throw new Error('time não encontrado no 365 (defina TIME_365)');
  return (timeCache = t.id);
}

const nomeDe = (c, id) => (c?.id === id ? NOME : txt(c?.name, 40).replace(/^(?!Porto)(.+)-BA$/, '$1'));
const escudoDe = (c, id) => (c?.id === id ? '/assets/logo.png'
  : Number.isInteger(c?.id) ? `https://imagecache.365scores.com/image/upload/f_png,w_96,h_96,c_limit,q_auto:eco,d_Competitors:default1.png/v${Number(c.imageVersion) || 1}/Competitors/${c.id}` : null);

function jogo(g, id) {
  const quando = String(g.startTime || '');
  const data = /^\d{4}-\d{2}-\d{2}/.test(quando) ? quando.slice(0, 10) : null;
  if (!data || Number(data.slice(0, 4)) < ANO_INICIAL) return null;
  const casa = nomeDe(g.homeCompetitor, id), fora = nomeDe(g.awayCompetitor, id);
  const st = Number(g.statusGroup);
  const status = st === 3 ? 'ao_vivo' : st === 4 ? 'encerrado' : st === 2 ? 'agendado' : /adiad/i.test(g.statusText || '') ? 'adiado' : /cancel/i.test(g.statusText || '') ? 'cancelado' : 'agendado';
  const comp = txt(g.competitionDisplayName || '', 40);
  return {
    key: `${slug(casa)}-${slug(fora)}-${Number(g.id)}`,
    id365: Number(g.id),
    data,
    hora: /T\d{2}:\d{2}/.test(quando) ? quando.slice(11, 16) : null,
    casa, fora,
    nossoCasa: g.homeCompetitor?.id === id,
    escudoCasa: escudoDe(g.homeCompetitor, id),
    escudoFora: escudoDe(g.awayCompetitor, id),
    golsCasa: status === 'agendado' ? null : gol(g.homeCompetitor?.score),
    golsFora: status === 'agendado' ? null : gol(g.awayCompetitor?.score),
    status,
    minuto: status === 'ao_vivo' ? gol(Math.floor(Number(g.gameTime))) : null,
    intervalo: status === 'ao_vivo' && /interv|half/i.test(`${g.statusText} ${g.shortStatusText}`),
    competicao: comp,
    fase: g.roundNum ? `${Number(g.roundNum)}ª rodada` : txt([g.roundName, g.stageName].find((x) => x && !/^rodada$/i.test(String(x).trim())) || '', 40),
    estadio: txt(g.venue?.name, 60) || null,
    ref: { c: Number(g.competitionId) || null, s: Number(g.seasonNum) || null, st: Number(g.stageNum) || null },
  };
}

async function buscar() {
  const id = await timeId();
  const vistos = new Map();
  const junta = (lista) => { let n = 0; for (const g of lista || []) { const j = jogo(g, id); if (j && !vistos.has(j.id365)) { vistos.set(j.id365, j); n++; } } return n; };
  const futuros = (async () => {
    let p = await get(`/web/games/fixtures/?${Q}&competitors=${id}`);
    for (let i = 0; i < 5 && p; i++) {
      if (!junta(p.games) || !p.paging?.nextPage) break;
      p = await get(p.paging.nextPage).catch(() => null);
    }
  })();
  const passados = (async () => {
    let p = await get(`/web/games/results/?${Q}&competitors=${id}`);
    for (let i = 0; i < 12 && p; i++) {
      const antes = (p.games || []).some((g) => Number(String(g.startTime).slice(0, 4)) < ANO_INICIAL);
      junta(p.games);
      if (antes || !p.paging?.previousPage) break;
      p = await get(p.paging.previousPage).catch(() => null);
    }
  })();
  const [f, r] = await Promise.allSettled([futuros, passados]); // buscas ao mesmo tempo; se só uma falhar, usa a outra
  if (f.status === 'rejected' && r.status === 'rejected') throw f.reason;
  const jogos = [...vistos.values()].sort((a, b) => `${a.data}${a.hora || ''}`.localeCompare(`${b.data}${b.hora || ''}`));
  return { time: id, jogos, atualizadoEm: new Date().toISOString() };
}

// nome no 365 → nome na página: [nome, mandante, visitante]
const NOMES = [
  [/^posse/i, 'Posse de bola'], [/^total de (chutes|finaliza)/i, 'Total de finalizações'],
  [/^(chutes|finaliza[çc][õo]es) no (gol|alvo)/i, 'Finalizações no alvo'], [/^(chutes|finaliza[çc][õo]es) para fora/i, 'Finalizações para fora'],
  [/^chutes bloqueados/i, 'Finalizações bloqueadas'], [/^escanteios/i, 'Escanteios'], [/^defesas/i, 'Defesas do goleiro'],
  [/^faltas/i, 'Faltas cometidas'], [/^impedimentos/i, 'Impedimentos'], [/^(chutes|tiros) livres/i, 'Tiros livres'],
  [/^tiros de meta/i, 'Tiros de meta'], [/^laterais/i, 'Laterais'], [/^(total de )?passes$/i, 'Passes'],
  [/^passes (certos|completos)/i, 'Passes certos'], [/^desarmes/i, 'Desarmes'], [/^cart[õo]es amarelos/i, 'Cartões amarelos'], [/^cart[õo]es vermelhos/i, 'Cartões vermelhos'],
];
const numero = (v) => { const n = Number(String(v ?? '').replace('%', '').replace(',', '.').trim()); return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n) : null; };
function estatisticas365(json, idCasa) {
  const por = new Map();
  for (const s of json?.statistics || []) {
    const nome = NOMES.find(([re]) => re.test(String(s.name || '').trim()))?.[1];
    const v = numero(s.value);
    if (!nome || v == null) continue;
    const par = por.get(nome) || [null, null];
    par[Number(s.competitorId) === Number(idCasa) ? 0 : 1] = v;
    por.set(nome, par);
  }
  const saida = [...por].filter(([, [a, b]]) => a != null && b != null).map(([k, [a, b]]) => [k, a, b]);
  const posse = saida.find(([k]) => k === 'Posse de bola');
  if (posse && posse[1] + posse[2] !== 100) posse[2] = 100 - posse[1];
  return saida;
}
module.exports = { Q, get, txt, gol, num, nomeDe, escudoDe, timeId, buscar, estatisticas365, acharTimes };
