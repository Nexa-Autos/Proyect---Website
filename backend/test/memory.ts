import type { Deps } from '../src/app';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import type { Doc, PrivateCollection, PublicCollection, Store, UploadRecord } from '../src/data/store';
import type { FileStorage } from '../src/files/storage';
import { noCaptcha } from '../src/http/captcha';
import type { Message, TentativeEvent } from '../src/notify/notifier';
import { localEnv } from './env';

export class MemoryStore implements Store {
  readonly data = new Map<string, Map<string, Doc>>();
  readonly uploads = new Map<string, UploadRecord>();

  collection(name: string): Map<string, Doc> {
    let found = this.data.get(name);
    if (!found) this.data.set(name, (found = new Map()));
    return found;
  }

  async list(name: PublicCollection) {
    return [...this.collection(name).values()];
  }
  async get(name: PublicCollection, id: string) {
    return this.collection(name).get(id) ?? null;
  }
  async exists(name: PrivateCollection, id: string) {
    return this.collection(name).has(id);
  }
  async create(name: PrivateCollection, id: string, data: Doc) {
    if (this.collection(name).has(id)) return false;
    this.collection(name).set(id, data);
    return true;
  }
  async createUpload(id: string, record: UploadRecord) {
    this.uploads.set(id, record);
  }
  async claimUpload(id: string, owner: string) {
    const record = this.uploads.get(id);
    if (!record || (record.claimedBy !== null && record.claimedBy !== owner)) return null;
    record.claimedBy = owner;
    return record;
  }
}

export class MemoryStorage implements FileStorage {
  readonly files = new Map<string, Buffer>();

  async signUpload(path: string, contentType: string) {
    return {
      url: `https://storage.invalid/${path}`,
      method: 'PUT' as const,
      headers: { 'content-type': contentType },
      expiresAt: new Date('2026-12-28T00:00:00Z'),
    };
  }
  async size(path: string) {
    return this.files.get(path)?.length ?? null;
  }
  async read(path: string) {
    return this.files.get(path)!;
  }
  async write(path: string, content: Buffer) {
    this.files.set(path, content);
  }
  async remove(path: string) {
    this.files.delete(path);
  }
}

export async function testApp(env: NodeJS.ProcessEnv = {}, overrides: Partial<Deps> = {}) {
  const store = new MemoryStore();
  const storage = new MemoryStorage();
  const sent: Message[] = [];
  const events: TentativeEvent[] = [];
  const app = await buildApp({
    config: loadConfig({ ...localEnv, ...env }),
    store,
    storage,
    notifier: { send: async (message) => void sent.push(message) },
    calendar: { createTentative: async (event) => void events.push(event) },
    captcha: noCaptcha,
    // Domingo 27/12/2026 al mediodía en Lima.
    now: () => new Date('2026-12-27T17:00:00Z'),
    ...overrides,
  });
  return { app, store, storage, sent, events };
}
