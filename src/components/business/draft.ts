import type { BusinessDetails, BusinessPatch } from '../../lib/api';
import {
  formatWhatsappDisplay,
  validateBusinessName,
  validateInstagram,
  validateOptionalText,
  validateWhatsapp,
} from '../../lib/validation';

export const MAX_PHOTOS = 10;
export const MAX_AMENITIES = 20;

export type BusinessDraft = Omit<BusinessDetails, 'id' | 'plano' | 'praiaId'> & { praiaId: string };
export type DraftErrors = Partial<Record<keyof BusinessDraft, string>>;
export type Status = { kind: 'error' | 'ok'; text: string } | null;

export const toDraft = (biz: BusinessDetails): BusinessDraft => ({
  nome: biz.nome,
  categoria: biz.categoria,
  descricao: biz.descricao,
  endereco: biz.endereco,
  praiaId: biz.praiaId ?? '',
  whatsapp: formatWhatsappDisplay(biz.whatsapp),
  instagram: biz.instagram,
  horario: biz.horario,
  faixaPreco: biz.faixaPreco,
  comodidades: biz.comodidades,
  fotos: biz.fotos,
});

export const sameDraft = (a: BusinessDraft, b: BusinessDraft): boolean =>
  (Object.keys(a) as (keyof BusinessDraft)[]).every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]));

export function checkDraft(draft: BusinessDraft): { patch: Required<BusinessPatch>; errors: DraftErrors } {
  const fields = {
    nome: validateBusinessName(draft.nome),
    descricao: validateOptionalText(draft.descricao, 300, 'A descrição'),
    endereco: validateOptionalText(draft.endereco, 200, 'O endereço'),
    whatsapp: validateWhatsapp(draft.whatsapp),
    instagram: validateInstagram(draft.instagram),
    horario: validateOptionalText(draft.horario, 200, 'O horário'),
  };
  const errors: DraftErrors = {};
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    if (fields[key].error) errors[key] = fields[key].error;
  }
  return {
    errors,
    patch: {
      nome: fields.nome.value,
      categoria: draft.categoria,
      descricao: fields.descricao.value,
      endereco: fields.endereco.value,
      praiaId: draft.praiaId || null,
      whatsapp: fields.whatsapp.value,
      instagram: fields.instagram.value,
      horario: fields.horario.value,
      faixaPreco: draft.faixaPreco,
      comodidades: draft.comodidades,
      fotos: draft.fotos,
    },
  };
}
