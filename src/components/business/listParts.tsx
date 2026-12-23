import React from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { btnGhost } from '../ui/Modal';

export const iconBtn =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-suave transition-colors hover:bg-areia-clara hover:text-tinta disabled:opacity-50';
export const formCls = 'my-2 space-y-5 rounded-2xl bg-areia-clara p-4 sm:p-6';

export const RowButtons: React.FC<{ name: string; onEdit: () => void; onRemove: () => void }> = ({ name, onEdit, onRemove }) => (
  <div className="-mt-2 -mr-2.5 flex shrink-0">
    <button type="button" aria-label={`Editar ${name}`} title="Editar" className={iconBtn} onClick={onEdit}>
      <Pencil className="h-5 w-5" />
    </button>
    <button type="button" aria-label={`Excluir ${name}`} title="Excluir" className={`${iconBtn} hover:text-telha`} onClick={onRemove}>
      <Trash2 className="h-5 w-5" />
    </button>
  </div>
);

export const ConfirmRemove: React.FC<{ name: string; busy: boolean; onConfirm: () => void; onCancel: () => void }> = ({ name, busy, onConfirm, onCancel }) => (
  <div role="alertdialog" aria-label={`Excluir ${name}`} className="my-2 flex flex-wrap items-center gap-3 rounded-2xl bg-telha-clara p-4">
    <p className="flex-[1_1_14rem] leading-snug text-telha">
      Excluir <strong>{name}</strong>? Não dá para desfazer.
    </p>
    <button type="button" disabled={busy} className="botao botao--perigo botao--menor" onClick={onConfirm}>
      {busy && <Loader2 className="h-5 w-5 animate-spin" />} Excluir
    </button>
    <button type="button" autoFocus disabled={busy} className={btnGhost} onClick={onCancel}>
      Cancelar
    </button>
  </div>
);
