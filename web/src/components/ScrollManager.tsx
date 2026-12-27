import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** Al cambiar de página sube al inicio; con #ancla lleva a la sección. */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    const changedPage = previous.current !== pathname;
    previous.current = pathname;
    if (hash) {
      // La sección puede aparecer cuando terminan de llegar los datos.
      let tries = 0;
      const timer = window.setInterval(() => {
        const target = document.getElementById(hash.slice(1));
        tries += 1;
        if (target) target.scrollIntoView();
        if (target || tries > 20) window.clearInterval(timer);
      }, 50);
      return () => window.clearInterval(timer);
    }
    if (changedPage) window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash, key]);

  return null;
}
