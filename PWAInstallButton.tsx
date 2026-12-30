import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Proqramı telefona / planşetə / kompüterə yüklə"
        className={`inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 border ${
          compact
            ? 'px-2.5 py-1.5 text-[11px] bg-[#14172B] border-[#313761] text-[#93C5FD] hover:bg-[#2A2156]'
            : 'px-3 py-2 text-xs bg-[#14172B] border-[#313761] text-[#93C5FD] hover:bg-[#2A2156] hover:border-[var(--accent)]/60'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isInstallable ? 'Yüklə' : 'App / APK'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#121426] border border-[#313761] p-5 shadow-2xl space-y-4 text-[#F4F5FF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#2A2156] border border-[var(--accent)]/40 flex items-center justify-center text-[#60A5FA] shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold">MOSUNUS PAINT — Quraşdırma</h3>
                  <p className="text-[11px] text-[#A4A9CC]">Android, iPhone/iPad, Planşet və Kompüter</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#CBD5E1] leading-relaxed">
              <div className={`p-3 rounded-xl border ${isAndroid ? 'bg-[#192334] border-[var(--accent)]/50' : 'bg-[#0F1122] border-[#272C4F]'}`}>
                <div className="font-semibold text-white mb-1">Android Telefon / Planşet (Normal App)</div>
                <p>Chrome brauzerində yuxarı sağdakı <strong>⋮</strong> menyusuna toxunun → <strong>"Add to Home screen"</strong> və ya <strong>"Install app"</strong> seçin. Proqram tam ekran və oflayn işləyən əsl tətbiq kimi əlavə olunur.</p>
              </div>

              <div className={`p-3 rounded-xl border ${isIOS ? 'bg-[#192334] border-[var(--accent)]/50' : 'bg-[#0F1122] border-[#272C4F]'}`}>
                <div className="font-semibold text-white mb-1">iPhone / iPad (Safari)</div>
                <p>Safari-nin alt/üst panelindəki <strong>Share (Paylaş)</strong> düyməsinə toxunun → <strong>"Add to Home Screen" (Əsas ekrana əlavə et)</strong> seçin.</p>
              </div>

              <div className="p-3 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                <div className="font-semibold text-white mb-1">APK Faylı kimi Necə Almalı?</div>
                <p>
                  Tətbiqi əvvəlcə <strong>Publish</strong> edin (paylaşılan URL alın). Sonra pulsuz <strong>PWABuilder.com</strong> saytına həmin linki yapışdırıb <strong>Package for stores → Android (APK / AAB)</strong> düyməsinə basaraq birbaşa imzalanmış <strong>.apk</strong> faylı yükləyə bilərsiniz.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                <div className="font-semibold text-white mb-1">Kompüter (Chrome / Edge)</div>
                <p>Ünvan sətrinin sağındakı <strong>Install</strong> ikonuna klikləyin və ya menyudan <strong>"Install MOSUNUS PAINT"</strong> seçin.</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition-colors"
            >
              Bağla
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-12 left-3 z-[90] flex items-center gap-1.5 rounded-lg bg-amber-600/95 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Oflayn rejim</span>
    </div>
  );
}
