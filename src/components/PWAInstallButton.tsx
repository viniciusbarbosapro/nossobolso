import React, { useEffect, useRef } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { attachLightDismissFallback, closeDialogSmoothly } from '../lib/dialog';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact' | 'sidebar' | 'onDark';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'default',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      void closeDialogSmoothly(dialog);
    };
    const detachFallback = attachLightDismissFallback(dialog, () => {
      void closeDialogSmoothly(dialog);
    });
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      detachFallback();
    };
  }, []);

  if (isInstalled) return null;

  const label = isInstallable
    ? 'Instalar aplicativo'
    : isIOS
      ? 'Instalar no iPhone'
      : 'Instalar app';

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      dialogRef.current?.showModal();
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full flex items-center justify-center gap-2 rounded-lg border border-[#DFE3E8] bg-[#F5F6F8] px-3 py-2 text-[0.8125rem] font-medium text-[#0F1722] hover:bg-[#ECEFF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'onDark'
        ? 'inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-[0.8125rem] font-medium text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : variant === 'compact'
          ? 'inline-flex items-center gap-1.5 rounded-lg border border-[#DFE3E8] bg-white px-3 py-1.5 text-[0.8125rem] font-medium text-[#0F1722] hover:bg-[#ECEFF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          : 'inline-flex items-center gap-2 rounded-lg border border-[#DFE3E8] bg-white px-4 py-2.5 text-[0.875rem] font-medium text-[#0F1722] hover:bg-[#ECEFF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download
          className={`w-4 h-4 ${variant === 'onDark' ? 'text-[#7CD4B9]' : 'text-[#0E5A4C]'}`}
          aria-hidden="true"
        />
        <span>{label}</span>
      </button>

      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby="ios-install-title"
        className="nb-dialog nb-dialog--compact"
      >
        <div className="bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <h1 id="ios-install-title" className="text-[1.25rem] font-semibold text-[#0F1722]">
              Adicionar à tela inicial
            </h1>
            <button
              type="button"
              onClick={() => void closeDialogSmoothly(dialogRef.current)}
              aria-label="Fechar guia de instalação"
              className="p-1.5 rounded-lg text-[#4C5663] hover:bg-[#ECEFF3] hover:text-[#0F1722] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 text-[0.9375rem] text-[#4C5663] leading-relaxed">
            {isIOS ? (
              <>
                No Safari, toque em{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F1722]">
                  Compartilhar <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                </span>{' '}
                e escolha <strong>Adicionar à Tela de Início</strong>.
              </>
            ) : (
              <>
                Abra o menu do navegador e toque em <strong>Instalar aplicativo</strong> ou{' '}
                <strong>Adicionar à tela inicial</strong> para abrir o NossoBolso como app.
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => void closeDialogSmoothly(dialogRef.current)}
            className="mt-5 w-full rounded-lg bg-[#0E5A4C] px-4 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </dialog>
    </>
  );
};
