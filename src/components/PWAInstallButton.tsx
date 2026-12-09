import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { Language } from '../types/report';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'drawer' | 'card' | 'sidebar';
  onInstalledOrTriggered?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'card',
  onInstalledOrTriggered,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const label = isInstallable
    ? lang === 'bn'
      ? 'অ্যাপ ইনস্টল করুন'
      : 'Install App'
    : lang === 'bn'
    ? 'হোম স্ক্রিনে যোগ করুন'
    : 'Add to Home Screen';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onInstalledOrTriggered?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'drawer' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full min-h-[48px] px-4 rounded-full flex items-center gap-3.5 text-[15.5px] font-semibold text-[#115E35] bg-[#E8F5ED] hover:bg-[#D7EFE1] transition-colors cursor-pointer text-left"
        >
          <span className="text-[#136B3D] shrink-0">
            <Smartphone className="w-5 h-5" />
          </span>
          <span className="truncate">{label}</span>
        </button>
      )}

      {variant === 'card' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#E8F5ED] hover:bg-[#D7EFE1] text-[#115E35] text-sm font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#136B3D] shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-[#1D2822]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#136B3D]">
                {lang === 'bn'
                  ? 'iPhone / iPad-এ ইনস্টল করুন'
                  : 'Install on iPhone / iPad'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-lg hover:bg-[#EFF4F0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-sm text-[#45524B] leading-relaxed">
              {lang === 'bn' ? (
                <>
                  ১. Safari ব্রাউজারের নিচে থাকা <strong>Share</strong> বাটনে ট্যাপ করুন।
                  <br />
                  ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                </>
              ) : (
                <>
                  1. Tap the <strong>Share</strong> button in the Safari toolbar.
                  <br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full h-10 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'bn' ? 'ঠিক আছে' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
