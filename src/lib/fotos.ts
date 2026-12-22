export interface SitePhoto {
  base: string;
  widths: [number, number];
  alt: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  focus?: string;
}

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;
const cc = (code: string) => `https://creativecommons.org/licenses/${code}/`;
const UNSPLASH = { license: 'Licença Unsplash', licenseUrl: 'https://unsplash.com/pt-br/licen%C3%A7a' };

export const PHOTOS = {
  itauna: {
    base: '/fotos/itauna',
    widths: [960, 1920],
    alt: 'Praia de Itaúna vista do morro, com as ondas chegando na areia e no molhe de pedras',
    title: 'Praia de Itaúna',
    author: 'Roger Brock',
    license: 'CC BY-SA 4.0',
    licenseUrl: cc('by-sa/4.0'),
    source: commons('SaquaremaFozLagoa.jpg'),
    focus: '64% 50%',
  },
  barrinha: {
    base: '/fotos/barrinha',
    widths: [960, 1920],
    alt: 'Barrinha em dia de sol, com a areia cheia e gente na água verde do canal',
    title: 'Barrinha',
    author: 'Jorge Paqueta',
    license: 'CC BY-SA 3.0',
    licenseUrl: cc('by-sa/3.0'),
    source: commons('SAQUAREMA_14.JPG'),
    focus: '42% 50%',
  },
  vila: {
    base: '/fotos/vila',
    widths: [960, 1920],
    alt: 'Igreja de Nossa Senhora de Nazareth no alto do morro, ao entardecer',
    title: 'Igreja e Praia da Vila ao entardecer',
    author: 'Cleo Fernando Martins Machado',
    license: 'CC BY-SA 3.0',
    licenseUrl: cc('by-sa/3.0'),
    source: commons('Igreja_de_N%C2%AA_Sra_de_Nazareth,_Saquarema_-_Entardecer.jpg'),
    focus: '20% 50%',
  },
  jacone: {
    base: '/fotos/jacone',
    widths: [960, 1920],
    alt: 'Pedras cobertas de musgo na beira do mar, na Praia de Jaconé',
    title: 'Pedras na Praia de Jaconé',
    author: 'Vitor Manoel Rodrigues do Nascimento',
    license: 'CC BY-SA 4.0',
    licenseUrl: cc('by-sa/4.0'),
    source: commons('Darwin_Beachrocks_at_Jacon%C3%A9_Beach_-_Rio_de_Janeiro(2).jpg'),
    focus: '52% 60%',
  },
  lagoa: {
    base: '/fotos/lagoa',
    widths: [960, 1920],
    alt: 'Barquinho branco parado na lagoa de Saquarema, com o morro da igreja ao fundo',
    title: 'Lagoa de Saquarema',
    author: 'Marinelson Almeida',
    license: 'CC BY 2.0',
    licenseUrl: cc('by/2.0'),
    source: commons('Saquarema_-_IMG_0353_(25798357086).jpg'),
    focus: '41% 60%',
  },
  igreja: {
    base: '/igreja_saquarema',
    widths: [960, 1920],
    alt: 'Igreja de Nossa Senhora de Nazareth, branca, contra o céu azul de Saquarema',
    title: 'Igreja de Nossa Senhora de Nazareth',
    author: 'Halley Pacheco de Oliveira',
    license: 'CC BY-SA 3.0',
    licenseUrl: cc('by-sa/3.0'),
    source: commons('Lateral_da_Igreja_Nossa_Senhora_de_Nazar%C3%A9_em_Saquarema.jpg'),
  },
  igrejaDentro: {
    base: '/fotos/igreja-interior',
    widths: [800, 1600],
    alt: 'Interior da igreja, com bancos de madeira e o altar branco e dourado ao fundo',
    title: 'Interior da igreja',
    author: 'Halley Pacheco de Oliveira',
    license: 'CC BY-SA 3.0',
    licenseUrl: cc('by-sa/3.0'),
    source: commons('Interior_da_Igreja_Nossa_Senhora_de_Nazar%C3%A9_em_Saquarema.jpg'),
  },
  vistaVila: {
    base: '/fotos/vista-vila',
    widths: [800, 1600],
    alt: 'Praia da Vila e a cidade vistas do alto da igreja',
    title: 'Vista do alto da igreja',
    author: 'Cesar Cardoso',
    license: 'CC BY 2.0',
    licenseUrl: cc('by/2.0'),
    source: commons('Saquarema_do_alto_da_Igreja_N._Sra._de_Nazar%C3%A9_(6372010401).jpg'),
  },
  vilatur: {
    base: '/fotos/vilatur',
    widths: [800, 1600],
    alt: 'Banhistas na beira do mar em Vilatur',
    title: 'Sol e mar em Vilatur',
    author: 'Juh oliveira87',
    license: 'CC BY-SA 3.0',
    licenseUrl: cc('by-sa/3.0'),
    source: commons('Sol_e_mar_em_Vilatur.JPG'),
    focus: '60% 60%',
  },
  igrejaTarde: {
    base: '/fotos/igreja-tarde',
    widths: [960, 1920],
    alt: 'Silhueta da igreja no alto do morro, com o céu alaranjado',
    title: 'Igreja no fim da tarde',
    author: 'Yasmin Gomes',
    ...UNSPLASH,
    source: 'https://unsplash.com/pt-br/fotografias/Tbhnyj5wmlI',
  },
  porDoSol: {
    base: '/fotos/por-do-sol',
    widths: [960, 1920],
    alt: 'Céu vermelho e roxo do fim da tarde sobre a praia de Saquarema',
    title: 'Pôr do sol em Saquarema',
    author: 'João Guilherme Soares Dias',
    ...UNSPLASH,
    source: 'https://unsplash.com/pt-br/fotografias/vsP0mh1VsgU',
  },
  enseada: {
    base: '/fotos/enseada',
    widths: [960, 1920],
    alt: 'Onda alcançando a areia numa praia de Saquarema ao anoitecer',
    title: 'Praia ao anoitecer',
    author: 'Shot by Cerqueira',
    ...UNSPLASH,
    source: 'https://unsplash.com/pt-br/fotografias/yDXZMlqu4XM',
    focus: '45% 70%',
  },
  surfista: {
    base: '/fotos/surfista',
    widths: [640, 1280],
    alt: 'Surfista no mar de Saquarema ao pôr do sol',
    title: 'Surfe ao pôr do sol',
    author: 'Lukas Souza',
    ...UNSPLASH,
    source: 'https://unsplash.com/pt-br/fotografias/Ua3guhCK0MI',
    focus: '30% 62%',
  },
  caminhada: {
    base: '/fotos/caminhada',
    widths: [640, 1280],
    alt: 'Pessoa andando na beira do mar em Saquarema, ao pôr do sol',
    title: 'Caminhada na praia',
    author: 'Lukas Souza',
    ...UNSPLASH,
    source: 'https://unsplash.com/pt-br/fotografias/1_MTOTpBgvE',
    focus: '30% 70%',
  },
} satisfies Record<string, SitePhoto>;

export type PhotoId = keyof typeof PHOTOS;

export const photoUrl = (photo: SitePhoto, size: 0 | 1): string => `${photo.base}-${photo.widths[size]}.webp`;

const BEACH_PHOTOS: Record<string, PhotoId> = {
  itauna: 'itauna',
  barrinha: 'barrinha',
  vila: 'vila',
  jacone: 'jacone',
  lagoa: 'lagoa',
};
export const beachPhoto = (slug: string): PhotoId | undefined => BEACH_PHOTOS[slug];
