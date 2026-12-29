import type { IncomingMessage, ServerResponse } from 'node:http';
import type { EventNews, EventNewsReport } from '../src/types';

interface Noticia {
  titulo: string;
  link: string;
  fonte: string;
  publicadaEm: string;
  texto: string;
}

const DIAS_DE_BUSCA = 45;
const DIAS_SEM_DATA = 21;
const TEMPO_LIMITE_MS = 9000;
const CACHE_SEGUNDOS = 30 * 60;
const CACHE_COM_FALHA_SEGUNDOS = 2 * 60;

const PREFEITURA = 'https://www.saquarema.rj.gov.br/';

const ENTIDADES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', ordm: 'º', ordf: 'ª',
};

const decodificar = (s: string) =>
  s
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (tudo, nome: string) => ENTIDADES[nome.toLowerCase()] ?? tudo);

const limpar = (html: string) =>
  decodificar(html.replace(/<(script|style|figcaption)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();

const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const somarDias = (data: string, dias: number) => new Date(Date.parse(data) + dias * 864e5).toISOString().slice(0, 10);
const diaDaSemana = (data: string) => new Date(data).getUTCDay();
const hojeEmSaquarema = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

function montarData(ano: number, mes: number, dia: number): string | null {
  const t = new Date(Date.UTC(ano, mes - 1, dia));
  return t.getUTCMonth() === mes - 1 && t.getUTCDate() === dia ? t.toISOString().slice(0, 10) : null;
}

function resolverAno(publicada: string, mes: number, dia: number, ano?: string): string | null {
  if (ano) return montarData(ano.length === 2 ? 2000 + Number(ano) : Number(ano), mes, dia);
  const base = Number(publicada.slice(0, 4));
  const limite = somarDias(publicada, -60);
  return [base - 1, base, base + 1].map((a) => montarData(a, mes, dia)).find((d) => d !== null && d >= limite) ?? null;
}

function resolverDiaDaSemana(publicada: string, semana: number, dia: number): string | null {
  for (let i = 0; i <= 45; i++) {
    for (const data of [somarDias(publicada, i), somarDias(publicada, -i)]) {
      if (Number(data.slice(8)) === dia && diaDaSemana(data) === semana) return data;
    }
  }
  return null;
}

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];

const DIA = '(\\d{1,2})[ºo°]?';
const MES = `(${MESES.join('|')})`;
const ANO = '(?: de (\\d{4}))?';
const DIA_SEMANA = `(${SEMANA.join('|')})(?:-feira)?`;
const ATE = ' (?:a|ate|e|ao)(?: o| a)?(?: dia)? ';

interface Periodo {
  inicio: string | null;
  fim: string;
}
interface DataAchada extends Periodo {
  posicao: number;
  texto: string;
  pontos: number;
  vaga: boolean;
}

const periodo = (inicio: string | null, fim: string | null): Periodo | null =>
  inicio && fim && fim >= inicio ? { inicio, fim } : null;
const umDia = (d: string | null) => periodo(d, d);
const mesDe = (nome: string) => MESES.indexOf(nome) + 1;

const FORMATOS: { regex: RegExp; pontos: number; vaga?: boolean; ler: (m: RegExpMatchArray, pub: string) => Periodo | null }[] = [
  {
    regex: new RegExp(`\\b${DIA} de ${MES}${ANO}${ATE}${DIA} de ${MES}${ANO}`, 'g'),
    pontos: 3.5,
    ler: (m, pub) => {
      const fim = resolverAno(pub, mesDe(m[5]), Number(m[4]), m[6]);
      const anoFim = fim ? Number(fim.slice(0, 4)) : 0;
      const anoInicio = m[3] ?? (m[6] ? String(mesDe(m[2]) > mesDe(m[5]) ? anoFim - 1 : anoFim) : undefined);
      return periodo(resolverAno(pub, mesDe(m[2]), Number(m[1]), anoInicio), fim);
    },
  },
  {
    regex: new RegExp(`\\b${DIA}(?:, \\d{1,2})*${ATE}${DIA} de ${MES}${ANO}`, 'g'),
    pontos: 3.5,
    ler: (m, pub) => periodo(resolverAno(pub, mesDe(m[3]), Number(m[1]), m[4]), resolverAno(pub, mesDe(m[3]), Number(m[2]), m[4])),
  },
  {
    regex: new RegExp(`\\b${DIA} de ${MES}${ANO}`, 'g'),
    pontos: 2,
    ler: (m, pub) => umDia(resolverAno(pub, mesDe(m[2]), Number(m[1]), m[3])),
  },
  {
    regex: new RegExp(`\\b${DIA_SEMANA} \\((\\d{1,2})\\)${ATE}${DIA_SEMANA} \\((\\d{1,2})\\)`, 'g'),
    pontos: 3,
    ler: (m, pub) =>
      periodo(resolverDiaDaSemana(pub, SEMANA.indexOf(m[1]), Number(m[2])), resolverDiaDaSemana(pub, SEMANA.indexOf(m[3]), Number(m[4]))),
  },
  {
    regex: new RegExp(`\\b${DIA_SEMANA} \\((\\d{1,2})\\)`, 'g'),
    pontos: 1.5,
    ler: (m, pub) => umDia(resolverDiaDaSemana(pub, SEMANA.indexOf(m[1]), Number(m[2]))),
  },
  {
    regex: new RegExp(`(?<![\\d/])(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?${ATE}(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\d/])`, 'g'),
    pontos: 3.5,
    ler: (m, pub) => periodo(resolverAno(pub, Number(m[2]), Number(m[1]), m[3]), resolverAno(pub, Number(m[5]), Number(m[4]), m[6])),
  },
  {
    regex: /(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g,
    pontos: 2,
    ler: (m, pub) => umDia(resolverAno(pub, Number(m[2]), Number(m[1]), m[3])),
  },
  {
    regex: new RegExp(`\\b(?:neste|nesta|proximo|proxima) ${DIA_SEMANA}\\b`, 'g'),
    pontos: 0.5,
    vaga: true,
    ler: (m, pub) => umDia(somarDias(pub, (SEMANA.indexOf(m[1]) - diaDaSemana(pub) + 7) % 7)),
  },
];

const FALA_DE_EVENTO = /acontec|realiz|sera |comeca|inicia|abertura|programac|show|apresent|palco|a partir d|as \d{1,2}|\d{1,2}h/;
const FALA_DE_PRAZO = /inscri|matricul|prazo|edital|decreto|\blei\b|nascid|fundad|desde|edicao passada|ano passado|vencimento/;

function acharDatas(titulo: string, corpo: string, publicada: string): DataAchada[] {
  const original = `${titulo}. ${corpo}`;
  const base = [...original].map((c) => (simples(c) || ' ').slice(0, 1).padEnd(c.length)).join('');
  let resta = base;
  const achadas: DataAchada[] = [];

  for (const { regex, pontos, vaga = false, ler } of FORMATOS) {
    for (const m of resta.matchAll(regex)) {
      const [inicioTrecho, fimTrecho] = [m.index, m.index + m[0].length];
      resta = resta.slice(0, inicioTrecho) + ' '.repeat(m[0].length) + resta.slice(fimTrecho);
      const lido = ler(m, publicada);
      if (!lido) continue;

      const antes = base.slice(Math.max(0, inicioTrecho - 80), inicioTrecho);
      const perto = base.slice(Math.max(0, inicioTrecho - 80), fimTrecho + 60);
      const soAte = lido.inicio === lido.fim && /\bate(?: o)?(?: dia)? $/.test(antes);
      achadas.push({
        inicio: soAte ? null : lido.inicio,
        fim: lido.fim,
        posicao: inicioTrecho,
        texto: (soAte ? 'até ' : '') + original.slice(inicioTrecho, fimTrecho),
        vaga,
        pontos:
          pontos +
          (inicioTrecho < titulo.length ? 3 : 1 - inicioTrecho / base.length) +
          (FALA_DE_EVENTO.test(perto) ? 1 : 0) -
          (FALA_DE_PRAZO.test(antes) ? 3 : 0),
      });
    }
  }
  return achadas;
}

function escolherData(titulo: string, corpo: string, publicada: string): { data: DataAchada | null; passou: boolean } {
  const todas = acharDatas(titulo, corpo, publicada).filter((d) => d.fim > somarDias(publicada, -60) && d.fim < somarDias(publicada, 400));
  const exatas = todas.filter((d) => !d.vaga);
  const datas = exatas.length > 0 ? exatas : todas;

  const futuras = datas.filter((d) => d.fim > publicada);
  const opcoes = futuras.length > 0 ? futuras : datas.filter((d) => d.fim === publicada);
  if (opcoes.length === 0) return { data: null, passou: datas.length > 0 };

  const nota = (d: DataAchada) => d.pontos + 0.5 * (opcoes.filter((o) => o.inicio === d.inicio && o.fim === d.fim).length - 1);
  const melhor = opcoes.reduce((a, b) => (nota(b) > nota(a) ? b : a));
  if (!melhor.inicio) return { data: melhor, passou: false };

  const dias = new Map(futuras.filter((d) => d.inicio === d.fim).map((d) => [d.fim, d]));
  let [primeira, ultima] = [melhor, melhor];
  for (let d = dias.get(somarDias(ultima.fim, 1)); d; d = dias.get(somarDias(d.fim, 1))) ultima = d;
  for (let d = dias.get(somarDias(melhor.inicio, -1)); d; d = dias.get(somarDias(d.fim, -1))) primeira = d;
  const texto = primeira === ultima ? melhor.texto : `${primeira.texto} … ${ultima.texto}`;
  return { data: { ...melhor, inicio: primeira.inicio, fim: ultima.fim, texto }, passou: false };
}

const PARECE_EVENTO = new RegExp(
  `\\b(?:${[
    'shows?', 'festiva(?:l|is)', 'reveillon', 'natal', 'carnaval', 'blocos?', 'festas?', 'festejos', 'arraia', 'juninas?',
    'feiras?', 'exposic(?:ao|oes)', 'mostra (?:de|do|da|cultural)', 'encontro', 'forum', 'congresso', 'seminario', 'palestra', 'oficinas?', 'workshop',
    'campeonato', 'torneio', 'copa', 'etapa', 'mundial de', 'circuito', 'corrida', 'maratona', 'travessia', 'regata', 'cavalgada',
    'rodeio', 'desfile', 'procissao', 'missas?', 'romaria', 'concerto', 'recital', 'coral', 'corais', 'bandas?', 'orquestra',
    'ballet', 'bale', 'teatro', 'espetaculo', 'apresentac(?:ao|oes)', 'se apresenta', 'documentario', 'cinema', 'sarau', 'baile',
    'aniversario', 'virada cultural', 'musica', 'gastronomic[oa]', 'surfe?', 'futevolei', 'mutirao', 'adocao', 'atrac(?:ao|oes)',
    'programacao',
  ].join('|')})\\b`
);
const NAO_E_EVENTO = new RegExp(
  [
    'previsao do tempo', 'chuva', 'temporal', 'tempestade', 'alerta', 'temperatura', '°c', 'edita(?:l|is)', 'concurso', 'processo seletivo',
    '\\bvagas\\b', 'matricula', 'cadastro', 'creche', 'resultado', 'gabarito', 'policia', '\\bpres[oa]s?\\b', '\\bprende', 'trafico',
    '\\bmort[eo]s?\\b', '\\bmorre', 'acidente', 'eleic', 'eleitor', 'candidat', 'repasse', 'licitac', 'aviso de pauta', 'desistencia',
    'cancelad[oa]', 'encerra', '\\bconquista', '\\bobras?\\b', 'interdi', 'transito',
  ].join('|')
);
const EM_SAQUAREMA = /saquarema|bacaxa|jacone|itauna|sampaio correa|vilatur/;

function pareceEvento(n: Noticia): boolean {
  const t = simples(n.titulo);
  return PARECE_EVENTO.test(t) && !NAO_E_EVENTO.test(t) && (n.link.startsWith(PREFEITURA) || EM_SAQUAREMA.test(t));
}

export function lerEvento(n: Noticia, hoje: string): EventNews | null {
  if (!pareceEvento(n)) return null;
  const { data, passou } = escolherData(n.titulo, n.texto, n.publicadaEm);
  if (passou || (data && data.fim < hoje)) return null;
  if (!data && n.publicadaEm < somarDias(hoje, -DIAS_SEM_DATA)) return null;
  return {
    title: n.titulo,
    link: n.link,
    source: n.fonte,
    publishedAt: n.publicadaEm,
    startDate: data?.inicio ?? null,
    endDate: data?.fim ?? null,
    dateText: data?.texto ?? null,
  };
}

async function baixar(url: string): Promise<Response> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AgendaCultural/1.0)' },
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} respondeu ${res.status}`);
  return res;
}

async function lerPrefeitura(): Promise<Noticia[]> {
  const paginas = await Promise.allSettled([1, 2, 3, 4, 5].map(async (p) => (await baixar(`${PREFEITURA}feed/?paged=${p}`)).text()));
  const xml = paginas.map((p) => (p.status === 'fulfilled' ? p.value : '')).join('');
  if (!xml) throw new Error('RSS da Prefeitura fora do ar');

  const campo = (item: string, nome: string) =>
    (item.match(new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`))?.[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, '');
  const noticias = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => ({
      titulo: limpar(campo(item, 'title')),
      link: campo(item, 'link').trim(),
      fonte: 'Prefeitura',
      publicadaEm: new Date(campo(item, 'pubDate')).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }),
      texto: limpar(campo(item, 'description')),
    }))
    .filter((n) => n.link.startsWith(PREFEITURA));

  await Promise.all(
    noticias.filter(pareceEvento).slice(0, 15).map(async (n) => {
      try {
        const html = await (await baixar(n.link)).text();
        const corpo = html.split('article-content-inner">')[1]?.split(/<!-- ARTICLE CONTENT : end|<\/article>/)[0];
        if (corpo) n.texto = limpar(corpo);
      } catch {}
    })
  );
  return noticias;
}

const lerPortal = (fonte: string, site: string) => async (desde: string): Promise<Noticia[]> => {
  const url = `https://${site}/wp-json/wp/v2/posts?search=saquarema&after=${desde}T00:00:00&per_page=50&_fields=date,link,title,content`;
  const posts = (await (await baixar(url)).json()) as {
    date: string;
    link: string;
    title: { rendered: string };
    content: { rendered: string };
  }[];
  return posts
    .filter((p) => p.link.startsWith(`https://${site}/`))
    .map((p) => ({ titulo: limpar(p.title.rendered), link: p.link, fonte, publicadaEm: p.date.slice(0, 10), texto: limpar(p.content.rendered) }));
};

const FONTES: { nome: string; ler: (desde: string) => Promise<Noticia[]> }[] = [
  { nome: 'Prefeitura', ler: lerPrefeitura },
  { nome: 'ErreJota Notícias', ler: lerPortal('ErreJota Notícias', 'errejotanoticias.com.br') },
  { nome: 'Folha do Leste', ler: lerPortal('Folha do Leste', 'folhadoleste.com.br') },
];

export const config = { maxDuration: 30 };

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const responder = (status: number, corpo: unknown, cache: string) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(corpo));
  };

  if (req.method !== 'GET' || req.url?.includes('?')) return responder(400, { error: 'Use GET /api/noticias, sem parâmetros.' }, 'no-store');

  const hoje = hojeEmSaquarema();
  const desde = somarDias(hoje, -DIAS_DE_BUSCA);
  const respostas = await Promise.allSettled(FONTES.map((f) => f.ler(desde)));
  const falhas = FONTES.filter((_, i) => respostas[i].status === 'rejected').map((f) => f.nome);
  respostas.forEach((r, i) => r.status === 'rejected' && console.warn(`[noticias] ${FONTES[i].nome}:`, r.reason));
  if (falhas.length === FONTES.length) return responder(502, { error: 'Nenhum portal respondeu.' }, 'no-store');

  const itens = respostas
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n.publicadaEm) && n.publicadaEm >= desde)
    .map((n) => lerEvento(n, hoje))
    .filter((e) => e !== null)
    .sort((a, b) => (a.startDate ?? a.endDate ?? '9999').localeCompare(b.startDate ?? b.endDate ?? '9999'));

  const relatorio: EventNewsReport = { items: itens, fetchedAt: new Date().toISOString(), failed: falhas };
  responder(200, relatorio, `public, max-age=0, s-maxage=${falhas.length > 0 ? CACHE_COM_FALHA_SEGUNDOS : CACHE_SEGUNDOS}`);
}
