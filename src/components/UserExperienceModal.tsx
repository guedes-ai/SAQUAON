import React, { useEffect, useState } from 'react';
import { SaquaOnLogo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { Photo } from './Photo';
import { Loading, Modal } from './ui/Modal';

interface UserExperienceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserExperienceModal: React.FC<UserExperienceModalProps> = ({ isOpen, onClose }) => {
  const { user, profile } = useAuth();
  const [simulatedPush, setSimulatedPush] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSimulatedPush(false);
      return;
    }
    const timer = setTimeout(() => setSimulatedPush(true), 1200);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const firstName = profile?.nome?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'Banhista';

  return (
    <Modal
      open
      onClose={onClose}
      title="Viva a melhor experiência de Saquarema"
      subtitle="Receba alertas de ondas em tempo real, câmeras ao vivo e descontos exclusivos nos quiosques."
      aside={
        <div className="absolute inset-0 bg-mar">
          <Photo id="caminhada" sizes="300px" decorative className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-[#06283d]/70 to-transparent" />
          <div className="absolute top-7 left-7">
            <SaquaOnLogo variant="full" size="md" inverted />
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <h3 className="text-2xl">Boas-vindas ao SAQUA ON, {firstName}!</h3>
          <p className="mt-2">
            Sua conta está ativa. Você já está conectado à rede oficial de praias e quiosques de Saquarema e pode avaliar os
            locais que visitar.
          </p>
        </div>

        <div className="min-h-36">
          {simulatedPush ? (
            <div className="aviso-entra rounded-2xl bg-noite p-4 text-white">
              <p className="flex justify-between gap-4 text-sm">
                <span>SAQUA ON, alerta de praia</span>
                <span>Agora</span>
              </p>
              <p className="mt-1.5 font-display text-xl font-bold">Swell épico em Itaúna!</p>
              <p className="mt-1">
                Ondas de 2.2m com vento terral e maré favorável. Os quiosques do Posto 1 estão com mesas abertas e ducha livre.
              </p>
            </div>
          ) : (
            <Loading>Sincronizando com as boias marítimas de Saquarema...</Loading>
          )}
        </div>

        <button type="button" onClick={onClose} className="botao botao--mar w-full">
          Acessar plataforma web completa
        </button>
      </div>
    </Modal>
  );
};
