import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playButtonClick(660);
          void install();
        }}
        title="Install App"
        aria-label="Install App"
        className="min-w-[40px] min-h-[40px] px-2 bg-emerald-500 border-2 border-white text-slate-950 hover:bg-emerald-400 flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="hidden md:inline font-pixel text-[9px]">INSTALL</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            soundEngine.playButtonClick(660);
            setShowIOSGuide(true);
          }}
          title="Install on iPad / iPhone"
          aria-label="Install on iPad or iPhone"
          className="min-w-[40px] min-h-[40px] px-2 bg-emerald-500 border-2 border-white text-slate-950 hover:bg-emerald-400 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline font-pixel text-[9px]">APP</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="pixel-box w-full max-w-sm p-5 bg-[#12172a] border-emerald-400 flex flex-col gap-3.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-pixel text-xs text-emerald-300">
                  INSTALL ON IPAD / IPHONE
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="p-1.5 bg-slate-800 border-2 border-slate-600 text-slate-200 hover:border-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="pixel-box-dark p-3 font-retro text-xl text-slate-200 flex flex-col gap-2">
                <p className="flex items-center gap-2">
                  <span className="font-pixel text-[10px] text-amber-300">1.</span>
                  <span>Tap the</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-800 border border-slate-500 text-sky-300">
                    <Share className="w-3.5 h-3.5" />
                    Share
                  </span>
                  <span>button in Safari.</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="font-pixel text-[10px] text-amber-300">2.</span>
                  <span>
                    Tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </p>
                <p className="text-base text-emerald-300">
                  Launches full-screen without browser bars and works offline!
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="pixel-btn w-full min-h-[46px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-xs cursor-pointer"
              >
                GOT IT
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
