import type { OpencodeStorageApi } from "../../src/types.ts";

type StoredValue = Parameters<OpencodeStorageApi["set"]>[1];

export class FakeOpencodeStorageApi {
  readonly valuesByKey = new Map<string, StoredValue>();

  getApi(): OpencodeStorageApi {
    return this as unknown as OpencodeStorageApi;
  }

  async get(key: string): Promise<StoredValue | undefined> {
    return this.valuesByKey.get(key);
  }

  // Stores before returning, so a write the code under test doesn't await is visible right after the call.
  set(key: string, value: StoredValue): Promise<void> {
    this.valuesByKey.set(key, value);
    return Promise.resolve();
  }
}
