import type { TuiSnapshot } from "../../src/tui/rpc.ts";
import type { OpencodeRpcApi } from "../../src/types.ts";

export class FakeOpencodeRpcApi {
  readonly emitRequests: Array<TuiSnapshot> = [];
  #answerSnapshot: (() => Promise<TuiSnapshot>) | undefined;

  getApi(): OpencodeRpcApi {
    return this as unknown as OpencodeRpcApi;
  }

  async register(_rpc: unknown, handlers: { snapshot: () => Promise<TuiSnapshot> }) {
    this.#answerSnapshot = handlers.snapshot;
    return {
      events: {
        emit: async (_name: string, snapshot: TuiSnapshot) => {
          this.emitRequests.push(snapshot);
        },
      },
      dispose: async () => undefined,
    };
  }

  async sendSnapshotRequest(): Promise<TuiSnapshot> {
    if (!this.#answerSnapshot) {
      throw new Error("No snapshot handler registered");
    }
    return this.#answerSnapshot();
  }
}
