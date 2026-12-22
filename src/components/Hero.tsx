import React from 'react';
import { CATEGORIES, categoryHash } from '../lib/categories';
import { SeaNow } from './SeaNow';
import { Umbrella } from './Umbrella';

export const Hero: React.FC = () => (
  <SeaNow
    beachId="itauna"
    where="em Itaúna"
    fallbackTitle="Viva a verdadeira Saquarema."
    action={
      <a href="#/mar" className="botao mt-6">
        Ver todas as praias
      </a>
    }
  >
    <div className="areia-pergunta lado">
      <div>
        <h2 className="titulo-menor">O que você procura na praia?</h2>
        <p className="mt-3">Veja como está o mar, escolha onde comer e descubra o que acontece hoje. Feito por quem é daqui.</p>
      </div>
      <ul className="sois abre">
        {CATEGORIES.map((c, i) => (
          <li key={c.id}>
            <a href={categoryHash(c)}>
              <Umbrella color={c.color} turn={c.turn} thing={c.thing} delay={0.12 * i} />
              {c.plural}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </SeaNow>
);
