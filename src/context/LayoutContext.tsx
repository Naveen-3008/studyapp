import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type LayoutMode = 'auto' | 'laptop' | 'mobile';

interface LayoutContextType {
  mode: LayoutMode;
  setMode: (mode: LayoutMode) => void;
  isMobile: boolean;
  isLaptop: boolean;
  showPhoneFrame: boolean;
  setShowPhoneFrame: (show: boolean) => void;
  windowWidth: number;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

const STORAGE_KEY = 'studyos_layout_mode';
const FRAME_STORAGE_KEY = 'studyos_phone_frame';

export const LayoutProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<LayoutMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'laptop' || saved === 'mobile' || saved === 'auto') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'auto';
  });

  const [showPhoneFrame, setShowPhoneFrameState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FRAME_STORAGE_KEY);
      if (saved !== null) {
        return saved === 'true';
      }
    } catch {
      // ignore
    }
    return true;
  });

  const [windowWidth, setWindowWidth] = useState<number>(() => {
    return typeof window !== 'undefined' ? window.innerWidth : 1024;
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const setMode = (newMode: LayoutMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(STORAGE_KEY, newMode);
    } catch {
      // ignore
    }
  };

  const setShowPhoneFrame = (show: boolean) => {
    setShowPhoneFrameState(show);
    try {
      localStorage.setItem(FRAME_STORAGE_KEY, String(show));
    } catch {
      // ignore
    }
  };

  const isMobile = mode === 'mobile' ? true : mode === 'laptop' ? false : windowWidth < 768;
  const isLaptop = !isMobile;

  return (
    <LayoutContext.Provider
      value={{
        mode,
        setMode,
        isMobile,
        isLaptop,
        showPhoneFrame,
        setShowPhoneFrame,
        windowWidth,
      }}
    >
      {children}
    </LayoutContext.Provider>
  );
};

const defaultLayoutValue: LayoutContextType = {
  mode: 'auto',
  setMode: () => {},
  isMobile: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  isLaptop: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  showPhoneFrame: true,
  setShowPhoneFrame: () => {},
  windowWidth: typeof window !== 'undefined' ? window.innerWidth : 1024,
};

export const useLayoutMode = (): LayoutContextType => {
  const context = useContext(LayoutContext);
  return context || defaultLayoutValue;
};
