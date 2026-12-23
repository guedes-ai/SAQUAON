import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api, type BusinessDetails } from '../lib/api';
import { categoryColor, categoryMenu } from '../lib/categories';
import { merchantShareUrl } from '../lib/links';
import { goTo } from '../lib/router';
import { usePhotoUpload } from '../lib/usePhotoUpload';
import { translateDbError } from '../lib/validation';
import { BeachPreview } from './business/BeachPreview';
import { checkDraft, MAX_PHOTOS, sameDraft, toDraft, type BusinessDraft, type DraftErrors, type Status } from './business/draft';
import { MenuTab } from './business/MenuTab';
import { PhotosTab } from './business/PhotosTab';
import { DeleteBusiness, ProfileTab } from './business/ProfileTab';
import { PromosTab } from './business/PromosTab';
import { StatsTab } from './business/StatsTab';
import { Umbrella } from './Umbrella';
import { btnGhost, btnPrimary, Loading, Modal, Notice, Tabs } from './ui/Modal';

const PLAN_LABEL = { gratuito: 'Gratuito', pago: 'Pro', premium: 'Master' } as const;
const tabsFor = (category: string) => [
  { id: 'dados', label: 'Dados' },
  { id: 'fotos', label: 'Fotos' },
  { id: 'cardapio', label: categoryMenu(category) },
  { id: 'promocoes', label: 'Promoções' },
  { id: 'estatisticas', label: 'Estatísticas' },
];

interface Props {
  businessId: string;
  onClose: () => void;
  onSaved: () => void;
}

export const MyBusinessModal: React.FC<Props> = ({ businessId, onClose, onSaved }) => {
  const [biz, setBiz] = useState<BusinessDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setBiz(null);
    setLoadError(null);
    api.fetchComercianteDetalhe(businessId).then(setBiz).catch((e) => setLoadError(translateDbError(e)));
  }, [businessId]);

  if (biz) return <BusinessEditor key={biz.id} initial={biz} onClose={onClose} onSaved={onSaved} />;
  return (
    <Modal open onClose={onClose} large fullMobile title="Meu estabelecimento" aside={<BeachPreview />}>
      {loadError ? <Notice kind="error">{loadError}</Notice> : <Loading />}
    </Modal>
  );
};

const BusinessEditor: React.FC<{ initial: BusinessDetails; onClose: () => void; onSaved: () => void }> = ({ initial, onClose, onSaved }) => {
  const { beaches, merchants } = useData();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [refused, setRefused] = useState(0);
  const [tab, setTab] = useState('dados');
  const [visited, setVisited] = useState(['dados']);
  const [status, setStatus] = useState<Status>(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const typing = useRef({ item: false, promo: false });
  const typingItem = useCallback((on: boolean) => void (typing.current.item = on), []);
  const typingPromo = useCallback((on: boolean) => void (typing.current.promo = on), []);

  const publicProfile = merchants.find((m) => m.id === saved.id);
  const dirty = !sameDraft(draft, toDraft(saved));
  const cover = draft.fotos[0];
  const tabs = tabsFor(draft.categoria);

  const change = (patch: Partial<BusinessDraft>) => {
    setDraft((old) => ({ ...old, ...patch }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !(key in patch))));
    setStatus(null);
  };

  const uploadedPhotos = useRef(new Set<string>());
  const savedPhotos = useRef(initial.fotos);
  const dropUnsavedPhotos = () => {
    uploadedPhotos.current.forEach((url) => {
      if (!savedPhotos.current.includes(url)) void api.removerFoto(url).catch(() => undefined);
    });
    uploadedPhotos.current.clear();
  };
  useEffect(() => dropUnsavedPhotos, []);

  const upload = usePhotoUpload(saved.id, (url) => {
    uploadedPhotos.current.add(url);
    setDraft((old) => ({ ...old, fotos: [...old.fotos, url] }));
    setStatus(null);
  });

  useEffect(() => {
    if (status?.kind !== 'ok') return;
    const timer = setTimeout(() => setStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refused]);

  const openTab = (id: string) => {
    setTab(id);
    setVisited((old) => (old.includes(id) ? old : [...old, id]));
    setStatus(null);
    body.current?.parentElement?.scrollTo({ top: 0 });
  };

  const leave = (action: () => void) => {
    if (dirty || upload.sending.length > 0 || typing.current.item || typing.current.promo) setLeaving(() => action);
    else action();
  };
  const seePlans = () =>
    leave(() => {
      onClose();
      goTo('comerciantes');
    });

  const save = async () => {
    if (!dirty || saving || upload.sending.length > 0) return;
    const checked = checkDraft(draft);
    setErrors(checked.errors);
    if (Object.keys(checked.errors).length > 0) {
      setTab('dados');
      setRefused((n) => n + 1);
      setStatus({ kind: 'error', text: 'Falta acertar o que está marcado em vermelho.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    const before = savedPhotos.current;
    savedPhotos.current = [...before, ...checked.patch.fotos];
    try {
      await api.atualizarComerciante(saved.id, checked.patch);
      const removed = saved.fotos.filter((url) => !checked.patch.fotos.includes(url));
      savedPhotos.current = checked.patch.fotos;
      dropUnsavedPhotos();
      removed.forEach((url) => void api.removerFoto(url).catch(() => undefined));
      const next = { ...saved, ...checked.patch };
      setSaved(next);
      setDraft(toDraft(next));
      setStatus({ kind: 'ok', text: 'Tudo salvo.' });
      onSaved();
    } catch (err) {
      savedPhotos.current = before;
      setStatus({ kind: 'error', text: translateDbError(err) });
    } finally {
      setSaving(false);
    }
  };

  const undo = () => {
    dropUnsavedPhotos();
    setDraft(toDraft(saved));
    setErrors({});
    setStatus(null);
  };

  const heading = (
    <div className="flex min-w-0 flex-1 items-start gap-4">
      <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-areia-clara md:hidden">
        {cover ? (
          <img src={cover} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        ) : (
          <Umbrella color={categoryColor(draft.categoria)} turn={0.2} className="w-full p-1.5" />
        )}
      </div>
      <div className="min-w-0">
        <h2 className="line-clamp-2 pb-0.5 text-[1.5rem] sm:text-[2.125rem]">{draft.nome.trim() || 'Sem nome'}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-0.5">
          <span className="text-suave">Plano {PLAN_LABEL[saved.plano]}</span>
          {publicProfile ? (
            <a href={merchantShareUrl(publicProfile)} target="_blank" rel="noreferrer" className="elo text-elo">Ver no site</a>
          ) : (
            <span className="text-suave">Ainda não aparece no site</span>
          )}
        </p>
      </div>
    </div>
  );

  const showBar = tab === 'dados' || tab === 'fotos' || dirty || status !== null;
  const footer = leaving ? (
    <div className="flex flex-wrap items-center gap-3" role="alertdialog" aria-label="Sair sem salvar?">
      <p className="flex-[1_1_13rem] leading-snug font-bold">Sair sem salvar o que você mudou?</p>
      <button type="button" autoFocus className={`${btnGhost} max-sm:grow`} onClick={() => setLeaving(null)}>Continuar aqui</button>
      <button type="button" className="botao botao--perigo botao--menor max-sm:grow" onClick={leaving}>Sair sem salvar</button>
    </div>
  ) : showBar ? (
    <div className="flex flex-wrap items-center gap-3">
      <p
        role="status"
        className={`flex-[1_1_13rem] leading-snug empty:hidden ${
          status?.kind === 'error' ? 'font-bold text-telha' : status ? 'flex items-center gap-2 font-bold text-verde' : 'text-suave'
        }`}
      >
        {status ? (
          <>
            {status.kind === 'ok' && <Check className="h-5 w-5 shrink-0" strokeWidth={3} />}
            {status.text}
          </>
        ) : dirty ? (
          'Você mudou algumas coisas.'
        ) : null}
      </p>
      {(tab === 'dados' || tab === 'fotos' || dirty) && (
        <div className="ml-auto flex gap-3 max-sm:w-full">
          {dirty && <button type="button" disabled={saving} className={btnGhost} onClick={undo}>Desfazer</button>}
          <button type="button" disabled={!dirty || saving || upload.sending.length > 0} className={`${btnPrimary} max-sm:grow`} onClick={() => void save()}>
            {saving && <Loader2 className="h-5 w-5 animate-spin" />} Salvar alterações
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <Modal
      open
      onClose={() => leave(onClose)}
      large
      fullMobile
      title={`Editar ${saved.nome}`}
      heading={heading}
      footer={footer}
      aside={
        <BeachPreview
          merchant={{
            name: draft.nome.trim() || 'Nome do seu lugar',
            category: draft.categoria,
            beach: beaches.find((b) => b.dbId === draft.praiaId)?.name ?? 'Outra região de Saquarema',
            image: cover ?? '',
            plan: saved.plano,
            promo: publicProfile?.promo,
            rating: publicProfile?.rating ?? 0,
            reviewCount: publicProfile?.reviewCount ?? 0,
          }}
        />
      }
    >
      <Tabs tabs={tabs} active={tab} onChange={openTab} sticky />
      <div ref={body}>
        {visited.map((id) => (
          <div key={id} role="tabpanel" aria-label={tabs.find((t) => t.id === id)?.label} hidden={id !== tab}>
            {id === 'dados' && (
              <>
                <ProfileTab draft={draft} errors={errors} onChange={change} onSubmit={() => void save()} />
                <DeleteBusiness biz={saved} onDeleted={() => { onSaved(); onClose(); }} />
              </>
            )}
            {id === 'fotos' && (
              <PhotosTab
                photos={draft.fotos}
                sending={upload.sending}
                error={upload.error}
                onFiles={(files) => void upload.send(files, MAX_PHOTOS - draft.fotos.length - upload.sending.length)}
                onChange={(fotos) => change({ fotos })}
              />
            )}
            {id === 'cardapio' && <MenuTab businessId={saved.id} category={draft.categoria} onStatus={setStatus} onTyping={typingItem} onSaved={onSaved} />}
            {id === 'promocoes' && <PromosTab biz={saved} onStatus={setStatus} onTyping={typingPromo} onSaved={onSaved} onSeePlans={seePlans} />}
            {id === 'estatisticas' && <StatsTab biz={saved} publicProfile={publicProfile} onSeePlans={seePlans} />}
          </div>
        ))}
      </div>
    </Modal>
  );
};
