import React from 'react';
import { Laptop, Smartphone, MonitorSmartphone, Check } from 'lucide-react';
import { useLayoutMode, LayoutMode } from '../context/LayoutContext';

interface DeviceSwitcherProps {
  variant?: 'compact' | 'full' | 'floating';
  className?: string;
}

export const DeviceSwitcher: React.FC<DeviceSwitcherProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { mode, setMode, isMobile, showPhoneFrame, setShowPhoneFrame, windowWidth } = useLayoutMode();

  const options: { id: LayoutMode; label: string; icon: React.FC<{ className?: string }>; desc: string }[] = [
    {
      id: 'auto',
      label: 'Auto',
      icon: MonitorSmartphone,
      desc: 'Adapts automatically to your browser width',
    },
    {
      id: 'laptop',
      label: 'Laptop',
      icon: Laptop,
      desc: 'Desktop workspace with sidebar and full grids',
    },
    {
      id: 'mobile',
      label: 'Mobile',
      icon: Smartphone,
      desc: 'Compact mobile layout with bottom navigation',
    },
  ];

  if (variant === 'full') {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-500/80 shadow-xs ring-1 ring-indigo-500/20'
                    : 'bg-white border-[#e4e4e7] hover:border-[#d4d4d8] hover:bg-[#fafaf9]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[#f4f4f5] text-[#52525b]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#18181b]">{opt.label}</span>
                    {opt.id === 'auto' && (
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-[#e4e4e7] text-[#52525b]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#71717a] mt-1 leading-relaxed">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Device Frame Option (when on desktop screens) */}
        {windowWidth >= 768 && (
          <div className="p-3.5 rounded-xl bg-[#fafaf9] border border-[#e4e4e7] flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#18181b] block">
                Realistic Smartphone Frame (in Mobile mode)
              </span>
              <span className="text-[11px] text-[#71717a] block">
                Displays the mobile view inside a realistic phone mockup with status bar on wide screens.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPhoneFrame(!showPhoneFrame)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                showPhoneFrame ? 'bg-indigo-600' : 'bg-[#d4d4d8]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  showPhoneFrame ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Compact Switcher (e.g. for header or floating bar)
  return (
    <div
      className={`inline-flex items-center p-1 bg-[#f4f4f5] border border-[#e4e4e7] rounded-xl shadow-2xs ${className}`}
      role="group"
      aria-label="Layout view switcher"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const isSelected = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            title={opt.desc}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none ${
              isSelected
                ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                : 'text-[#71717a] hover:text-[#18181b] hover:bg-white/50'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
