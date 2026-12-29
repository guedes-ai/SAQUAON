# SAQUA ON

Guia digital das praias de Saquarema (RJ). Mostra como está o mar agora, reúne quiosques e comerciantes, divulga eventos e tem uma comunidade onde moradores e turistas trocam dicas e fotos.

**Site no ar:** https://saquaon-two.vercel.app

Projeto acadêmico da Universidade de Vassouras, na disciplina Práticas Extensionistas Integradoras III.

## O que o site tem

O visual é a praia de Saquarema vista de cima: mar em movimento, areia e guarda-sóis. O tema escuro é a mesma praia à noite.

**Para quem visita**

- **Início:** altura das ondas de agora em Itaúna, mapa da orla, quiosques em alta e próximas datas da agenda.
- **Mar:** ondas, vento, maré e temperatura de cada praia, com previsão que se atualiza sozinha, e uma busca de praia pelo que a pessoa quer fazer.
- **Quiosques:** quiosques, restaurantes, escolas de surf, pousadas e ambulantes, com filtros, favoritos e avaliações. A página tem duas abas: **Lista**, com os lugares em duas colunas (uma no celular), e **Mapa**. Cada tipo de lugar é um guarda-sol de uma cor, igual nas duas.
- **Eventos:** agenda da cidade e contagem regressiva para a etapa da WSL.
- **Comunidade:** publicações com foto, reações, comentários e denúncias.
- **História:** a Igreja de Nossa Senhora de Nazareth.
- Cadastro e login (turista, morador ou comerciante), com recuperação de senha.

**Para comerciantes**

- Cadastro do estabelecimento no plano Gratuito, Pro ou Master.
- Edição pelo próprio site: dados, fotos, cardápio ou serviços, promoções e eventos. No computador, o cartão da vitrine aparece ao lado e muda enquanto a pessoa edita.
- Estatísticas de visitas e cliques nos planos Pro e Master.

**Para administradores**

- Painel no menu da conta, com resumo, eventos, denúncias, estabelecimentos e usuários.
- O site procura eventos nas notícias e sugere. Também avisa quando a data de um evento da agenda muda. Só vale o que o administrador aprovar.

## Tecnologias

| Parte | O que usa |
|---|---|
| Site | React 19, TypeScript, Vite 6 e Tailwind CSS 4 |
| Banco, login e fotos | Supabase (PostgreSQL com regras de segurança por linha) |
| Mapa | Leaflet com OpenStreetMap, sem chave |
| Previsão do mar e do tempo | Open-Meteo, sem chave (gratuito só para uso não comercial) |
| Mar animado | WebGL, desenhado pelo próprio site |
| Hospedagem e busca de notícias | Vercel |
| CAPTCHA (opcional) | Cloudflare Turnstile |

## Como rodar no computador

Você precisa do Node.js 22.12 ou mais novo e do acesso a um projeto no Supabase.

1. Baixe o projeto no GitHub (botão **Code → Download ZIP**), extraia e abra o terminal na pasta que tem o arquivo `package.json`.
2. Instale as bibliotecas:

   ```
   npm install
   ```

3. O arquivo `.env` não vem no `.zip`. Crie o seu a partir do exemplo e preencha as duas primeiras linhas (veja a próxima seção):

   ```
   copy .env.example .env
   ```

4. Ligue o site e abra http://localhost:3000:

   ```
   npm run dev
   ```

Sempre que mudar o `.env`, pare o servidor com Ctrl+C e rode `npm run dev` de novo. Não abra o `index.html` com duplo clique: o site precisa do servidor.

| Comando | O que faz |
|---|---|
| `npm run dev` | liga o site no seu computador |
| `npm run build` | monta a versão final na pasta `dist/` |
| `npm run preview` | mostra a versão montada (sem a busca de notícias) |
| `npm run lint` | procura erros de TypeScript |

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `VITE_SUPABASE_URL` | Sim | endereço do projeto, no formato `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Sim | chave pública do projeto (a `anon` ou a que começa com `sb_publishable_`) |
| `VITE_TURNSTILE_SITE_KEY` | Não | liga o CAPTCHA |

- Escreva sem aspas e sem espaço em volta do `=`.
- Use só a chave pública. **Nunca coloque a `service_role` nem a `secret`.**
- O `.env` não vai para o GitHub, porque está no `.gitignore`.

## Banco de dados (Supabase)

Em um projeto novo, abra o **SQL Editor** e rode os arquivos da pasta `supabase/` uma única vez, nesta ordem:

| Ordem | Arquivo | O que faz | Como saber se já rodou |
|---|---|---|---|
| 1 | `migrations/20261104000000_schema_inicial.sql` | tabelas, segurança e planos | existe a tabela `comerciantes` |
| 2 | `migrations/20261112000000_comunidade_e_fotos.sql` | publicações, comentários, denúncias, funções do administrador e pasta de fotos | existe a tabela `publicacoes` |
| 3 | `migrations/20261120000000_estatisticas.sql` | visitas e cliques de cada comerciante | existe a tabela `estatisticas_diarias` |
| 4 | `migrations/20261204000000_reacoes.sql` | reações nas publicações | existe a tabela `reacoes` |
| 5 | `seed.sql` | dados de exemplo | aparecem as 5 praias no site |
| 6 | `corrigir-mapa.sql` | ponto certo dos comércios de exemplo no mapa | `quiosque-do-russo` tem latitude -22.9357 |

Em um banco que já existe, rode só os que faltam. Rodar o primeiro de novo dá erro de tabela já existente. O aviso de "operações destrutivas" do Supabase é automático: esses arquivos não apagam os dados do site.

Depois, em **Authentication → URL Configuration**, coloque o endereço do site em Site URL e em Redirect URLs. Para testes, use `http://localhost:3000`.

### O que falta no banco da equipe

Conferido em 22/12/2026:

- **Arquivo 3 (estatísticas).** Sem ele, a aba Estatísticas do comerciante mostra erro e os cliques não são contados.
- **Arquivo 6 (mapa).** Enquanto ele não roda, o próprio site corrige os pontos com o `src/lib/pins.ts`. Depois de rodar, esse arquivo pode ser apagado, junto com `fixPin` e `fixCategory` em `src/lib/api.ts`.

### Primeiro administrador

Ninguém vira administrador pelo cadastro. Crie uma conta normal e rode no SQL Editor:

```sql
update public.usuarios set tipo = 'administrador' where email = 'seu@email.com';
```

Saia e entre de novo: o menu da conta passa a mostrar o painel. Os próximos administradores podem ser definidos na aba **Usuários**.

O painel não deixa o administrador tirar o próprio acesso. Para voltar a ser comerciante, turista ou morador, use o mesmo comando trocando o tipo.

## Perfis e planos

| Perfil | O que pode fazer |
|---|---|
| Visitante | ver praias, lugares, eventos, publicações e comentários |
| Turista ou morador | avaliar lugares, publicar, reagir, comentar, denunciar e apagar o que é seu |
| Comerciante | tudo isso, mais cadastrar até 5 estabelecimentos e editar os seus |
| Administrador | tudo isso, mais cuidar dos eventos, das denúncias, dos planos e dos usuários |

| Plano | Promoções ativas | Destaque e estatísticas |
|---|---|---|
| Gratuito | nenhuma | não |
| Pro | até 3 | sim |
| Master | sem limite | sim, na frente do Pro |

O comerciante só **pede** o plano: quem ativa é o administrador, na aba Estabelecimentos. As regras ficam no banco e valem mesmo que alguém tente burlar a tela.

## Moderação

- Quem está logado pode denunciar uma publicação, um comentário ou um estabelecimento, uma vez cada.
- O administrador oculta o conteúdo, suspende o estabelecimento, descarta ou reabre a denúncia.
- O conteúdo oculto some para o público. O autor e os administradores continuam vendo.
- Contra spam, cada pessoa pode fazer até 10 publicações e 30 comentários por hora.

## Eventos achados nas notícias

- O arquivo `api/noticias.ts` lê as notícias públicas da Prefeitura, do ErreJota Notícias e da Folha do Leste, separa as que parecem evento em Saquarema e procura a data no texto. Não usa chave e não grava nada.
- A busca roda quando o administrador abre o painel. No site publicado, a resposta vale por 30 minutos.
- **Confira antes de aprovar:** a data pode vir errada ou faltando.
- **Data que mudou:** se uma notícia mais nova trouxer outra data para um evento da agenda, o aviso aparece no topo de **Para aprovar**. **Conferir e trocar** abre o evento já com a data nova, e **Manter a data** esconde o aviso, só naquele navegador. Notícia sobre poucos dias de um evento longo, como a programação de um fim de semana, não conta como mudança. Cancelamento, ou adiamento sem data nova, não gera aviso.
- As sugestões descartadas ficam guardadas só no navegador de quem descartou.
- Use só o título e o link da notícia. O texto e as fotos são dos portais.

## Fotos

**Do site:** ficam em `public/fotos/`, em dois tamanhos cada uma. O autor, a licença e a descrição ficam em `src/lib/fotos.ts`, e o rodapé monta os créditos sozinho. Só use foto de licença livre ou com autorização de quem tirou.

**De quem usa o site:** ficam na pasta `fotos` do Supabase Storage.

- Aceita JPG, PNG e WebP de até 20 MB. O navegador reduz a foto antes de enviar (lado maior de 1600 px).
- Cada estabelecimento tem até 10 fotos, e a primeira é a capa. Para trocar a capa, use **Pôr na capa** na aba Fotos. Cada publicação tem 1 foto.
- No perfil do comércio, dados e fotos só mudam no site depois de **Salvar alterações**. Quem sai sem salvar é avisado antes.
- Cada pessoa só envia e apaga arquivos na própria pasta.

## CAPTCHA (opcional)

Sem a chave, o site funciona normalmente e o CAPTCHA fica desligado. Para ligar:

1. Na Cloudflare, crie um widget do Turnstile para o endereço do site.
2. Coloque a **Site Key** em `VITE_TURNSTILE_SITE_KEY`.
3. No Supabase, em **Authentication → Attack Protection**, ligue o CAPTCHA, escolha Cloudflare Turnstile e cole a **Secret Key**.

Ligue os dois lados juntos. Se só o Supabase estiver ligado, o cadastro e o login falham.

## Segurança

As proteções do navegador ficam no `vercel.json` e só valem no site publicado:

- **`Content-Security-Policy`:** a lista de endereços de onde o site pode carregar código, letras, fotos e dados. O navegador barra o resto.
- **`X-Frame-Options`:** impede que outro site mostre o SAQUA ON dentro dele.
- **`Permissions-Policy`:** desliga câmera, microfone e localização, que o site não usa.

Para usar um serviço novo de fora, coloque o endereço dele nessa lista. Código escrito direto no `index.html` também é barrado: use um arquivo na pasta `public/`, como o `tema.js`, que liga o modo escuro.

## Onde mexer

| Quero mudar | Onde fica |
|---|---|
| Cores, letras e botões | `src/index.css` |
| Cores do mar animado | `src/lib/seaShader.ts` (a areia precisa ter a mesma cor nos dois arquivos) |
| Fotos do site e créditos | `src/lib/fotos.ts` e `public/fotos/` |
| Próxima etapa da WSL | `src/lib/wsl.ts` (sem data confirmada, use `dateConfirmed: false`) |
| Tipos de lugar, cor do guarda-sol e nome da lista de preços (cardápio, serviços ou produtos) | `src/lib/categories.ts` |
| Lista de lugares e aba do mapa | `src/components/KioskMarketplace.tsx` (cada cartão é o `PlaceCard.tsx`, e o mapa é o `KiosksMap.tsx`) |
| Janela que abre ao clicar em um lugar | `src/components/MerchantDetailModal.tsx` |
| Praia nova na previsão do mar | `SPOTS` e `SHORT_NAMES` em `src/lib/mar.ts` |
| Itens do menu | `src/components/Navbar.tsx` |
| Perguntas frequentes | `src/components/SocialProofAndFaq.tsx` |
| Telas de editar o comércio | `src/components/MyBusinessModal.tsx` e a pasta `src/components/business/` |
| Som das ondas | `src/utils/oceanAudio.ts` (o volume inicial é `DEFAULT_VOLUME`) |
| Ícone da aba | `favicon.svg`, `favicon.ico` e `apple-touch-icon.png`, na pasta `public/` |
| Foto e texto da prévia do link | `public/previa-do-link.jpg` (1200 x 630) e as linhas `og:` do `index.html` |
| Endereços de fora que o site pode usar | `Content-Security-Policy` em `vercel.json` |
| Fontes e palavras da busca de eventos | `FONTES`, `PARECE_EVENTO` e `NAO_E_EVENTO` em `api/noticias.ts` |
| Nome, preço e itens dos planos | tabela `planos` no Supabase |

O link para o Open-Meteo, perto dos números do mar, é uma exigência da licença: não tire.

## Estrutura de pastas

```
api/             busca de eventos nas notícias (roda no servidor)
public/          logos, ícones, letras, fotos e modo escuro (tema.js)
src/
  App.tsx        páginas e janelas do site
  index.css      cores, letras e estilos
  components/    telas, janelas e peças da tela
  context/       login e dados do site
  lib/           banco, previsão do mar, mapa, fotos e regras
  utils/         som das ondas
supabase/        arquivos do banco de dados
```

## Publicar na Vercel

O site é publicado direto do computador, no projeto `saquaon` da Vercel. Na primeira vez, instale o programa da Vercel, entre na conta e ligue a pasta ao projeto:

```
npm install -g vercel
vercel login
vercel link
```

Para publicar, troque os dois valores pelos do seu `.env`:

```
vercel deploy --prod --build-env VITE_SUPABASE_URL=https://xxxx.supabase.co --build-env VITE_SUPABASE_ANON_KEY=sua-chave-publica
```

- Os dois valores vão no comando porque não estão guardados na Vercel. Assim o site nunca sobe sem o banco.
- `vercel ls` mostra as versões publicadas. Para voltar a uma anterior, use `vercel rollback` com o endereço dela.
- Se o endereço do site mudar, atualize também o Supabase, em Authentication → URL Configuration, e as linhas `og:url` e `og:image` do `index.html`.
- O WhatsApp guarda a prévia do link por um tempo. Depois de trocar a foto, a antiga ainda pode aparecer por alguns dias.

## Guardar as mudanças no GitHub

Estes comandos só funcionam em uma pasta baixada com `git clone`. A pasta do `.zip` não tem ligação com o GitHub.

```
git add .
git status
git commit -m "o que mudou"
git push
```

- O `.env` não pode aparecer no `git status`. Se aparecer, pare e confira o `.gitignore`.
- Se o `git push` for recusado, rode `git pull --rebase` e tente de novo.
- Os avisos `LF will be replaced by CRLF` não são erros.

## Para apresentar

- Use o site publicado: o `localhost:3000` só existe no seu computador.
- O login fica salvo no navegador. Em outro computador, o site abre deslogado.
- Crie contas de demonstração (turista, comerciante e administrador) em vez de usar a conta pessoal.
- Os testes feitos no `localhost` gravam no mesmo banco do site publicado. Apague depois.

## Problemas comuns

- **`ENOENT ... package.json`:** o terminal está na pasta errada. Entre na pasta que tem o `package.json`.
- **Faixa amarela "Supabase não configurado":** falta o `.env`, ele está na pasta errada, ou o servidor não foi reiniciado depois de criá-lo.
- **"Sem conexão com o servidor" ou site sem praias:** endereço ou chave errados no `.env`, ou projeto do Supabase pausado. O plano gratuito pausa depois de alguns dias sem uso; quem tem acesso ao projeto clica em Restore project.
- **"A contagem de visitas ainda não foi ligada" na aba Estatísticas:** falta rodar o arquivo 3 do banco.
- **A foto não sobe:** confira se existe a pasta `fotos` no Storage e leia a mensagem que aparece na tela.
- **"A busca não respondeu agora" na aba Eventos:** os portais estão fora do ar. O cadastro na mão continua funcionando.
- **Não aparece o painel do administrador:** a conta ainda não é de administrador, ou falta sair e entrar de novo.
- **Funciona no computador, mas não no site publicado:** falta colocar o endereço do serviço na `Content-Security-Policy` do `vercel.json`.
- **Cadastro falha com CAPTCHA:** falta a Site Key no site ou a Secret Key no Supabase.

## Créditos

- **Logo:** criada pela equipe do projeto.
- **Fotos:** Wikimedia Commons e Unsplash. Os autores e as licenças estão no rodapé do site.
- **Mapa:** colaboradores do OpenStreetMap.
- **Previsão do mar e do tempo:** Open-Meteo.
- **Letras:** Gabarito e Atkinson Hyperlegible Next. A Montserrat é só da logo: o site usa as versões `-leve.woff`, que têm só as letras do português, e os `.ttf` completos ficam para os arquivos SVG da logo.
- **Ícones:** Lucide.

## Ideias para o futuro

Notificações, pagamento online dos planos e edição de publicações pela tela.
