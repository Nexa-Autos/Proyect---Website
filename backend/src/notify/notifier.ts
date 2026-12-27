/** Aviso al equipo. No lleva datos personales: solo qué llegó y con qué identificador. */
export interface Message {
  to: string;
  subject: string;
  body: string;
}

export interface TentativeEvent {
  title: string;
  date: string;
  slot: 'morning' | 'afternoon';
  guests: string[];
}

export interface Notifier {
  send(message: Message): Promise<void>;
}

export interface Calendar {
  createTentative(event: TentativeEvent): Promise<void>;
}
