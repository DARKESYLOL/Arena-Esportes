import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private storage: Storage | null = null;
  private initialization: Promise<void> | null = null;

  constructor(private readonly storageFactory: Storage) {}

  async initialize(): Promise<void> {
    if (this.storage) {
      return;
    }

    if (!this.initialization) {
      this.initialization = this.storageFactory.create().then((storage) => {
        this.storage = storage;
      });
    }

    await this.initialization;
  }

  async get<T>(key: string): Promise<T | null> {
    await this.initialize();
    return (await this.storage?.get(key)) ?? null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.initialize();
    await this.storage?.set(key, value);
  }

  async remove(key: string): Promise<void> {
    await this.initialize();
    await this.storage?.remove(key);
  }

  async clear(): Promise<void> {
    await this.initialize();
    await this.storage?.clear();
  }
}
