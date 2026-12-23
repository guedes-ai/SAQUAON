import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Flag, Heart, Lightbulb, Loader2, MessageCircle, Send, ThumbsUp, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { api, type Post, type PostComment, type ReactionSummary, type ReactionType } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getInitials } from '../lib/format';
import { seaSummary } from '../lib/mar';
import { useMediaQuery } from '../lib/useMediaQuery';
import { translateDbError } from '../lib/validation';
import { PhotoUploader } from './PhotoUploader';
import { SeaCredit } from './SeaCredit';
import { inputCls, Loading, Pill } from './ui/Modal';
import { Umbrella } from './Umbrella';
import { WaterEdge } from './WaterEdge';
import type { ReportTargetInfo } from './ReportDialog';

interface CommunityProps {
  onReport: (target: ReportTargetInfo) => void;
}

const REACTIONS: { tipo: ReactionType; label: string; icon: React.ElementType }[] = [
  { tipo: 'curtir', label: 'Curtir', icon: ThumbsUp },
  { tipo: 'amei', label: 'Amei', icon: Heart },
  { tipo: 'util', label: 'Útil', icon: Lightbulb },
];

const TILTS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2', 'rotate-1', '-rotate-2', 'rotate-2', '-rotate-1'];

const emptyReaction = (): ReactionSummary => ({ counts: { curtir: 0, amei: 0, util: 0 }, mine: null });

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export const Community: React.FC<CommunityProps> = ({ onReport }) => {
  const { user, isAdmin, requireAuth } = useAuth();
  const { beaches, sea } = useData();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [praiaId, setPraiaId] = useState('');
  const [foto, setFoto] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [filtroPraia, setFiltroPraia] = useState('');
  const [reacoes, setReacoes] = useState<Record<string, ReactionSummary>>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const twoColumns = useMediaQuery('(min-width: 1280px), (min-width: 820px) and (max-width: 1023px)');

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setPosts([]);
      return;
    }
    try {
      setPosts(await api.fetchPublicacoes(30));
      setError(null);
    } catch (err) {
      setError(translateDbError(err));
      setPosts([]);
    }
  }, []);

  useEffect(() => void load(), [load, user?.id]);

  const loadReacoes = useCallback(
    async (list: Post[]) => {
      if (!isSupabaseConfigured || list.length === 0) return;
      try {
        setReacoes(await api.fetchReacoes(list.map((p) => p.id), user?.id ?? null));
      } catch {}
    },
    [user?.id]
  );

  useEffect(() => {
    if (posts) void loadReacoes(posts);
  }, [posts, loadReacoes]);

  const react = (p: Post, tipo: ReactionType) => {
    requireAuth(
      async () => {
        const id = (await supabase.auth.getUser()).data.user?.id;
        if (!id) return;
        const atual = reacoes[p.id]?.mine ?? null;
        setReacoes((prev) => {
          const cur = prev[p.id] ?? emptyReaction();
          const counts = { ...cur.counts };
          if (atual) counts[atual] = Math.max(0, counts[atual] - 1);
          const mine = atual === tipo ? null : tipo;
          if (mine) counts[mine] += 1;
          return { ...prev, [p.id]: { counts, mine } };
        });
        try {
          await api.alternarReacao({ usuarioId: id, publicacaoId: p.id, tipo, atual });
        } catch (err) {
          setError(translateDbError(err));
          if (posts) await loadReacoes(posts);
        }
      },
      { view: 'login' }
    );
  };

  const publish = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuth(
      async () => {
        const conteudo = text.trim();
        if (conteudo.length < 3) return setFormError('Escreva pelo menos 3 caracteres.');
        setSending(true);
        setFormError(null);
        try {
          const id = (await supabase.auth.getUser()).data.user?.id;
          if (!id) throw { code: '42501' };
          await api.criarPublicacao({ usuarioId: id, conteudo, praiaId: praiaId || null, fotoUrl: foto || null });
          setText('');
          setFoto('');
          await load();
        } catch (err) {
          setFormError(translateDbError(err));
        } finally {
          setSending(false);
        }
      },
      { view: 'cadastro', tipo: 'turista' }
    );
  };

  const removePost = async (p: Post) => {
    if (!window.confirm('Excluir esta publicação?')) return;
    try {
      await api.removerPublicacao(p.id, p.usuarioId === user?.id ? p.fotoUrl : null);
      await load();
    } catch (err) {
      setError(translateDbError(err));
    }
  };

  const toggleHidden = async (p: Post) => {
    try {
      await api.adminModerar('publicacao', p.id, p.status === 'publicada');
      await load();
    } catch (err) {
      setError(translateDbError(err));
    }
  };

  const lista = posts ?? [];
  const visiblePosts = lista.filter((p) => !filtroPraia || p.praiaId === filtroPraia);
  const fotos = lista.filter((p) => p.fotoUrl && p.status === 'publicada').slice(0, 10);
  const praiaFiltrada = beaches.find((b) => b.dbId === filtroPraia)?.name;

  const goToPost = (id: string) => document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const columns = twoColumns
    ? [visiblePosts.filter((_, i) => i % 2 === 0), visiblePosts.filter((_, i) => i % 2 === 1)]
    : [visiblePosts];

  return (
    <section id="comunidade">
      <div className="sobre-mar bg-raso text-white">
        <div className="lado grid items-start gap-x-16 gap-y-7 pt-[clamp(36px,4.5vw,68px)] pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pb-14">
          <div>
            <h1 className="titulo">Como está a praia agora?</h1>
            <p className="mt-4 max-w-[30em] text-lg">Moradores e visitantes compartilham dicas, fotos e avisos em tempo real.</p>
          </div>
          <form onSubmit={publish} className="space-y-3 rounded-2xl bg-papel p-4 text-tinta sm:p-5">
            <textarea
              ref={textareaRef}
              className={inputCls}
              rows={3}
              maxLength={1000}
              placeholder={user ? 'Compartilhe algo com a comunidade...' : 'Entre na sua conta para publicar...'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Nova publicação"
            />
            {user && <PhotoUploader url={foto} onChange={setFoto} folder="posts" label="Foto" />}
            <div className="flex flex-wrap items-center gap-3">
              <select className={`${inputCls} flex-[1_1_210px]`} value={praiaId} onChange={(e) => setPraiaId(e.target.value)} aria-label="Praia">
                <option value="">Qual praia? (opcional)</option>
                {beaches.map((b) => <option key={b.dbId} value={b.dbId}>{b.name}</option>)}
              </select>
              <button type="submit" disabled={sending} className="botao grow sm:grow-0">
                {sending && <Loader2 className="h-5 w-5 animate-spin" />}
                {user ? 'Publicar' : 'Entrar para publicar'}
              </button>
            </div>
            {formError && <p className="text-telha" role="alert">{formError}</p>}
          </form>
        </div>
      </div>
      <WaterEdge />

      {posts === null && (
        <div className="lado relative -mt-12 flex gap-4 overflow-hidden pt-3 pb-8 md:-mt-16 md:gap-6" aria-hidden="true">
          {TILTS.slice(0, 6).map((tilt, i) => (
            <div key={i} className={`na-areia w-[42vw] max-w-[270px] shrink-0 grow bg-white p-2 md:w-[180px] ${tilt}`}>
              <div className="aspect-square bg-[#e5e9eb]" />
              <div className="mt-2 mb-1 h-5.5" />
            </div>
          ))}
        </div>
      )}

      {fotos.length > 0 && (
        <div className="relative -mt-12 md:-mt-16">
          <h2 className="sr-only">Fotos recentes</h2>
          <ul className="no-scrollbar lado flex gap-4 overflow-x-auto pt-3 pb-8 md:gap-6">
            {fotos.map((p, i) => (
              <li key={p.id} className={`na-areia w-[42vw] max-w-[270px] shrink-0 grow bg-white p-2 md:w-[180px] ${TILTS[i % TILTS.length]}`}>
                <button type="button" onClick={() => goToPost(p.id)} className="block w-full cursor-pointer" aria-label={`Ver publicação de ${p.autor}`}>
                  <img src={p.fotoUrl ?? ''} alt="" loading="lazy" className="aspect-square w-full bg-[#e5e9eb] object-cover" />
                  <span className="mt-2 mb-1 block truncate px-1 text-center font-display text-lg leading-tight font-bold text-noite">{p.praia ?? p.autor}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="lado grid gap-x-14 gap-y-14 pt-10 pb-[clamp(56px,7vw,104px)] lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {beaches.length > 0 && (
            <div className="no-scrollbar -mx-(--lado) mb-8 flex gap-2 overflow-x-auto px-(--lado) py-1 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtrar por praia">
              <Pill active={filtroPraia === ''} onClick={() => setFiltroPraia('')}>Todas</Pill>
              {beaches.map((b) => (
                <Pill key={b.dbId} active={filtroPraia === b.dbId} onClick={() => setFiltroPraia(b.dbId)}>{b.name}</Pill>
              ))}
            </div>
          )}

          {error && <p className="mb-5 text-telha" role="alert">{error}</p>}
          {posts === null ? (
            <div className="min-h-dvh">
              <Loading />
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="border-2 border-dashed border-tinta/45 px-6 py-14 text-center">
              {filtroPraia ? (
                <>
                  <h3 className="titulo-menor">Nada em {praiaFiltrada ?? 'esta praia'} ainda</h3>
                  <p className="mx-auto mt-3 max-w-[30em]">Ninguém postou por lá. Veja as publicações de todas as praias ou seja a primeira pessoa a contar como está.</p>
                  <button type="button" onClick={() => setFiltroPraia('')} className="botao botao--linha mt-6">
                    Ver todas as praias
                  </button>
                </>
              ) : (
                <>
                  <h3 className="titulo-menor">Seja a primeira pessoa a postar</h3>
                  <p className="mx-auto mt-3 max-w-[30em]">Conte como está o mar, mostre uma foto ou dê uma dica de quiosque. Ajuda quem está chegando.</p>
                  <button type="button" onClick={() => textareaRef.current?.focus()} className="botao mt-6">
                    Escrever agora
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-7">
              {columns.map((column, i) => (
                <ul key={i} className="min-w-0 flex-1 space-y-7">
                  {column.map((p) => (
                    <PostCard
                      key={p.id}
                      post={p}
                      reactions={reacoes[p.id] ?? emptyReaction()}
                      onReact={(tipo) => react(p, tipo)}
                      canDelete={!!user && (p.usuarioId === user.id || isAdmin)}
                      isAdmin={isAdmin}
                      onDelete={() => void removePost(p)}
                      onToggleHidden={() => void toggleHidden(p)}
                      onReport={() => requireAuth(() => onReport({ tipo: 'publicacao', id: p.id, titulo: p.conteudo.slice(0, 60) }), { view: 'login' })}
                      onReportComment={(c) => requireAuth(() => onReport({ tipo: 'comentario', id: c.id, titulo: c.conteudo.slice(0, 60) }), { view: 'login' })}
                    />
                  ))}
                </ul>
              ))}
            </div>
          )}
        </div>

        <aside className="grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:block lg:space-y-12 lg:pt-1">
          {sea && (
            <div>
              <h2 className="text-3xl">Mar agora em Itaúna</h2>
              <dl className="mt-3 divide-y divide-linha">
                {seaSummary(sea).map((item) => (
                  <div key={item.label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-suave">{item.label}</dt>
                    <dd className="text-right font-bold">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <a href="#/mar" className="elo mt-3 inline-block text-elo">
                Ver todas as praias
              </a>
              <SeaCredit className="mt-3 text-xs text-suave" />
            </div>
          )}

          <div>
            <h2 className="text-3xl">Regras da comunidade</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-suave">
              <li>Fale só de Saquarema: praias, quiosques, eventos e dicas.</li>
              <li>Respeite os outros. Posts ofensivos são removidos.</li>
              <li>Sem propaganda disfarçada. Quem tem comércio pode se cadastrar.</li>
              <li>Viu algo errado? Use o botão Denunciar.</li>
            </ul>
          </div>

          <div className="flex items-start gap-5">
            <span className="w-24 shrink-0 text-elo"><Umbrella /></span>
            <div>
              <h2 className="text-3xl">Tem um comércio?</h2>
              <p className="mt-2">Apareça para quem está na praia agora.</p>
              <a href="#/comerciantes" className="botao botao--linha botao--menor mt-4">
                Ver planos
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};

interface PostCardProps {
  post: Post;
  reactions: ReactionSummary;
  onReact: (tipo: ReactionType) => void;
  canDelete: boolean;
  isAdmin: boolean;
  onDelete: () => void;
  onToggleHidden: () => void;
  onReport: () => void;
  onReportComment: (c: PostComment) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, reactions, onReact, canDelete, isAdmin, onDelete, onToggleHidden, onReport, onReportComment }) => {
  const { user, requireAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    try {
      setComments(await api.fetchComentarios(post.id));
    } catch (err) {
      setError(translateDbError(err));
      setComments([]);
    }
  }, [post.id]);

  useEffect(() => setComments(null), [user?.id]);

  useEffect(() => {
    if (open && comments === null) void loadComments();
  }, [open, comments, loadComments]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const conteudo = text.trim();
    if (!conteudo) return;
    requireAuth(
      async () => {
        const id = (await supabase.auth.getUser()).data.user?.id;
        if (!id) return;
        setBusy(true);
        setError(null);
        try {
          await api.criarComentario({ usuarioId: id, publicacaoId: post.id, conteudo });
          setText('');
          await loadComments();
        } catch (err) {
          setError(translateDbError(err));
        } finally {
          setBusy(false);
        }
      },
      { view: 'login' }
    );
  };

  const removeComment = async (c: PostComment) => {
    try {
      await api.removerComentario(c.id);
      await loadComments();
    } catch (err) {
      setError(translateDbError(err));
    }
  };

  const toggleComment = async (c: PostComment) => {
    try {
      await api.adminModerar('comentario', c.id, c.status === 'publicada');
      await loadComments();
    } catch (err) {
      setError(translateDbError(err));
    }
  };

  const action = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 font-bold text-suave hover:bg-areia-clara hover:text-tinta';
  const small = 'min-h-9 cursor-pointer font-bold text-suave hover:text-tinta';

  return (
    <li id={`post-${post.id}`} className={`na-areia scroll-mt-28 bg-papel p-2.5 ${post.status === 'oculta' ? 'opacity-60' : ''}`}>
      {post.fotoUrl && (
        <div className="relative">
          <img src={post.fotoUrl} alt={`Foto publicada por ${post.autor}`} loading="lazy" className="max-h-[34rem] w-full bg-areia-clara object-cover" />
          {post.praia && <span className="legenda-foto absolute bottom-3 left-3 text-base! font-bold">{post.praia}</span>}
        </div>
      )}

      <div className="px-2 pt-4 pb-2 sm:px-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mar font-bold text-white" aria-hidden="true">{getInitials(post.autor)}</span>
          <div className="min-w-0">
            <p className="truncate font-bold">{post.autor}</p>
            <p className="text-sm text-suave">{fmt(post.criadoEm)}{!post.fotoUrl && post.praia ? `, ${post.praia}` : ''}</p>
          </div>
          {post.status === 'oculta' && <span className="ml-auto rounded-lg bg-areia-clara px-2.5 py-1 text-sm font-bold">Oculta</span>}
        </div>
        <p className="mt-3 text-lg break-words whitespace-pre-wrap">{post.conteudo}</p>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Reações">
          {REACTIONS.map(({ tipo, label, icon: Icon }) => {
            const active = reactions.mine === tipo;
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => onReact(tipo)}
                aria-pressed={active}
                className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 font-bold transition-colors ${
                  active ? 'bg-mar text-white' : 'bg-areia-clara hover:bg-areia'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 ${active && tipo === 'amei' ? 'fill-current' : ''}`} />
                {label}
                {reactions.counts[tipo] > 0 && <span className={active ? '' : 'text-suave'}>{reactions.counts[tipo]}</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-2 -ml-2.5 flex flex-wrap items-center gap-x-1 text-sm">
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={action}>
            <MessageCircle className="h-4.5 w-4.5" /> Comentários{comments ? ` (${comments.length})` : ''}
          </button>
          <button type="button" onClick={onReport} className={action}>
            <Flag className="h-4.5 w-4.5" /> Denunciar
          </button>
          {isAdmin && (
            <button type="button" onClick={onToggleHidden} className={action}>
              {post.status === 'publicada' ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />} {post.status === 'publicada' ? 'Ocultar' : 'Reexibir'}
            </button>
          )}
          {canDelete && (
            <button type="button" onClick={onDelete} className={`${action} text-telha! hover:bg-telha-clara!`}>
              <Trash2 className="h-4.5 w-4.5" /> Excluir
            </button>
          )}
        </div>

        {open && (
          <div className="mt-3 space-y-4 border-t border-linha pt-4 pb-2">
            {comments === null ? (
              <Loading />
            ) : comments.length === 0 ? (
              <p className="text-suave">Sem comentários ainda.</p>
            ) : (
              <ul className="space-y-3">
                {comments.map((c) => (
                  <li key={c.id} className={`rounded-xl bg-areia-clara px-4 pt-3 pb-1 ${c.status === 'oculta' ? 'opacity-60' : ''}`}>
                    <p className="text-sm">
                      <strong>{c.autor}</strong> <span className="text-suave">{fmt(c.criadoEm)}{c.status === 'oculta' ? ', oculto' : ''}</span>
                    </p>
                    <p className="mt-0.5 break-words whitespace-pre-wrap">{c.conteudo}</p>
                    <div className="flex gap-5 text-sm">
                      <button type="button" className={small} onClick={() => onReportComment(c)}>Denunciar</button>
                      {isAdmin && <button type="button" className={small} onClick={() => void toggleComment(c)}>{c.status === 'publicada' ? 'Ocultar' : 'Reexibir'}</button>}
                      {user && (c.usuarioId === user.id || isAdmin) && <button type="button" className={`${small} text-telha!`} onClick={() => void removeComment(c)}>Excluir</button>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={send} className="flex gap-2">
              <input className={inputCls} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Escreva um comentário..." aria-label="Comentário" />
              <button type="submit" disabled={busy} aria-label="Enviar comentário" className="botao botao--mar w-13 shrink-0 px-0!">
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </form>
            {error && <p className="text-telha" role="alert">{error}</p>}
          </div>
        )}
      </div>
    </li>
  );
};
