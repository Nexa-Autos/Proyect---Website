import type { AppointmentReason, Service, Term } from '@nexa/shared';

/** Valores que viajan en la URL (?servicio=, ?plazo=, ?motivo=). */
export const SERVICE_PARAM: Record<Service, string> = {
  brokerage: 'intermediacion',
  quick_sale: 'venta-rapida',
};
export const TERM_PARAM: Record<Term, string> = {
  asap: 'cuanto-antes',
  month: 'este-mes',
  no_rush: 'sin-apuro',
};
export const REASON_PARAM: Record<AppointmentReason, string> = {
  buy: 'compra',
  brokerage: 'intermediacion',
  quick_sale: 'venta-rapida',
  advice: 'asesoria',
};

export const fromParam = <K extends string>(
  map: Record<K, string>,
  value: string | null,
): K | undefined => (Object.keys(map) as K[]).find((key) => map[key] === value);

export const TERM_LABELS: Record<Term, string> = {
  no_rush: 'Sin apuro',
  month: 'En este mes',
  asap: 'Cuanto antes',
};

export const recommendedService = (term: Term): Service =>
  term === 'asap' ? 'quick_sale' : 'brokerage';

export const sellPath = (service: Service, km?: number, term?: Term): string => {
  const params = new URLSearchParams({ servicio: SERVICE_PARAM[service] });
  if (km !== undefined) params.set('km', String(km));
  if (term) params.set('plazo', TERM_PARAM[term]);
  return `/vender/solicitud?${params}`;
};

/** Informes de Autodetect; ?informe= dice cuál se está pidiendo. */
export const REPORT_PARAM = {
  inspection: 'inspeccion',
  plateAnalysis: 'analisis-de-placa',
} as const;
export type ReportKind = keyof typeof REPORT_PARAM;
export const REPORT_LABELS: Record<ReportKind, string> = {
  inspection: 'Inspección Autodetect',
  plateAnalysis: 'Análisis de placa Autodetect',
};

export const reportPath = (carCode: string, kind: ReportKind): string =>
  `/cita?${new URLSearchParams({ motivo: REASON_PARAM.buy, auto: carCode, informe: REPORT_PARAM[kind] })}`;
