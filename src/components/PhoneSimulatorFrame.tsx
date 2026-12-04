import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Laptop, Smartphone, Eye, EyeOff } from 'lucide-react';
import { useLayoutMode } from '../context/LayoutContext';

interface PhoneSimulatorFrameProps {
  children: React.ReactNode;
}

export const PhoneSimulatorFrame: React.FC<PhoneSimulatorFrameProps> = ({ children }) => {
  const { mode, setMode, showPhoneFrame, setShowPhoneFrame, windowWidth } = useLayoutMode();
  const [currentTime, setCurrentTime] = useState('9:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      setCurrentTime(`${hours}:${minutes < 10 ? '0' : ''}${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  // Only render the simulator frame when on a screen wide enough (>= 768px) and user chose mobile
  if (windowWidth < 768 || mode !== 'mobile' || !showPhoneFrame) {
    return <div className="w-full min-h-screen bg-[#fafaf9]">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#18181b]/5 backdrop-blur-xs flex flex-col items-center justify-start py-6 px-4">
      {/* Top Simulator Control Bar */}
      <div className="w-full max-w-[420px] mb-4 flex items-center justify-between px-2 py-1.5 bg-white/90 backdrop-blur-md rounded-2xl border border-[#e4e4e7] shadow-sm text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold text-[#18181b] flex items-center gap-1">
            <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
            Mobile Phone View
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPhoneFrame(false)}
            title="Toggle bezel frame"
            className="p-1.5 rounded-lg hover:bg-[#f4f4f5] text-[#71717a] hover:text-[#18181b] transition-colors cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMode('laptop')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] transition-colors cursor-pointer"
          >
            <Laptop className="w-3 h-3" />
            <span>Switch to Laptop</span>
          </button>
        </div>
      </div>

      {/* Realistic Smartphone Shell */}
      <div className="relative w-full max-w-[412px] h-[860px] max-h-[calc(100vh-80px)] bg-[#18181b] p-3 rounded-[52px] shadow-2xl ring-1 ring-black/20 flex flex-col">
        {/* Outer Phone Bezel Accents */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-[#27272a] rounded-b-md" />

        {/* Screen Container */}
        <div className="relative w-full h-full bg-[#fafaf9] rounded-[42px] overflow-hidden flex flex-col border border-[#27272a] [transform:translateZ(0)]">
          {/* Dynamic Island / Status Bar */}
          <div className="w-full h-11 bg-white px-6 pt-2 pb-1 flex items-center justify-between text-xs font-semibold text-[#18181b] select-none shrink-0 border-b border-[#f0f0f2]/60 z-50">
            {/* Time */}
            <span className="text-[12px] font-bold tracking-tight">{currentTime}</span>

            {/* Dynamic Island */}
            <div className="w-24 h-5 bg-[#18181b] rounded-full flex items-center justify-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#09090b]" />
              <div className="w-2 h-2 rounded-full bg-indigo-500/60" />
            </div>

            {/* Battery & Signals */}
            <div className="flex items-center gap-1.5 text-[#27272a]">
              <div className="flex items-end gap-0.5 h-2.5">
                <span className="w-0.5 h-1 bg-current rounded-xs" />
                <span className="w-0.5 h-1.5 bg-current rounded-xs" />
                <span className="w-0.5 h-2 bg-current rounded-xs" />
                <span className="w-0.5 h-2.5 bg-current rounded-xs" />
              </div>
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Interactive Screen Scrollable Area */}
          <div className="flex-1 w-full overflow-y-auto overflow-x-hidden relative bg-[#fafaf9]">
            {children}
          </div>

          {/* Home Indicator Pill */}
          <div className="w-full h-5 bg-white/90 backdrop-blur-xs flex items-center justify-center shrink-0 border-t border-[#f0f0f2]/50 z-50">
            <div className="w-32 h-1 bg-[#71717a]/40 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
