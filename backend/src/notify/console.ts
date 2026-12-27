import type { Calendar, Message, Notifier, TentativeEvent } from './notifier';

type Log = (entry: Record<string, unknown>) => void;

const toStdout: Log = (entry) => console.log(JSON.stringify(entry));

/** Única versión disponible hasta que exista Google Workspace. No registra destinatarios. */
export class ConsoleNotifier implements Notifier {
  constructor(private readonly log: Log = toStdout) {}

  async send({ subject, body }: Message): Promise<void> {
    this.log({ severity: 'INFO', event: 'notification', subject, body });
  }
}

export class ConsoleCalendar implements Calendar {
  constructor(private readonly log: Log = toStdout) {}

  async createTentative({ title, date, slot }: TentativeEvent): Promise<void> {
    this.log({ severity: 'INFO', event: 'calendar', title, date, slot });
  }
}
