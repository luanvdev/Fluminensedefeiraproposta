/* Função serverless (Vercel) — /api/noticias
   GET /api/noticias            -> lista de notícias do site oficial
   GET /api/noticias?slug=XYZ   -> uma matéria (título, data, imagem e texto)
   Roda no servidor, por isso não esbarra em CORS. */
const D = 'https://fluminensedefeira.com.br';
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; FluminenseSite/1.0)', 'accept-language': 'pt-BR' };
const MES = { janeiro: '01', fevereiro: '02', 'março': '03', marco: '03', abril: '04', maio: '05', junho: '06', julho: '07', agosto: '08', setembro: '09', outubro: '10', novembro: '11', dezembro: '12', jan: '01', fev: '02', mar: '03', abr: '04', mai: '05', jun: '06', jul: '07', ago: '08', set: '09', out: '10', nov: '11', dez: '12' };

const dec = s => String(s || '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n)).replace(/&amp;/g, '&');
const clean = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
const txt = h => dec(clean(h).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function iso(s) {
  let m = String(s).match(/(\d{1,2})\s+de\s+([A-Za-zçÇ]+)\.?\s+(?:de\s+)?(\d{4})/i) || String(s).match(/(\d{1,2})\s+([A-Za-zçÇ]{3})\.?\s+(\d{4})/i);
  if (m) { const mo = MES[m[2].toLowerCase()]; return mo ? `${m[3]}-${mo}-${String(m[1]).padStart(2, '0')}` : null; }
  m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
function absImg(src) {
  if (!src) return '';
  src = dec(src);
  if (/_next\/image/.test(src)) { try { const u = new URL(src, D).searchParams.get('url'); if (u) src = decodeURIComponent(u); } catch (e) {} }
  if (src.startsWith('//')) return 'https:' + src;
  return src.startsWith('/') ? D + src : src;
}

function lista(html) {
  const out = [], seen = {};
  const re = /<a\b[^>]*href="(?:https?:\/\/fluminensedefeira\.com\.br)?\/noticias\/([^"?#\/]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const s = m[1]; if (seen[s]) continue; seen[s] = 1;
    const inner = clean(m[2]);
    const img = (inner.match(/<img\b[^>]*\bsrc="([^"]+)"/i) || [])[1];
    const parts = inner.split(/<[^>]+>/).map(x => dec(x).replace(/\s+/g, ' ').trim()).filter(Boolean);
    const date = parts.find(p => p.length < 40 && iso(p));
    const rest = parts.filter(p => p !== date);
    const cat = rest.find(p => p.length <= 14 && p === p.toUpperCase() || p.length <= 10);
    const hm = inner.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
    const longs = rest.filter(p => p !== cat && p.length > 14).sort((a, b) => a.length - b.length);
    const t = hm ? txt(hm[1]) : longs[0];
    if (!t) continue;
    const r = longs.filter(p => p !== t).pop() || '';
    const c = cat ? cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase() : '';
    out.push({ s, c, t, d: date ? iso(date) : '', r, i: absImg(img) });
  }
  return out;
}

function materia(html, slug) {
  const meta = p => (html.match(new RegExp('<meta[^>]+(?:property|name)="' + p + '"[^>]+content="([^"]*)"', 'i')) || html.match(new RegExp('<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="' + p + '"', 'i')) || [])[1];
  let t = dec(meta('og:title') || (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s*[|–-]\s*Fluminense de Feira\s*$/i, '').trim();
  const i = absImg(meta('og:image'));
  const body = clean((html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i) || [html])[0]);
  const d = iso(txt(body).slice(0, 4000)) || iso(meta('article:published_time') || '') || '';
  const blocks = [];
  const re = /<(h1|h2|h3|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>|<img\b[^>]*\bsrc="([^"]+)"[^>]*>/gi;
  let m;
  while ((m = re.exec(body))) {
    if (m[3]) { const u = absImg(m[3]); if (u && !/logo|icon|avatar|favicon/i.test(u) && u !== i) blocks.push({ t: 'img', x: u }); continue; }
    const tag = m[1].toLowerCase(), x = txt(m[2]);
    if (!x || tag === 'h1') { if (tag === 'h1' && !t) t = x; continue; }
    if (/^(leia também|leia mais|relacionad|outras notícias|compartilhe)/i.test(x) && tag !== 'p') break;
    if (iso(x) && x.length < 40 && !blocks.length) continue;
    if (blocks.length && blocks[blocks.length - 1].x === x) continue;
    blocks.push({ t: tag === 'li' ? 'li' : tag === 'blockquote' ? 'q' : tag, x });
  }
  return { s: slug, t, d, i, blocks };
}

/* Capa (og:image) de dentro da matéria, para as que vêm sem foto na lista */
const ogImg = h => { const m = h.match(/<meta[^>]+(?:property|name)="og:image"[^>]+content="([^"]*)"/i) || h.match(/<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="og:image"/i); return m ? absImg(m[1]) : ''; };
async function capas(l) {
  const alvo = l.filter(n => !n.i).slice(0, 18);
  for (let k = 0; k < alvo.length; k += 9) {
    await Promise.all(alvo.slice(k, k + 9).map(async n => {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 4000);
      try {
        const r = await fetch(`${D}/noticias/${n.s}`, { headers: UA, signal: ac.signal });
        if (r.ok) n.i = ogImg(await r.text()) || '';
      } catch (e) {} finally { clearTimeout(tm); }
    }));
  }
  /* imagem repetida em quase todas = logo padrão do site, não é foto da matéria */
  const cont = {}; l.forEach(n => { if (n.i) cont[n.i] = (cont[n.i] || 0) + 1; });
  l.forEach(n => { if (n.i && cont[n.i] >= 3 && cont[n.i] > alvo.length / 2) n.i = ''; });
  return l;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=86400');
  try {
    const slug = (req.query && req.query.slug) || new URL(req.url, 'http://x').searchParams.get('slug');
    if (slug) {
      if (!/^[a-z0-9-]+$/i.test(slug)) return res.status(400).json({ erro: 'slug inválido' });
      const r = await fetch(`${D}/noticias/${slug}`, { headers: UA });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const m = materia(await r.text(), slug);
      if (!m.blocks.length) throw new Error('matéria sem texto');
      return res.status(200).json(m);
    }
    const r = await fetch(`${D}/noticias`, { headers: UA });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const l = await capas(lista(await r.text()));
    if (!l.length) throw new Error('lista vazia');
    res.status(200).json(l);
  } catch (e) { res.status(502).json({ erro: String(e.message || e) }); }
};
module.exports._t = { lista, materia, iso };
