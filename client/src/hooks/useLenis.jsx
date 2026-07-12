import { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import Lenis from 'lenis';

const LenisContext = createContext(null);

export function useLenisCtx() {
  return useContext(LenisContext);
}

export function LenisProvider({ children }) {
  const lenisRef = useRef(null);

  useEffect(() => {
    const lenis = new Lenis({ smoothWheel: true });
    lenisRef.current = lenis;

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    const id = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    if (lenisRef.current) lenisRef.current.stop();
    document.documentElement.style.cssText = 'position:relative; overflow:hidden; height:100%';
  }, []);

  const start = useCallback(() => {
    if (lenisRef.current) lenisRef.current.start();
    document.documentElement.style.cssText = '';
  }, []);

  const scrollTo = useCallback((target, opts) => {
    if (lenisRef.current) lenisRef.current.scrollTo(target, opts);
  }, []);

  return (
    <LenisContext.Provider value={{ stop, start, scrollTo, lenisRef }}>
      {children}
    </LenisContext.Provider>
  );
}
