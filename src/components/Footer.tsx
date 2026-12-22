import React from 'react';
import { PHOTOS, type SitePhoto } from '../lib/fotos';
import { SaquaOnLogo } from './Logo';

interface FooterProps {
  onOpenMerchantModal: () => void;
  onOpenAppPreview: () => void;
}

const LagoonShore: React.FC = () => (
  <div className="relative" aria-hidden="true">
    <svg viewBox="0 0 1440 130" preserveAspectRatio="none" className="block h-24 w-full md:h-32">
      <path
        d="M0 34C130 12 250 58 420 46S700 6 880 24s300 44 560 6V130H0Z"
        style={{ fill: 'var(--areia-molhada)' }}
      />
      <path
        d="M0 52C130 30 250 74 420 64S700 26 880 42s300 44 560 8V130H0Z"
        style={{ fill: 'var(--lagoa-rasa)' }}
      />
      <path
        d="M0 98C140 78 280 116 440 104S720 72 900 88s300 36 540 10V131H0Z"
        style={{ fill: 'var(--lagoa)' }}
      />
    </svg>
    <svg viewBox="-60 -80 120 160" className="absolute right-[9%] bottom-0 h-24 rotate-[58deg] overflow-visible md:h-28">
      <path d="M0-66C19-46 25-8 22 34Q19 50 0 50Q-19 50-22 34C-25-8-19-46 0-66Z" fill="#04222c" opacity=".35" transform="translate(9 7)" />
      <path d="M0-66C19-46 25-8 22 34Q19 50 0 50Q-19 50-22 34C-25-8-19-46 0-66Z" fill="#fff" />
      <path d="M0-50C13-34 18-6 16 30Q14 41 0 41Q-14 41-16 30C-18-6-13-34 0-50Z" fill="#C9B48C" />
      <path d="M-16-12H16V-3H-16ZM-17 18H17V27H-17Z" fill="#fff" />
    </svg>
  </div>
);

export const Footer: React.FC<FooterProps> = ({ onOpenMerchantModal, onOpenAppPreview }) => {
  const link = 'inline-block cursor-pointer py-1 text-left decoration-2 underline-offset-4 hover:underline';
  const heading = 'mb-3 font-display text-xl font-bold';

  return (
    <footer className="sobre-mar mt-auto text-white">
      <LagoonShore />
      <div className="bg-lagoa pt-10 pb-28 min-[1080px]:pb-12">
        <div className="lado grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1.2fr]">
          <div>
            <SaquaOnLogo variant="full" size="md" inverted />
            <p className="mt-5 max-w-[34em]">
              A plataforma digital oficial para centralização de informações marítimas, meteorológicas, comerciais e
              esportivas do município de Saquarema (RJ). Desenvolvida para fortalecer o turismo sustentável e impulsionar
              a economia local.
            </p>
            <p className="mt-5">Saquarema, Região dos Lagos, Rio de Janeiro</p>
            <p>contato@saquaon.com.br</p>
          </div>

          <div>
            <h2 className={heading}>Navegação</h2>
            <ul>
              <li><a href="#/mar" className={link}>Mar agora</a></li>
              <li><a href="#encontre-sua-praia" className={link}>Achar minha praia</a></li>
              <li><a href="#/quiosques" className={link}>Quiosques e mapa</a></li>
              <li><a href="#/eventos" className={link}>Eventos e WSL</a></li>
              <li><a href="#/comunidade" className={link}>Comunidade</a></li>
              <li><a href="#/historia" className={link}>História</a></li>
              <li><button type="button" onClick={onOpenAppPreview} className={link}>Alertas de boas ondas</button></li>
            </ul>
          </div>

          <div>
            <h2 className={heading}>Para empresas</h2>
            <ul>
              <li><button type="button" onClick={onOpenMerchantModal} className={`${link} font-bold`}>Cadastrar estabelecimento</button></li>
              <li><a href="#/comerciantes" className={link}>Planos de impulsionamento</a></li>
              <li><a href="#/comerciantes" className={link}>Simulador de faturamento</a></li>
              <li className="py-1">Apoio a ambulantes credenciados</li>
              <li className="py-1">Parcerias com pousadas e escolas</li>
            </ul>
          </div>

          <div>
            <h2 className={heading}>Emergência</h2>
            <a href="tel:193" className="group block">
              <span className="block font-display text-6xl leading-none font-extrabold text-sol">193</span>
              <span className="mt-1 block group-hover:underline">Bombeiros e guarda-vidas</span>
            </a>
            <a href="tel:199" className="group mt-5 block">
              <span className="block font-display text-6xl leading-none font-extrabold text-sol">199</span>
              <span className="mt-1 block group-hover:underline">Defesa Civil de Saquarema</span>
            </a>
          </div>
        </div>

        <div className="lado mt-12">
          <details className="border-t border-white/30 pt-5">
            <summary className="w-fit cursor-pointer font-bold underline-offset-4 hover:underline">Créditos das fotos</summary>
            <p className="mt-3 max-w-[60em]">
              Fotos reais de Saquarema, recortadas e com cor e tamanho ajustados para o site. As versões ajustadas seguem a
              mesma licença da original.
            </p>
            <ul className="mt-3 grid gap-x-10 gap-y-1.5 md:grid-cols-2">
              {(Object.values(PHOTOS) as SitePhoto[]).map((p) => (
                <li key={p.base}>
                  <a href={p.source} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    {p.title}
                  </a>
                  , de {p.author} (
                  <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    {p.license}
                  </a>
                  )
                </li>
              ))}
            </ul>
          </details>

          <div className="mt-5 flex flex-wrap justify-between gap-x-10 gap-y-3 border-t border-white/30 pt-5 text-sm">
            <p className="max-w-[44em]">
              Projeto concebido academicamente pela <strong>Universidade de Vassouras</strong> (Práticas Extensionistas
              Integradoras III) sob as diretrizes da <strong>LGPD</strong> (Lei 13.709/2018).
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              <li>
                <a href="https://www.saquarema.rj.gov.br/" target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  Prefeitura de Saquarema
                </a>
              </li>
              <li>Privacidade Protegida</li>
              <li>Termos de Uso</li>
              <li>© {new Date().getFullYear()} SAQUA ON</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};
