import type { Car, Report } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { asset } from '../env.ts';
import { date } from '../lib/format.ts';
import { REPORT_LABELS, reportPath, type ReportKind } from '../lib/params.ts';
import { Dialog } from './Dialog.tsx';
import { CloseIcon } from './icons.tsx';

const KINDS: ReportKind[] = ['inspection', 'plateAnalysis'];

const href = (report: Report) => (/^https:/.test(report.url) ? report.url : asset(report.url));

/** Informes de Autodetect de un auto. Sin informe publicado, se puede pedir. */
export function Reports({ car }: { car: Car }) {
  const [open, setOpen] = useState<ReportKind | null>(null);
  const report = open ? car.reports?.[open] : undefined;
  const close = () => setOpen(null);

  return (
    <div className="actions reports">
      {KINDS.map((kind) => (
        <button key={kind} type="button" className="btn line" onClick={() => setOpen(kind)}>
          {REPORT_LABELS[kind]}
        </button>
      ))}
      {open && (
        <Dialog label={REPORT_LABELS[open]} className={report ? 'modal viewer' : 'modal'} onClose={close}>
          <div className="modal-head">
            <h2>{REPORT_LABELS[open]}</h2>
            <button type="button" className="modal-close" onClick={close} aria-label="Cerrar">
              <CloseIcon />
            </button>
          </div>
          {report ? (
            <>
              <p className="muted">
                {/* Una fecha sin hora se lee al mediodía para que no cambie de día en Lima. */}
                {report.date && `Informe del ${date(`${report.date}T12:00:00Z`)}. `}
                <a href={href(report)} target="_blank" rel="noopener noreferrer">
                  Abrir en otra pestaña
                </a>
              </p>
              <iframe src={href(report)} title={REPORT_LABELS[open]} />
            </>
          ) : (
            <>
              <p>Este informe todavía no está publicado. Pídelo y te lo enviamos.</p>
              <Link to={reportPath(car.code, open)} className="btn primary">
                Solicitar informe
              </Link>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
