import type { Plugin } from "@opencode/plugin/tui";
import { Show } from "solid-js";

import type { OpencodeTheme } from "../types.ts";
import type { UsageReport, UsageWindow } from "../usage/types.ts";
import { formatBar, formatDuration, formatPercent } from "./format.ts";
import { EMPTY_TUI_SNAPSHOT, isTuiSnapshot, TuiRpc } from "./rpc.ts";
import type { TuiSnapshot } from "./rpc.ts";

const COUNTDOWN_INTERVAL_MS = 30_000;
const ERROR_PERCENT = 90;
const LABEL_WIDTH = 8;
const PERCENT_WIDTH = 4;
const WARNING_PERCENT = 70;

export function registerSidebar(context: Plugin.Context): () => void {
  const [storage, updateStorage] = context.storage.memory<{ snapshot: TuiSnapshot; now: number }>("usage", {
    initial: { snapshot: EMPTY_TUI_SNAPSHOT, now: Date.now() },
  });
  const rpc = context.client.rpc(TuiRpc);

  const recordSnapshot = (snapshot: unknown): void => {
    if (!isTuiSnapshot(snapshot)) {
      return;
    }
    updateStorage((draft) => {
      draft.snapshot = snapshot;
    });
  };

  let hasUpdate = false;
  void rpc
    .snapshot({})
    .then((snapshot) => {
      // An update event that arrived in the meantime is newer than this answer, so it is kept.
      if (!hasUpdate) {
        recordSnapshot(snapshot);
      }
    })
    .catch(() => undefined);

  const disposeEventListener = rpc.events.on("updated", (event) => {
    hasUpdate = true;
    recordSnapshot(event.data);
  });
  const countdownTimer = setInterval(
    () =>
      updateStorage((draft) => {
        draft.now = Date.now();
      }),
    COUNTDOWN_INTERVAL_MS,
  );

  const disposeUiSlot = context.ui.slot({
    prepend: "sidebar.content",
    render: () => (
      <Show when={storage.snapshot.reports.length > 0}>
        <box>
          <text fg={context.theme.text.base}>
            <b>Usage</b>
          </text>
          <box gap={1}>
            {storage.snapshot.reports.map((report) => renderProviderSection(report, storage.now, context.theme))}
          </box>
        </box>
      </Show>
    ),
  });

  return () => {
    disposeEventListener();
    clearInterval(countdownTimer);
    disposeUiSlot();
  };
}

function getBarColor(percent: number, theme: OpencodeTheme) {
  if (percent >= ERROR_PERCENT) {
    return theme.text.feedback.error.base;
  }
  if (percent >= WARNING_PERCENT) {
    return theme.text.feedback.warning.base;
  }
  return theme.text.base;
}

function formatStatus(report: UsageReport, now: number): string | undefined {
  if (report.error === "sign_in") {
    return "sign in again";
  }
  if (!report.error) {
    return undefined;
  }
  return report.fetchedAt ? `${formatDuration(now - report.fetchedAt)} old` : "unavailable";
}

function renderProviderSection(report: UsageReport, now: number, theme: OpencodeTheme) {
  const status = formatStatus(report, now);

  return (
    <box>
      <text fg={theme.text.base}>
        {report.name}
        {status && <span style={{ fg: theme.text.muted }}>{` · ${status}`}</span>}
      </text>
      {report.windows.map((window) => renderWindowRow(window, now, theme))}
    </box>
  );
}

function renderWindowRow(window: UsageWindow, now: number, theme: OpencodeTheme) {
  const label = window.label.padEnd(LABEL_WIDTH);
  const bar = formatBar(window.usedPercent);
  const percent = formatPercent(window.usedPercent).padStart(PERCENT_WIDTH);
  const resetsIn = window.resetsAt === undefined ? "" : `  ${formatDuration(window.resetsAt - now)}`;

  return (
    <text fg={theme.text.muted}>
      {label}
      <span style={{ fg: getBarColor(window.usedPercent, theme) }}>{bar}</span>
      {` ${percent}${resetsIn}`}
    </text>
  );
}
