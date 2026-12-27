import type { Calendar, Message, Notifier, TentativeEvent } from './notifier';

const PREFIX = '[TEST]';

/** En TEST todo aviso va a la casilla de prueba, nunca al cliente, y con [TEST] en el asunto. */
export class TestModeNotifier implements Notifier {
  constructor(
    private readonly inner: Notifier,
    private readonly testInbox: string,
  ) {}

  send(message: Message): Promise<void> {
    return this.inner.send({ ...message, to: this.testInbox, subject: `${PREFIX} ${message.subject}` });
  }
}

export class TestModeCalendar implements Calendar {
  constructor(private readonly inner: Calendar) {}

  createTentative(event: TentativeEvent): Promise<void> {
    return this.inner.createTentative({ ...event, title: `${PREFIX} ${event.title}`, guests: [] });
  }
}
