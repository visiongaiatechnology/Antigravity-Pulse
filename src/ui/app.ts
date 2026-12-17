import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import type { AggregatedPulseReport } from '../core/aggregator.js';
import type { QuotaWindow } from '../core/cli-adapter.js';
import {
  formatInteger,
  formatPercent,
  formatUsd,
  resolveLocale,
  TRANSLATIONS,
  type SupportedLocale,
} from '../core/i18n.js';

interface PulseSessionListItem {
  conversationId: string;
  lastModifiedIso: string;
}

interface PulsePayload {
  report: AggregatedPulseReport;
  sessions: PulseSessionListItem[];
}

const app = new App({ name: 'Antigravity Pulse', version: '0.1.4' }, {});

const AUTO_REFRESH_INTERVAL_MS = 5_000;

let currentLocale: SupportedLocale = 'en';
let userOverrodeLocale = false;
let currentPayload: PulsePayload | null = null;
let pinnedConversationId: string | null = null;
let isRefreshing = false;
let pollTimerId: number | null = null;

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

function applyLocaleTexts(): void {
  const t = TRANSLATIONS[currentLocale];
  document.documentElement.lang = currentLocale;

  el('vgt-credit-text').textContent = t.brandCredit;
  el('locale-select-label').textContent = t.languageLabel;
  el('refresh-btn-label').textContent = t.refreshButton;
  el('app-title').textContent = t.appName;
  el('session-label').textContent = t.sessionSelectorLabel;
  el('hero-cost-label').textContent = t.estimatedSessionCost;
  el('hero-cost-note').textContent = t.costEstimateNote;
  el('kpi-savings-label').textContent = t.cacheSavings;
  el('kpi-hitrate-label').textContent = t.cacheHitRate;
  el('buckets-title').textContent = t.tokenBucketsTitle;
  el('label-uncached-in').textContent = t.bucketUncachedInput;
  el('label-cache-hit').textContent = t.bucketCacheHit;
  el('label-cache-write').textContent = t.bucketCacheWrite;
  el('label-output').textContent = t.bucketOutput;
  el('label-total').textContent = t.bucketTotal;
  el('label-quota').textContent = t.quotaLabel;
  el('quota-5h-label').textContent = t.quotaFiveHourLabel;
  el('quota-weekly-label').textContent = t.quotaWeeklyLabel;
  el('recent-title').textContent = t.recentCallsTitle;
  el('th-turn').textContent = t.colTurn;
  el('th-model').textContent = t.colModel;
  el('th-tokens').textContent = t.colTokens;
  el('th-cost').textContent = t.colCost;
  el('footer-pricing').textContent = t.pricingSourceLabel;
  el('footer-privacy').textContent = t.privacyNotice;

  if (!currentPayload) {
    el('status-text').textContent = t.statusNoData;
    el('val-quota').textContent = t.quotaUnavailable;
    el('hero-quota-unavailable').textContent = t.quotaRequiresCli;
    el('empty-state-text').textContent = t.noSessionsFound;
  }

  const localeSelect = el<HTMLSelectElement>('locale-select');
  localeSelect.value = currentLocale;
}

function renderPayload(payload: PulsePayload): void {
  currentPayload = payload;
  const t = TRANSLATIONS[currentLocale];
  const r = payload.report;

  // Populate session dropdown safely using textContent
  const sessionSelect = el<HTMLSelectElement>('session-select');
  sessionSelect.replaceChildren();
  const activeShortId = r.conversationId && r.conversationId !== 'none'
    ? (r.conversationId.length > 10 ? `${r.conversationId.slice(0, 8)}…` : r.conversationId)
    : '—';

  const autoOpt = document.createElement('option');
  autoOpt.value = '';
  autoOpt.textContent = `${t.sessionAutoLabel} · ${activeShortId}`;
  autoOpt.selected = pinnedConversationId === null;
  sessionSelect.appendChild(autoOpt);

  if (payload.sessions.length === 0) {
    sessionSelect.disabled = true;
  } else {
    sessionSelect.disabled = false;
    for (const s of payload.sessions) {
      const opt = document.createElement('option');
      opt.value = s.conversationId;
      const shortId = s.conversationId.length > 14 ? `${s.conversationId.slice(0, 8)}…` : s.conversationId;
      const dateStr = new Intl.DateTimeFormat(currentLocale, {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(s.lastModifiedIso));
      opt.textContent = `${shortId} (${dateStr})`;
      opt.selected = pinnedConversationId === s.conversationId;
      sessionSelect.appendChild(opt);
    }
  }

  const statusBadge = el('status-badge');
  const statusText = el('status-text');
  statusBadge.classList.remove('status-live', 'status-warn', 'status-neutral');

  const shell = el('app');
  if (!r.hasData) {
    shell.dataset.state = 'neutral';
    statusBadge.classList.add('status-neutral');
    statusText.textContent = t.statusNoData;
    el('empty-state').classList.remove('hidden');
    el('empty-state-text').textContent = t.noSessionsFound;
    el('telemetry-content').classList.add('hidden');
    el('unpriced-banner').classList.add('hidden');
    el('cache-bar-fill').style.width = '0%';
    return;
  }

  el('empty-state').classList.add('hidden');
  el('telemetry-content').classList.remove('hidden');

  if (r.unpricedCallCount > 0) {
    shell.dataset.state = 'warn';
    statusBadge.classList.add('status-warn');
    statusText.textContent = `${t.statusActive} · ${t.unpricedBadge}`;
    el('unpriced-banner').classList.remove('hidden');
    el('unpriced-banner-text').textContent = `${t.statusUnpricedWarning}: ${r.unpricedModels.join(', ')}`;
  } else {
    shell.dataset.state = 'live';
    statusBadge.classList.add('status-live');
    statusText.textContent = t.statusActive;
    el('unpriced-banner').classList.add('hidden');
  }

  const ctxLabel =
    r.activeContextTier === 'long_gt_200k'
      ? t.contextLong
      : r.activeContextTier === 'standard'
        ? t.contextStandard
        : t.contextUnknown;

  const modelLabel = r.activeModelDisplay ?? r.activeModel ?? '—';
  el('model-tier-chip').textContent = `${modelLabel} · ${ctxLabel}`;
  el('hero-cost-value').textContent =
    r.pricedCallCount === 0 && r.unpricedCallCount > 0
      ? t.unpricedBadge
      : formatUsd(r.costs.totalUsd, currentLocale);

  el('kpi-savings-value').textContent =
    r.costs.cacheSavingsUsd !== null ? formatUsd(r.costs.cacheSavingsUsd, currentLocale) : t.cacheUnavailable;

  el('kpi-hitrate-value').textContent =
    r.cacheHitRatePercent !== null ? formatPercent(r.cacheHitRatePercent, currentLocale) : t.cacheUnavailable;

  const barPct =
    r.cacheHitRatePercent !== null ? Math.max(0, Math.min(100, r.cacheHitRatePercent)) : 0;
  el('cache-bar-fill').style.width = `${barPct.toFixed(1)}%`;

  el('val-uncached-in').textContent = formatInteger(r.tokens.uncachedInput, currentLocale);
  el('val-cache-hit').textContent = formatInteger(r.tokens.cacheRead, currentLocale);

  const cacheWriteRow = el('row-cache-write');
  if (r.tokens.cacheWrite !== null) {
    cacheWriteRow.classList.remove('hidden');
    el('val-cache-write').textContent = formatInteger(r.tokens.cacheWrite, currentLocale);
  } else {
    cacheWriteRow.classList.add('hidden');
  }

  el('val-output').textContent = formatInteger(r.tokens.output, currentLocale);
  el('val-total').textContent = formatInteger(r.tokens.total, currentLocale);

  const heroQuotaGrid = el('hero-quota-grid');
  const heroQuotaNote = el('hero-quota-unavailable');
  const formatWindow = (w: QuotaWindow | null): string => {
    if (!w) return '—';
    return `${formatPercent(w.remainingPercent, currentLocale)} ${t.quotaLeftSuffix}`;
  };

  if (r.quota.available && (r.quota.fiveHour || r.quota.weekly)) {
    heroQuotaGrid.classList.remove('hidden');
    heroQuotaNote.classList.add('hidden');
    el('quota-5h-value').textContent = formatWindow(r.quota.fiveHour);
    el('quota-weekly-value').textContent = formatWindow(r.quota.weekly);
    el('quota-5h-bar').style.width = `${r.quota.fiveHour ? r.quota.fiveHour.remainingPercent : 0}%`;
    el('quota-weekly-bar').style.width = `${r.quota.weekly ? r.quota.weekly.remainingPercent : 0}%`;
  } else {
    heroQuotaGrid.classList.add('hidden');
    heroQuotaNote.classList.remove('hidden');
    heroQuotaNote.textContent = t.quotaRequiresCli;
  }

  el('val-quota').textContent =
    r.quota.available && r.quota.summaryText ? r.quota.summaryText : t.quotaUnavailable;

  // Render recent turns safely via DOM API
  const tbody = el<HTMLTableSectionElement>('turns-tbody');
  tbody.replaceChildren();
  for (const call of r.recentCalls) {
    const tr = document.createElement('tr');

    const tdTurn = document.createElement('td');
    tdTurn.textContent = String(call.index);
    tr.appendChild(tdTurn);

    const tdModel = document.createElement('td');
    tdModel.textContent = call.displayName;
    tr.appendChild(tdModel);

    const tdTokens = document.createElement('td');
    tdTokens.className = 'num';
    tdTokens.textContent = `${formatInteger(call.inputTokens, currentLocale)} / ${formatInteger(call.cacheReadTokens, currentLocale)} / ${formatInteger(call.outputTokens, currentLocale)}`;
    tr.appendChild(tdTokens);

    const tdCost = document.createElement('td');
    tdCost.className = 'num';
    if (call.priced) {
      tdCost.textContent = formatUsd(call.totalCostUsd, currentLocale);
    } else {
      const badge = document.createElement('span');
      badge.className = 'unpriced-tag';
      badge.textContent = t.unpricedBadge;
      tdCost.appendChild(badge);
    }
    tr.appendChild(tdCost);

    tbody.appendChild(tr);
  }
}

async function refreshTelemetry(conversationId?: string): Promise<void> {
  if (isRefreshing) return;
  isRefreshing = true;
  try {
    const result = await app.callServerTool({
      name: 'pulse_refresh',
      arguments: conversationId ? { conversationId } : {},
    });
    if (result?.structuredContent) {
      renderPayload(result.structuredContent as unknown as PulsePayload);
    }
  } finally {
    isRefreshing = false;
  }
}

function getSelectedConversationId(): string | undefined {
  return pinnedConversationId ?? undefined;
}

function startAutoRefresh(): void {
  if (pollTimerId !== null) return;
  pollTimerId = window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    void refreshTelemetry(getSelectedConversationId()).catch(() => {
      // Ignore transient poll errors; manual refresh surfaces errors if needed
    });
  }, AUTO_REFRESH_INTERVAL_MS);
}

function stopAutoRefresh(): void {
  if (pollTimerId !== null) {
    window.clearInterval(pollTimerId);
    pollTimerId = null;
  }
}

function wireEvents(): void {
  el<HTMLAnchorElement>('vgt-credit-link').addEventListener('click', (evt) => {
    const caps = app.getHostCapabilities();
    if (caps?.openLinks) {
      evt.preventDefault();
      void app.openLink({ url: 'https://visiongaiatechnology.de' });
    }
  });

  el<HTMLSelectElement>('locale-select').addEventListener('change', (evt) => {
    const select = evt.currentTarget as HTMLSelectElement;
    userOverrodeLocale = true;
    currentLocale = resolveLocale(select.value);
    applyLocaleTexts();
    if (currentPayload) {
      renderPayload(currentPayload);
    }
  });

  el<HTMLSelectElement>('session-select').addEventListener('change', (evt) => {
    const select = evt.currentTarget as HTMLSelectElement;
    pinnedConversationId = select.value ? select.value : null;
    void refreshTelemetry(pinnedConversationId ?? undefined);
  });

  el<HTMLButtonElement>('refresh-btn').addEventListener('click', () => {
    void refreshTelemetry(pinnedConversationId ?? undefined);
  });
}

async function init(): Promise<void> {
  wireEvents();

  app.ontoolresult = (result) => {
    if (result?.structuredContent) {
      renderPayload(result.structuredContent as unknown as PulsePayload);
    }
  };

  app.onhostcontextchanged = (ctx) => {
    if (ctx.theme) {
      applyDocumentTheme(ctx.theme);
      document.documentElement.dataset.theme = ctx.theme;
    }
    if (ctx.styles?.variables) {
      applyHostStyleVariables(ctx.styles.variables);
    }
    if (!userOverrodeLocale && ctx.locale) {
      currentLocale = resolveLocale(ctx.locale);
      applyLocaleTexts();
      if (currentPayload) {
        renderPayload(currentPayload);
      }
    }
  };

  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) {
    applyDocumentTheme(ctx.theme);
    document.documentElement.dataset.theme = ctx.theme;
  }
  if (ctx?.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
  currentLocale = resolveLocale(ctx?.locale ?? navigator.language);
  applyLocaleTexts();

  // Always fetch live telemetry on mount if host did not already push ontoolresult
  if (!currentPayload) {
    try {
      await refreshTelemetry();
    } catch (err) {
      el('unpriced-banner').classList.remove('hidden');
      el('unpriced-banner-text').textContent =
        err instanceof Error ? err.message : String(err);
    }
  }

  startAutoRefresh();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void refreshTelemetry(getSelectedConversationId()).catch(() => {});
    }
  });
  window.addEventListener('pagehide', stopAutoRefresh);
}

void init();
