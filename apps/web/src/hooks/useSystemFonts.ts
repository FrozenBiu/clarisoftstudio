import { useState, useEffect } from 'react';

const DEFAULT_FONTS = [
  'Arial',
  'Calibri',
  'Cambria',
  'Comic Sans MS',
  'Consolas',
  'Courier New',
  'Georgia',
  'Impact',
  'Lucida Console',
  'Segoe UI',
  'Swiss 721',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana'
];

let cachedSystemFonts: string[] | null = null;

export function useSystemFonts(): string[] {
  const [fonts, setFonts] = useState<string[]>(cachedSystemFonts || DEFAULT_FONTS);

  useEffect(() => {
    if (cachedSystemFonts && cachedSystemFonts.length > 0) {
      setFonts(cachedSystemFonts);
      return;
    }

    let isMounted = true;
    async function loadFonts() {
      // 1. Electron IPC system fonts
      if (window.electronAPI?.getSystemFonts) {
        try {
          const sysFonts = await window.electronAPI.getSystemFonts();
          if (isMounted && sysFonts && sysFonts.length > 0) {
            cachedSystemFonts = sysFonts;
            setFonts(sysFonts);
            return;
          }
        } catch {
          // fallback
        }
      }

      // 2. Browser Local Font Access API (queryLocalFonts)
      if ('queryLocalFonts' in window) {
        try {
          const localFonts = await (window as any).queryLocalFonts();
          const names = Array.from(new Set(localFonts.map((f: any) => f.family))).sort() as string[];
          if (isMounted && names.length > 0) {
            cachedSystemFonts = names;
            setFonts(names);
            return;
          }
        } catch {
          // user denied permission or not supported
        }
      }
    }

    loadFonts();
    return () => {
      isMounted = false;
    };
  }, []);

  return fonts;
}
