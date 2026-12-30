import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import logo from '../assets/nexa-logo-blanco.png';
import { CloseIcon, MenuIcon } from './icons.tsx';

const LINKS = [
  { to: '/autos', label: 'Autos' },
  { to: '/vender', label: 'Vende tu auto' },
  { to: '/articulos', label: 'Artículos' },
  { to: '/videos', label: 'Videos' },
];

function NavLinks() {
  return (
    <>
      {LINKS.map((link) => (
        <NavLink key={link.to} to={link.to}>
          {link.label}
        </NavLink>
      ))}
    </>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { key, pathname } = useLocation();
  // En el Inicio el menú va sobre la portada y se vuelve sólido al bajar.
  const over = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!over) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [over]);

  // Se cierra al navegar.
  useEffect(() => setOpen(false), [key]);

  // Escape, toque fuera y foco retenido mientras está abierto.
  useEffect(() => {
    if (!open) return undefined;
    const header = headerRef.current!;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...header.querySelectorAll<HTMLElement>('a[href], button')].filter(
        (element) => element.offsetParent !== null,
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const inside = header.contains(document.activeElement);
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!header.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <header className={over ? `hd over${scrolled || open ? ' solid' : ''}` : 'hd'} ref={headerRef}>
      <div className="wrap hd-row">
        <Link to="/" className="brand">
          <img src={logo} alt="Nexa Autos, inicio" width={70} height={52} />
        </Link>
        <nav className="desk top" aria-label="Secciones">
          <NavLinks />
        </nav>
        <Link to="/#contacto" className="btn primary desk">
          Contáctanos
        </Link>
        <button
          ref={toggleRef}
          type="button"
          className="mob btn line menu-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="menu-movil"
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
      {open && (
        <nav id="menu-movil" className="mob menu-panel" aria-label="Menú móvil">
          <NavLinks />
          <Link to="/#contacto" className="btn primary">
            Contáctanos
          </Link>
        </nav>
      )}
    </header>
  );
}
