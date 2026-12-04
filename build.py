import re, os, shutil, zipfile
D = 'https://fluminensedefeira.com.br'
R = '/home/claude/fluminense-de-feira'
shutil.rmtree(R, ignore_errors=True); os.makedirs(R + '/assets')
src = open('/mnt/user-data/uploads/fluminense-de-feira.html', encoding='utf-8').read()
css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
css += '''
.ph{padding-block:72px 16px}.ph h1{font-size:clamp(34px,5.6vw,64px);margin:22px 0 16px}
.pr{max-width:46em}.pr p{margin:0 0 1.1em}.pr h3{margin:1.6em 0 .4em;font-size:20px}
h2.s{font-size:24px;margin:40px 0 14px}
.pg2{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}.pp{padding:14px 18px;border-radius:14px;background:#e9f5ee}.pp b{display:block;font-weight:500}.pp span{font-size:13px;color:var(--mu)}
.ch{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:24px}.ch button{font:inherit;font-size:14px;padding:8px 16px;border-radius:999px;border:0;background:#e9f5ee;color:var(--tx);cursor:pointer}.ch button.on{background:var(--btn);color:var(--btnt)}
.sc{font-weight:600;color:var(--green);white-space:nowrap}
.pl3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.pl3 .card{min-height:0;gap:24px}.pr2{font-size:34px;font-weight:600;letter-spacing:-.03em}.pr2 small{font-size:14px;font-weight:400;opacity:.7}
form.f{display:grid;gap:12px;max-width:560px}form.f input,form.f textarea,form.f select{font:inherit;padding:14px 16px;border-radius:14px;border:1px solid var(--ln);background:var(--bg);color:var(--tx)}form.f button{border:0;cursor:pointer;font:inherit;font-weight:500;justify-self:start}
dl.i{display:grid;grid-template-columns:140px 1fr;gap:10px 16px;margin:0}dl.i dt{color:var(--mu)}dl.i dd{margin:0}
.lg{height:34px;width:auto;display:block}.sp img.wl{filter:brightness(0) invert(19%) sepia(35%) saturate(1500%) hue-rotate(113deg) brightness(92%) contrast(92%)}
.em{padding:28px;border-radius:20px;background:#e9f5ee;color:var(--mu)}
@media(max-width:780px){.pl3{grid-template-columns:1fr}dl.i{grid-template-columns:1fr}}
'''
open(R + '/assets/style.css', 'w', encoding='utf-8').write(css)

KNOWN = 'o-clube historia noticias jogos elenco a-base loja socio-torcedor parceiros documentos contato galeria'.split()
def loc(h):
    def f(m):
        p = m.group(1).strip('/')
        if p == '': return 'href="index.html"'
        if p in KNOWN: return f'href="{p}.html"'
        if p.startswith('a-base/'): return f'href="a-base-{p[7:]}.html"'
        return m.group(0)
    return re.sub(r'href="' + re.escape(D) + r'(/[^"?]*)"', f, h)

header = loc(re.search(r'<header>.*?</header>', src, re.S).group(0))
header = header.replace('<span class="mk"><i></i><i></i><i></i></span>', '<img class="lg" src="assets/logo.png" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="mk" style="display:none"><i></i><i></i><i></i></span>', 1)
footer = loc(re.search(r'<footer>.*?</footer>', src, re.S).group(0))
fl = [('o-clube', 'Clube'), ('historia', 'História'), ('noticias', 'Notícias'), ('jogos', 'Jogos'), ('elenco', 'Elenco'), ('a-base', 'Base'), ('galeria', 'Galeria'), ('loja', 'Loja'), ('documentos', 'Documentos'), ('parceiros', 'Parceiros'), ('contato', 'Contato')]
footer = re.sub(r'<ul>.*?</ul>', '<ul>' + ''.join(f'<li><a href="{s}.html">{t}</a></li>' for s, t in fl) + '</ul>', footer, count=1, flags=re.S)
script = re.findall(r'<script>.*?</script>', src, re.S)[-1]
main_home = loc(re.search(r'<main>.*?</main>', src, re.S).group(0))
main_home = re.sub(r'<div class="next">.*?<div class="facts">(?:<div>.*?</div>){3}</div>', '', main_home, flags=re.S)
parceiros_sec = loc(re.search(r'<section id="parceiros".*?</section>', src, re.S).group(0))
for _a in ['nuv energia', 'Core3', 'Ixer']:
    parceiros_sec = parceiros_sec.replace(f'alt="{_a}"', f'class="wl" alt="{_a}"')
main_home = main_home.replace(re.search(r'<section id="parceiros".*?</section>', main_home, re.S).group(0), parceiros_sec)

def page(slug, title, body, desc=''):
    h = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title} | Fluminense de Feira</title><meta name="description" content="{desc}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css"></head><body>
{header}
{body}
{footer}
{script}
</body></html>'''
    open(f'{R}/{slug}.html', 'w', encoding='utf-8').write(h)

def head(pill, h1, sub=''):
    return f'<div class="w ph"><span class="pill">{pill}</span><h1>{h1}</h1>' + (f'<p class="sub">{sub}</p>' if sub else '') + '</div>'
def sec(inner, top=24): return f'<section style="padding-top:{top}px"><div class="w">{inner}</div></section>'
def wrap(inner): return f'<main>{inner}</main>'
def ext(u): return f'href="{u}" target="_blank" rel="noopener"'
def people(txt):
    out = ''
    for line in txt.strip().split('\n'):
        pos, names = line.split(':', 1)
        out += ''.join(f'<div class="pp"><b>{n.strip()}</b><span>{pos.strip()}</span></div>' for n in names.split(','))
    return f'<div class="pg2">{out}</div>'

# index
page('index', 'Site Oficial — Touro do Sertão', main_home, 'Tradição, paixão e futuro. O Fluminense de Feira é a identidade de Feira de Santana.')

# clube
page('o-clube', 'O Clube', wrap(head('Institucional', 'O Clube') + sec('''<div class="pr"><p>O Fluminense de Feira é mais que um clube — é a expressão da força, da identidade e da paixão de um povo. Fundado no coração do sertão baiano, carrega em sua história tradição, luta e orgulho, representando Feira de Santana dentro e fora de campo. Aqui, cada vitória ecoa nas arquibancadas e cada desafio fortalece nossas raízes. Somos movidos pela nossa torcida, pela nossa terra e por um propósito maior: honrar o passado, competir no presente e construir um futuro ainda mais grandioso. Fluminense de Feira. O sertão não se rende.</p>
<p>O clube atua com foco em gestão profissional, formação de base e representação da cidade em competições estaduais e nacionais. A identidade tricolor e o apelido <b>Touro do Sertão</b> traduzem força, resistência e orgulho feirense.</p>
<p>Nossa missão é unir esporte, comunidade e excelência — dentro e fora das quatro linhas — com transparência e proximidade com o torcedor.</p></div>
<div class="bt" style="margin-top:28px"><a class="btn r" href="historia.html">Nossa história</a><a class="btn o" href="documentos.html">Documentos oficiais</a></div>''')), 'Estrutura, valores e o Touro do Sertão.')

# historia
hist = [
 'O Fluminense foi fundado no dia 1º de janeiro de 1941, por um grupo de jovens feirenses, que eram torcedores do Fluminense do Rio de Janeiro. A paixão era tanta que as cores eram similares às do homônimo carioca. O seu primeiro presidente foi Wilson da Costa Falcão. A primeira escalação, ainda como amadores, era formada por Newton (goleiro), Chico, Zé Barros, Brasilton, Bianchi, Tuta, Nogueira, Heitor, Pamponet, Tó e Carlito. Newton ainda se tornou prefeito da cidade em 1970.',
 'A equipe se filiou à Liga Feirense em 1944 e, após três anos de filiação, o Touro do Sertão conquistou o primeiro de quatro títulos amadores. As outras conquistas vieram em 1949, 1950 e 1953.',
 'Em 1954 aconteceu o primeiro grande passo na história do clube. Convidado pela Federação Baiana de Futebol, o Fluminense de Feira se tornou profissional e em 6 de junho do mesmo ano empatou com o Vitória na Fonte Nova por 1 a 1 em sua estreia. O gol foi marcado por Alfredo.',
 'Durante 13 anos o Flu foi o único time do interior a participar da primeira divisão do Campeonato Baiano. Conquistou o vice-campeonato em 1956, perdendo a final para o Bahia, e sete anos depois o título finalmente veio em cima do tricolor baiano. Em 1969 o time conquistou de forma brilhante o título estadual, de maneira antecipada e com direito à criação do slogan “Durmo líder e acordo líder”.',
 'É o time do interior baiano com maior participação em competições nacionais, tendo disputado o Campeonato Brasileiro em todas as suas divisões (A, B, C e D). Esteve em sete finais de competição estadual, conquistando dois títulos e cinco vice-campeonatos.',
 'Em 2022, o Fluminense tornou-se a segunda SAF do estado da Bahia, com investimento mínimo previsto de cerca de 60 milhões. O projeto foi adquirido pela Core3, empresa feirense de tecnologia e telecomunicações. Entre as ações de melhoria estão um novo modelo de sócio torcedor, a construção de um novo centro de treinamento, a revitalização do estádio por concessão pública, ônibus oficial, busca por parceiro de material esportivo e loja própria.',
 'A torcida, fiel e barulhenta, construiu junto com o clube uma narrativa de superação. O <b>Touro do Sertão</b> simboliza essa força: quem veste as cores tricolor carrega não só um escudo, mas um pedaço da história de Feira. Hoje, o clube olha para o futuro com gestão moderna, SAF e projetos de base — sempre honrando quem veio antes e abrindo caminho para as próximas gerações.']
page('historia', 'História', wrap(head('Desde 1941', 'Uma história que orgulha Feira de Santana', 'Lutas, conquistas e identidade com o povo feirense.') + sec('<div class="pr">' + ''.join(f'<p>{p}</p>' for p in hist) + '</div><a class="btn r" href="socio-torcedor.html">Faça parte dessa história</a>')), 'A trajetória do Fluminense de Feira e do Touro do Sertão.')

# noticias
months = {'janeiro': 'jan', 'fevereiro': 'fev', 'março': 'mar', 'abril': 'abr', 'maio': 'mai', 'junho': 'jun', 'julho': 'jul', 'agosto': 'ago', 'setembro': 'set', 'outubro': 'out', 'novembro': 'nov', 'dezembro': 'dez'}
N = '''3 dez|Mercado|O garoto que balança as redes: Hony retorna ao Fluminense de Feira após temporada artilheira|o-garoto-que-balanca-as-redes-hony-retorna-ao-fluminense-de-feira-apos-temporada
1 dez|Clube|Um velho conhecido: Geraldo Lantyer chega à 12ª temporada no Touro e assume a coordenação técnica|um-velho-conhecido-geraldo-lantyer-chega-a-sua-12-temporada-no-touro-e-assume-a-
27 nov|Clube|De adversários a companheiros: Edu Silva e Fernando Almeida unem forças no Fluminense de Feira|de-adversarios-a-companheiros-edu-silva-e-fernando-almeida-unem-forcas-no-flumin
25 nov|Base|Fluminense de Feira conhece adversários da fase de grupos da Copinha 2027|fluminense-de-feira-conhece-adversarios-da-fase-de-grupos-da-copinha-2027
2 set|Clube|Tourinhos vencem CFFB e mantêm liderança no Baianão Sub-15 e Sub-17|tourinhos-vencem-cffb-e-mantem-lideranca-no-baianao-sub-15-e-sub-17
30 ago|Base|Fluminense de Feira vence Camaçariense pelo Baianão Sub-15 e Sub-17|fluminense-de-feira-vence-camacariense-pelo-baianao-sub-15-e-sub-17
3 ago|Jogos|É CAMPEÃO! Fluminense de Feira conquista o título do Baianão Série B e está de volta à elite do futebol baiano|e-campeao-fluminense-de-feira-conquista-o-titulo-do-baianao-serie-b-e-esta-de-vo
1 ago|Base|Fluminense de Feira é vice-campeão baiano Sub-20 e garante calendário histórico para 2027|fluminense-de-feira-e-vice-campeao-baiano-sub-20-e-garante-calendario-historico-
27 jul|Jogos|Fluminense vence o SSA na ida da final e fica a um empate do título da Série B do Baianão|fluminense-vence-o-ssa-na-ida-da-final-e-fica-a-um-empate-do-titulo-da-serie-b-d
21 jul|Jogos|O Touro está de volta! Fluminense de Feira vence o Feira FC e garante retorno à Série A do Campeonato Baiano|o-touro-esta-de-volta-fluminense-de-feira-vence-o-feira-fc-e-garante-retorno-a-s
21 jul|Base|Fluminense de Feira elimina EC Vitória no Barradão e garante vaga na final do Baianão Sub-20|fluminense-de-feira-elimina-ec-vitoria-no-barradao-e-garante-vaga-na-final-do-ba
13 jul|Clube|NOTA DE PESAR - Fluminense de Feira lamenta o falecimento do jornalista J. Vieira|nota-de-pesar
6 jul|Base|É Copinha! Após 12 anos, Fluminense de Feira volta à maior competição de base do Brasil|e-copinha-apos-12-anos-fluminense-de-feira-volta-a-maior-competicao-de-base-do-b
25 jun|Base|Base forte! Gabriel Maia é convidado para período de treinamentos em Portugal|base-forte-gabriel-maia-e-convidado-para-periodo-de-treinamentos-em-portugal
25 jun|Jogos|Fluminense vence o SSA e segue isolado na liderança da Série B|fluminense-vence-o-ssa-e-segue-isolado-na-lideranca-da-serie-b
20 jun|Clube|Nota de Pesar - Fluminense de Feira lamenta o falecimento do atleta Ivan Brasão|nota-de-pesar-fluminense-de-feira-lamenta-o-falecimento-do-atleta-ivan-brasao
15 jun|Base|Fluminense de Feira elimina o Estrela de Março nos pênaltis e avança às quartas de final do Baianão Sub-20|fluminense-de-feira-elimina-o-estrela-de-marco-nos-penaltis-e-avanca-as-quartas-
14 jun|Jogos|Fluminense de Feira goleia o Jacobina por 6 a 0 e mantém grande fase na Série B|fluminense-de-feira-goleia-o-jacobina-por-6-a-0-e-mantem-grande-fase-na-serie-b
8 jun|Jogos|Fluminense vence o Leônico e garante classificação antecipada para as semifinais da Série B|fluminense-vence-o-leonico-e-garante-classificacao-antecipada-para-as-semifinais
2 jun|Clube|Gerente de Comunicação do Fluminense de Feira é homenageado no Museu do Futebol|gerente-de-comunicacao-do-fluminense-de-feira-e-homenageado-no-museu-do-futebol
2 jun|Clube|Nota de pesar - Fluminense de Feira lamenta o falecimento do jornalista e torcedor Zé Coió|nota-de-pesar-fluminense-de-feira-lamenta-o-falecimento-do-jornalista-e-torcedor
2 jun|Jogos|Fluminense de Feira vence o Barreiras e segue líder invicto no Baianão Série B|fluminense-de-feira-vence-o-barreiras-e-segue-com-100-de-aproveitamento-no-baian
27 mai|Clube|Fluminense de Feira abre vendas de ingresso digital para jogo contra o Barreiras|fluminense-de-feira-abre-vendas-de-ingresso-digital-para-jogo-contra-o-barreiras
27 mai|Clube|Fluminense de Feira lança novo aplicativo do Sócio Touro com benefícios exclusivos para a torcida|fluminense-de-feira-lanca-novo-aplicativo-do-socio-touro-com-beneficios-exclusiv
26 mai|Jogos|Fluminense de Feira vence o Feira FC de virada e mantém 100% na Série B do Baianão|fluminense-de-feira-vence-o-feira-fc-de-virada-e-mantem-100-na-serie-b-do-baiana
18 mai|Jogos|Touro goleia o Camaçari, vira líder e bate recorde de público da Série B 2026|touro-goleia-o-camacari-vira-lider-e-bate-recorde-de-publico-da-serie-b-2026
18 mar|Base|Fluminense de Feira investe em qualificação e envia coordenador da base para intercâmbio na Espanha|fluminense-de-feira-investe-em-qualificacao-e-envia-coordenador-da-base-para-int
17 mar|Mercado|SAF do Fluminense de Feira celebra acordo com TRT-5 e garante pagamento de processos trabalhistas|saf-acordo-trt5
17 mar|Clube|Atletas se apresentam no CT do Touro do Sertão para início da temporada 2026|apresentacao-temporada-2026'''
def year(d): return '2026'
def row(d, cat, t, slug):
    return f'<a class="row" data-c="{cat}" {ext(D + "/noticias/" + slug)}><time>{d} 2026</time><div><em>{cat}</em><h3>{t}</h3></div><span class="ar">→</span></a>'
rows = ''.join(row(*l.split('|')) for l in N.split('\n'))
chips = '<div class="ch">' + ''.join(f'<button class="{"on" if c == "Todas" else ""}" onclick="ft(this,\'{c}\')">{c}</button>' for c in ['Todas', 'Clube', 'Base', 'Jogos', 'Mercado']) + '</div>'
js = '<script>function ft(b,c){document.querySelectorAll(".ch button").forEach(x=>x.classList.toggle("on",x==b));document.querySelectorAll(".row[data-c]").forEach(r=>r.style.display=(c=="Todas"||r.dataset.c==c)?"":"none")}</script>'
page('noticias', 'Notícias', wrap(head('Imprensa', 'Notícias', 'Fique por dentro de tudo que acontece no Fluminense de Feira.') + sec(chips + rows + '<p style="margin-top:24px"><a class="lk" ' + ext(D + '/noticias') + '>Ver arquivo completo no site oficial →</a></p>' + js)), 'Últimas notícias do Fluminense de Feira.')

# jogos
J = '''02/08/26 15:00|SSA FC|2 x 0
26/07/26 15:00|SSA FC|2 x 1
19/07/26 15:00|Feira FC|2 x 0
12/07/26 15:00|Feira FC|0 x 0
05/07/26 15:00|Vitória da Conquista|2 x 2
21/06/26 15:00|SSA|4 x 0
13/06/26 15:00|Jacobina|6 x 0
07/06/26 15:00|Leônico|3 x 0
31/05/26 15:00|Barreiras|3 x 1
23/05/26 19:00|Feira FC|2 x 1
17/05/26 15:00|Camaçari|4 x 1
09/05/26 15:00|Grapiúna|4 x 0
03/05/26 15:00|Redenção|5 x 0'''
jr = ''.join(f'<div class="row"><time>{d.split()[0]}<br>{d.split()[1]}</time><div><em>Baianão Série B</em><h3>Fluminense de Feira vs {o}</h3></div><span class="sc">{s}</span></div>' for d, o, s in (l.split('|') for l in J.split('\n')))
page('jogos', 'Jogos', wrap(head('Calendário', 'Jogos', 'Calendário de jogos do Touro do Sertão. Datas e locais sujeitos à confirmação da federação.') + sec('<h2 class="s" style="margin-top:0">Próximos</h2><div class="em">Nenhum jogo agendado no sistema.</div><h2 class="s">Realizados</h2>' + jr)), 'Calendário e próximos jogos do Fluminense de Feira.')

# elenco
E26 = '''Goleiro: Pedro Alves, Fabio Szymonek, Andre Lucas
Zagueiro: Willian Mineiro, Sérgio Baiano, Caíque
Lateral: Diego Bolt, Carlos Henrique, Erick Daltro, Gabriel Carioca
Meia: Claudinei, Elivelton Guedes, Joedson Almeida, João Grillo, Mariano, Rhuan, Zé Gatinha
Atacante: Cássio, Nael, Tiago Recife, Marcinho, Wesley Pratti, Gustavo Custódio, Kauan'''
C26 = '''Técnico: Edu Silva
Assistente Técnico: Allyson Santos
Preparador físico: Ícaro Coelho, Geraldo Lantyer
Preparador de Goleiros: André Zetty
Analista de Desempenho: Marcus Figueiredo
Massagista: Apody
Fisioterapeuta: Luan Mendes
Roupeiro: Alessandro Alves, Mailson Santos'''
E25 = '''Goleiro: Marcelo, Fabio
Zagueiro: Pedro Neto, Caique, Wiliam Mineiro, Luanderson
Lateral: Gabriel Saulo, Capanema, Espeto JR
Volante: F. Recife, Elivelton, Joao Grilo, Rhuan
Meia: Edilson, Kaynan, Rogerio, Ze Gatinha, Canhota
Atacante: Luan, J. Baiano, Kieza'''
tabs = '<div class="ch"><button class="on" onclick="ey(this,\'y26\')">2026</button><button onclick="ey(this,\'y25\')">2025</button></div>'
ejs = '<script>function ey(b,i){document.querySelectorAll(".ch button").forEach(x=>x.classList.toggle("on",x==b));["y26","y25"].forEach(k=>document.getElementById(k).style.display=k==i?"":"none")}</script>'
page('elenco', 'Elenco', wrap(head('Profissional', 'Elenco', 'Atletas por posição e a comissão técnica do Fluminense de Feira — Touro do Sertão.') + sec(tabs + '<div id="y26"><h2 class="s" style="margin-top:0">Atletas · 2026</h2>' + people(E26) + '<h2 class="s">Comissão técnica</h2>' + people(C26) + '</div><div id="y25" style="display:none"><h2 class="s" style="margin-top:0">Atletas · 2025</h2>' + people(E25) + '</div>' + ejs)), 'Elenco profissional do Fluminense de Feira.')

# a base
cards = ''.join(f'<a href="a-base-{s}.html">{t} <span class="ar">→</span></a>' for s, t in [('sub-20', 'Sub-20'), ('sub-17', 'Sub-17'), ('sub-15', 'Sub-15'), ('tourinhos', 'Tourinhos')])
page('a-base', 'A Base', wrap(head('Formação', 'A Base', 'Conheça as categorias de base e os Tourinhos.') + sec(f'<div class="cats">{cards}</div>')), 'Categorias de base do Fluminense de Feira.')

def base(slug, nome, comp, desc, games, elenco, comissao):
    gr = ''.join(f'<div class="row"><time>{d.split(", ")[0]}<br>{d.split(", ")[1]}</time><div><em>{comp} · {loc_}</em><h3>Fluminense de Feira {"x" if h == "H" else "@"} {o}</h3></div><span class="ar"></span></div>' for h, o, loc_, d in (g.split('|') for g in games.strip().split('\n')))
    other = ''.join(f'<a class="btn o" href="a-base-{s}.html">{t}</a>' for s, t in [('sub-20', 'Sub-20'), ('sub-17', 'Sub-17'), ('sub-15', 'Sub-15'), ('tourinhos', 'Tourinhos')] if s != slug)
    body = head('A Base', nome) + sec(f'<div class="bt" style="margin-bottom:12px">{other}</div><h2 class="s">{comp}</h2><p class="sub" style="font-size:16px">{desc}</p>{gr}<h2 class="s">Elenco</h2>{people(elenco)}<h2 class="s">Comissão</h2>{people(comissao)}')
    page('a-base-' + slug, nome + ' - A Base', wrap(body), f'Categoria {nome} do Fluminense de Feira.')

base('sub-20', 'Sub-20', 'Campeonato Baiano Sub-20', 'Competição regional disputada entre os clubes da primeira divisão do estado da Bahia, em fase de grupos e eliminatórias.', '''A|Atlético de Alagoinhas|Carneirão|07/03/2026, 15:00
H|Leônico|Luiz Viana Neto|11/03/2026, 15:00
H|Estrela de Março|Roberto Santos|14/03/2026, 09:00
H|Redenção|Luiz Viana Neto|21/03/2026, 18:00
A|Bahia de Feira|Arena Cajueiro|25/03/2026, 15:00
H|Vitória|Luiz Viana Neto|28/03/2026, 15:00
A|Jacuipense|CT Wet’n Wild|04/04/2026, 15:00
H|Jacuipense|Luiz Viana Neto|11/04/2026, 15:00
A|Vitória|CT Manoel Barradas|18/04/2026, 12:00
H|Bahia de Feira|Luiz Viana Neto|02/05/2026, 15:00
A|Redenção|Antônio Carlos Magalhães|09/05/2026, 15:00
H|Estrela de Março|Luiz Viana Neto|23/05/2026, 15:00
A|Leônico|Pedro Amorim|30/05/2026, 15:00
H|Atlético|Luiz Viana Neto|03/06/2026, 15:00''', '''Goleiro: Guilherme Dias, Gabriel Maia
Zagueiro: Davi Novachinski, Erick Henrique
Lateral Direito: Emerson, Lyan, Peterson
Lateral Esquerdo: Michael
Meio-campista: Cristian, Erick Pablo, Pedro Santa Rosa, Rael, Thauan, VT
Atacante: Bruno, Caique, Danilo, Hony, Kuen, Miguel, Ricardo''', '''Técnico: Allyson Santos
Preparador Físico: Ailton Gomes
Preparador de Goleiros: Thécio Oliveira
Fisioterapeuta: Vander Caio''')

g17 = lambda hr: '''H|FSA FC|Luiz Viana Neto|15/08/2026, {a}
A|Camaçariense|CT Wet'n Wild|30/08/2026, 09:00
H|CFFB|Luiz Viana Neto|02/09/2026, {a}
A|Jacuipense|CT Wet'n Wild|12/09/2026, {b}
H|Jacuipense|Luiz Viana Neto|03/10/2026, {a}
A|CFFB|Américo Barreto|10/10/2026, {a}
H|Camaçariense|Luiz Viana Neto|17/10/2026, {a}
A|FSA FC|Joselito Vieira Neves|21/10/2026, {a}'''.replace('{a}', hr[0]).replace('{b}', hr[1])
base('sub-17', 'Sub-17', 'Baianão Sub-17', 'Competição regional de base disputada entre os clubes da primeira divisão do estado da Bahia, em fase de grupos e eliminatórias.', g17(('13:30', '10:30')), '''Goleiro: João Lucas, João Mendes
Zagueiro: Luan Mercê, Kaio Raphael, William de Jesus, Davi Alves
Lateral Direito: Dayvisson Batista, Benício, Pedro Henrique
Lateral Esquerdo: Bruno Moura, Bruno Lima
Volante: Bruno Toscano, Samuel Santos, Luiz Henrick, Adriano
Volante / Meia: Ronald
Meia: Erick Bizerra, Benjamin Veiga, Arthur Antônio, Bruno Almeida
Atacante: Luan Henrique, João Arthur, Wellington Victor, Isaac Silva, Davi Capela, André Luiz, Sérgio Santos, Flávio, William de Jesus
Atacante / Centroavante: Cláudio Henrique''', '''Técnico: Allyson Santos
Preparador de Goleiros: Thércio Oliveira
Analista de Desempenho: Ian Coelho
Fisioterapeuta: Vander Caio
Roupeiro: Mailson Santos
Massagista: Jonas Alves''')
base('sub-15', 'Sub-15', 'Baianão Sub-15', 'Competição regional de base disputada entre os clubes da primeira divisão do estado da Bahia, em fase de grupos e eliminatórias.', g17(('15:30', '09:00')).replace('A|Camaçariense|CT Wet\'n Wild|30/08/2026, 15:30', 'A|Camaçariense|CT Wet\'n Wild|30/08/2026, 09:00').replace('H|Jacuipense|Luiz Viana Neto|03/10/2026, 15:30', 'A|Jacuipense|Luiz Viana Neto|03/10/2026, 15:30').replace('H|Jacuipense', 'A|Jacuipense'), '''Goleiro: Pedro Paulo, Matheus, João Guilherme, Davi Lucca
Zagueiro: Miguel, Arthur, Ícaro, Marcos, Hyago
Lateral Direito: Lucas, Ikaro Nascimento
Lateral Esquerdo: Davi José, Levy Araújo, Vitinho
Volante: Thauan, Davi Marinho, Riquelme, Murilo
Meia: Enzo, Paulo Henrique, Jonas, Andrigo
Atacante: Rafael Costa, Isaac, Francisco Souza, Rogério, Marcos Vinícius, Antony''', '''Técnico: Geifer Salles
Preparador de Goleiros: Thércio Oliveira
Aux. Preparação Física: Iure Coelho
Fisioterapeuta: Vander Caio
Supervisor: Ailton Gomes
Massagista: Jonas Alves
Analista de Desempenho: Ian Coelho
Roupeiro: Mailson Santos''')

page('a-base-tourinhos', 'Tourinhos', wrap(head('A Base', 'Tourinhos – Onde nascem os talentos do futuro') + sec('''<div class="pr"><p>O Tourinhos é o projeto oficial de iniciação esportiva do Fluminense de Feira SAF, criado para formar muito mais do que atletas: formar cidadãos preparados para a vida. Voltado para crianças e jovens de até 14 anos, oferece um ambiente seguro, estruturado e altamente profissional, onde o esporte é ferramenta de desenvolvimento físico, social e emocional.</p>
<p>Valores trabalhados: disciplina, respeito, trabalho em equipe, comprometimento e superação.</p>
<h3>Estrutura de clube profissional</h3><p>Campos adequados a cada categoria, materiais de treino de alto padrão, uniformes oficiais, ambiente organizado, seguro e supervisionado, e competições locais e externas de acordo com a categoria — tudo dentro da estrutura do Fluminense de Feira SAF.</p></div>
<div class="bt"><a class="btn r" href="contato.html">Fale com a gente</a><a class="btn o" href="a-base.html">Voltar para A Base</a></div>''')), 'Projeto de iniciação esportiva do Fluminense de Feira.')

# loja
page('loja', 'Loja Oficial', wrap(head('Loja oficial', 'Vista o Touro', 'Camisas, acessórios e produtos oficiais do Fluminense de Feira. Pagamento seguro via InfinitePay · entrega ou retirada.') + sec('<div class="em">Em breve novos produtos na loja oficial.</div><div class="bt" style="margin-top:20px"><a class="btn r" ' + ext(D + '/loja/carrinho') + '>Ver carrinho</a><a class="btn o" ' + ext('https://wa.me/5575976024250?text=Vim%20da%20loja%20online%20e%20preciso%20de%20ajuda') + '>Dúvidas? (75) 97602-4250</a></div>')), 'Produtos oficiais do Fluminense de Feira.')

# socio
plans = [('Raiz do Sertão', '15,00', ['Telemedicina individual', '30% de desconto nos jogos em casa e compra antecipada de ingressos', 'Clube de descontos', '20% de desconto na conta de energia*'], 'cmmwlhv2i0000tn60xxr9454i'),
         ('Touro Valente', '29,90', ['Telemedicina individual', '50% de desconto nos jogos em casa e compra antecipada de ingressos', '10% de desconto na camisa oficial', 'Clube de descontos', '20% de desconto na conta de energia*'], 'cmmwm9hfi0000tnvgjnhefq1u'),
         ('Sertão Soberano', '79,90', ['Telemedicina familiar', 'Entrada gratuita nos jogos em casa (titular + 1 dependente) e compra antecipada', '1 camisa oficial gratuita por ano', 'Clube de descontos', '20% de desconto na conta de energia*'], 'cmmwn6o2w0000tnw4uufaregk')]
pc = ''.join(f'<div class="card{" g" if i == 1 else ""}"><div><span class="eb">Plano</span><h2>{n}</h2><div class="pr2">R$ {p} <small>/mês</small></div><ul style="margin-top:18px">' + ''.join(f'<li>{b}</li>' for b in bs) + f'</ul></div><div><a class="btn" {ext(D + "/socio-torcedor/cadastro?plano=" + pid)}>Escolher plano</a></div></div>' for i, (n, p, bs, pid) in enumerate(plans))
page('socio-torcedor', 'Sócio Torcedor', wrap(head('Sócio Torcedor', 'Transforme sua paixão em atitude.', 'Seja sócio do Fluminense de Feira e ajude a fortalecer o clube dentro e fora de campo.') + sec(f'<div class="pl3">{pc}</div><div class="bt" style="margin-top:28px"><a class="btn o" ' + ext('https://apps.apple.com/br/app/socio-torcedor-touro-do-sertao/id6769593784') + '>App Store</a><a class="btn o" ' + ext('https://play.google.com/store/apps/details?id=br.com.fluminensedefeira.sociotorcedor&pcampaignid=web_share') + '>Google Play</a><a class="btn o" ' + ext('https://wa.me/5575970624250') + '>Dúvidas? (75) 97062-4250</a></div>')), 'Planos e benefícios do sócio torcedor.')

# galeria
page('galeria', 'Galeria', wrap(head('Fotos', 'Galeria', 'Momentos do clube, torcida e bastidores.') + sec('<div class="em">Nenhuma imagem cadastrada no momento.</div>')), 'Imagens do Fluminense de Feira.')

# documentos
U = D + '/api/uploads/'
docs = [('Demonstrativo Financeiro SAF 2025 — DRE', 'saf-2025-dre-ecd-assinado.pdf', '27/05/2026'), ('Demonstrativo Financeiro SAF 2025 — Balanço Patrimonial', 'saf-2025-balanco-patrimonial-ecd-assinado.pdf', '27/05/2026'),
        ('Demonstrativo Financeiro SAF 2024 — DRE', 'saf-2024-dre-ecd-assinado.pdf', '27/05/2026'), ('Demonstrativo Financeiro SAF 2024 — Balanço Patrimonial', 'saf-2024-balanco-patrimonial-ecd-assinado.pdf', '27/05/2026'),
        ('Recibo ECD SAF 2025', 'saf-2025-recibo-ecd.pdf', '27/05/2026'), ('Recibo ECD SAF 2024', 'saf-2024-recibo-ecd.pdf', '27/05/2026')]
inst = [('Conselho Deliberativo — Edital nº 003/2026', '3c35fdee-b61f-4734-bb0d-f18f1bf9fdc6.pdf', '24/11/2026'), ('Novo Estatuto', 'ede8a10d-6537-4b73-8e1f-90bcfb18bf1d.pdf', '18/03/2026'),
        ('Reforma do Estatuto (minuta aprovada no CD)', 'cab45d1b-7bce-41cc-b1e0-4c43196cfec6.pdf', '18/03/2026'), ('Estatuto', '7f190948-5d23-4d37-8961-ef188b08052e.pdf', '18/03/2026'),
        ('Repactuação ADJ', '81cf3997-b344-4cef-ba5a-23443c5fc407.pdf', '18/03/2026'), ('TCD ADJ', '8df5798b-ecb0-4a53-96e3-30ea48416811.pdf', '18/03/2026'),
        ('Notificação Extrajudicial ADJ', 'd26b9fe4-5eca-487b-b3a9-af8464cd4dde.pdf', '18/03/2026'), ('Ofício FBF', '820b2404-8be2-4888-bb60-2e5673a84e76.pdf', '18/03/2026')]
dr = lambda L, c: ''.join(f'<a class="row" {ext(U + f)}><time>{d}</time><div><em>{c}</em><h3>{t}</h3></div><span class="ar">Baixar ↓</span></a>' for t, f, d in L)
page('documentos', 'Documentos oficiais', wrap(head('Transparência', 'Documentos oficiais', 'Acesse documentos, relatórios e informações oficiais do Fluminense de Feira.') + sec('<h2 class="s" style="margin-top:0">Documentos SAF · Financeiro</h2>' + dr(docs, 'Financeiro') + '<h2 class="s">Institucional</h2>' + dr(inst, 'Institucional') + '<p style="margin-top:24px"><a class="lk" ' + ext(D + '/documentos') + '>Ver acervo completo (balancetes, editais, portarias, jurídico) no site oficial →</a></p>')), 'Relatórios e documentos oficiais do Fluminense de Feira.')

# contato
form = lambda extra: f'<form class="f" action="mailto:imprensa@core3.com.br" method="post" enctype="text/plain"><input name="Nome" placeholder="Nome *" required><input name="E-mail" type="email" placeholder="E-mail *" required>{extra}<textarea name="Mensagem" rows="5" placeholder="Mensagem *" required></textarea><button class="btn r" type="submit">Enviar mensagem</button></form>'
page('contato', 'Contato', wrap(head('Fale conosco', 'Contato', 'Aqui, o torcedor tem voz. Escolha o setor e envie sua mensagem — retornaremos o mais breve possível.') + sec('<div class="two"><div>' + form('<select name="Setor"><option>Administração</option><option>Futebol</option><option>Marketing</option></select>') + '</div><div class="card"><div><span class="eb">Informações de contato</span><dl class="i" style="margin-top:18px"><dt>Endereço</dt><dd>R. Exede, 1220</dd><dt>Bairro</dt><dd>Novo Horizonte</dd><dt>CEP</dt><dd>44036-642</dd><dt>Cidade / Estado</dt><dd>Feira de Santana - BA</dd><dt>Telefone</dt><dd>(75) 3023-7350</dd><dt>E-mail</dt><dd>imprensa@core3.com.br</dd></dl></div></div></div>')), 'Fale com o Fluminense de Feira.')

# parceiros
pbody = head('Patrocínio', 'Seja parceiro do Fluminense de Feira', 'Associe sua marca a um clube com tradição, visibilidade e conexão direta com milhares de torcedores.') + sec('<a class="btn o" ' + ext(D + '/media-kit.pdf') + '>Baixar media kit (PDF)</a><h2 class="s">Fale com o comercial</h2>' + form('<input name="Empresa" placeholder="Empresa"><input name="Telefone" placeholder="Telefone">').replace('Enviar mensagem', 'Quero ser patrocinador')) + parceiros_sec.replace('padding-top:0', 'padding-top:24px')
page('parceiros', 'Seja parceiro', wrap(pbody), 'Patrocine o Fluminense de Feira.')

open(R + '/README.md', 'w', encoding='utf-8').write('# Fluminense de Feira — site estático\n\nPáginas HTML geradas a partir do conteúdo de fluminensedefeira.com.br no estilo de `fluminense-de-feira.html`.\n\n- Abrir `index.html` no navegador (sem build).\n- Estilo compartilhado em `assets/style.css`.\n- `build.py` regenera tudo (requer o HTML de referência).\n- Imagens (logos de parceiros) são carregadas do site oficial.\n')
shutil.copy('/home/claude/build.py', R + '/build.py')
os.makedirs('/mnt/user-data/outputs', exist_ok=True)
z = '/mnt/user-data/outputs/fluminense-de-feira-repo.zip'
if os.path.exists(z): os.remove(z)
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    for root, _, fs in os.walk(R):
        for n in fs:
            p = os.path.join(root, n); f.write(p, os.path.relpath(p, '/home/claude'))
print(sorted(os.listdir(R)))
