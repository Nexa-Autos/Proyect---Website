import { Link } from 'react-router';
import logo from '../assets/nexa-logo-blanco.png';
import { copy } from '../content.copy.ts';
import { IS_TEST } from '../env.ts';
import { siteConfig } from '../site.config.ts';
import { Pending } from './Pending.tsx';

function ContactLine({ label, value, href }: { label: string; value: string | null; href?: string }) {
  if (!value && !IS_TEST) return null;
  return (
    <span>
      {label}: {value ? href ? <a href={href}>{value}</a> : value : <Pending />}
    </span>
  );
}

export function Footer() {
  const { whatsapp, email, address, hours } = siteConfig;
  return (
    <footer className="relief ft">
      <div className="wrap stack">
        <div className="ft-cols">
          <div className="ft-col">
            <img src={logo} alt="Nexa Autos" width={70} height={52} />
            <p>{copy.footer}</p>
          </div>
          <nav className="ft-col" aria-label="Pie de página">
            <strong>Secciones</strong>
            <Link to="/autos">Autos</Link>
            <Link to="/vender">Vende tu auto</Link>
            <Link to="/articulos">Artículos</Link>
            <Link to="/videos">Videos</Link>
            <Link to="/privacidad">Privacidad</Link>
          </nav>
          {(IS_TEST || whatsapp || email || address || hours) && (
            <div className="ft-col">
              <strong>Contacto</strong>
              <ContactLine
                label="WhatsApp"
                value={whatsapp && `+${whatsapp}`}
                href={`https://wa.me/${whatsapp}`}
              />
              <ContactLine label="Correo" value={email} href={`mailto:${email}`} />
              <ContactLine label="Dirección" value={address} />
              <ContactLine label="Horario" value={hours} />
            </div>
          )}
        </div>
        <p className="ft-legal">
          © {new Date().getFullYear()} Nexa Autos. Precios en dólares americanos (US$).
        </p>
      </div>
    </footer>
  );
}
