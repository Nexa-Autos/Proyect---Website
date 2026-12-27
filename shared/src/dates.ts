const limaDay = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

/** Días que se pueden pedir: los próximos 14, sin hoy ni domingos, en hora de Lima (YYYY-MM-DD). */
export const appointmentDates = (now: Date = new Date(), span = 14): string[] => {
  const today = new Date(`${limaDay(now)}T12:00:00Z`);
  const dates: string[] = [];
  for (let offset = 1; offset <= span; offset += 1) {
    const day = new Date(today);
    day.setUTCDate(today.getUTCDate() + offset);
    if (day.getUTCDay() !== 0) dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
};
