export const SUPPORTED_LOCALES = ['en', 'de', 'zh', 'ja', 'es', 'fr', 'ru', 'pt'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface PulseMessages {
  appName: string;
  brandCredit: string;
  statusActive: string;
  statusNoData: string;
  statusUnpricedWarning: string;
  estimatedSessionCost: string;
  costEstimateNote: string;
  cacheSavings: string;
  cacheHitRate: string;
  cacheUnavailable: string;
  tokenBucketsTitle: string;
  bucketUncachedInput: string;
  bucketCacheHit: string;
  bucketCacheWrite: string;
  bucketOutput: string;
  bucketTotal: string;
  quotaLabel: string;
  quotaUnavailable: string;
  modelTierLabel: string;
  contextStandard: string;
  contextLong: string;
  contextUnknown: string;
  serviceTierStandard: string;
  serviceTierBatch: string;
  serviceTierFlex: string;
  sessionSelectorLabel: string;
  refreshButton: string;
  recentCallsTitle: string;
  colTurn: string;
  colModel: string;
  colTokens: string;
  colCost: string;
  unpricedBadge: string;
  noSessionsFound: string;
  pricingSourceLabel: string;
  privacyNotice: string;
  languageLabel: string;
}

export const TRANSLATIONS: Record<SupportedLocale, PulseMessages> = {
  en: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Live',
    statusNoData: 'No telemetry',
    statusUnpricedWarning: 'Contains unpriced model calls',
    estimatedSessionCost: 'Estimated Session Cost (API Eq.)',
    costEstimateNote: 'Deterministic Gemini Developer API Paid-Tier estimate · No prompt data stored',
    cacheSavings: 'Cache Savings',
    cacheHitRate: 'Cache Hit Rate',
    cacheUnavailable: 'Not provided by source',
    tokenBucketsTitle: 'Token Buckets',
    bucketUncachedInput: 'Uncached Input',
    bucketCacheHit: 'Cache Hit',
    bucketCacheWrite: 'Cache Write',
    bucketOutput: 'Output (incl. thinking)',
    bucketTotal: 'Total Tokens',
    quotaLabel: 'Plan Quota / Balance',
    quotaUnavailable: 'Not available (no official App API)',
    modelTierLabel: 'Active Model & Tier',
    contextStandard: 'Standard (<=200k)',
    contextLong: 'Long Context (>200k)',
    contextUnknown: 'Unknown context',
    serviceTierStandard: 'Standard',
    serviceTierBatch: 'Batch (-50%)',
    serviceTierFlex: 'Flex (-50%)',
    sessionSelectorLabel: 'Session',
    refreshButton: 'Refresh',
    recentCallsTitle: 'Recent Turns (Metadata Only)',
    colTurn: 'Turn',
    colModel: 'Model',
    colTokens: 'In / Hit / Out',
    colCost: 'Est. USD',
    unpricedBadge: 'Unpriced',
    noSessionsFound: 'No Antigravity transcript telemetry found yet.',
    pricingSourceLabel: 'Pricing: Google Gemini API (verified 2026-12-17)',
    privacyNotice: 'Local-first · Metadata only · Never transmits prompts',
    languageLabel: 'Language',
  },
  de: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Aktiv',
    statusNoData: 'Keine Telemetrie',
    statusUnpricedWarning: 'Enthält nicht bepreiste Aufrufe',
    estimatedSessionCost: 'Geschätzte Session-Kosten (API-Äquiv.)',
    costEstimateNote: 'Deterministische Gemini-API-Paid-Tier-Schätzung · Keine Prompt-Daten gespeichert',
    cacheSavings: 'Cache-Ersparnis',
    cacheHitRate: 'Cache-Hit-Rate',
    cacheUnavailable: 'Von Datenquelle nicht geliefert',
    tokenBucketsTitle: 'Token-Buckets',
    bucketUncachedInput: 'Uncached Input',
    bucketCacheHit: 'Cache-Hit',
    bucketCacheWrite: 'Cache-Write',
    bucketOutput: 'Output (inkl. Thinking)',
    bucketTotal: 'Tokens gesamt',
    quotaLabel: 'Kontingent / Guthaben',
    quotaUnavailable: 'Nicht verfügbar (keine offizielle App-API)',
    modelTierLabel: 'Aktives Modell & Tier',
    contextStandard: 'Standard (<=200k)',
    contextLong: 'Langer Kontext (>200k)',
    contextUnknown: 'Kontext unbekannt',
    serviceTierStandard: 'Standard',
    serviceTierBatch: 'Batch (-50 %)',
    serviceTierFlex: 'Flex (-50 %)',
    sessionSelectorLabel: 'Session',
    refreshButton: 'Aktualisieren',
    recentCallsTitle: 'Letzte Aufrufe (nur Metadaten)',
    colTurn: 'Aufruf',
    colModel: 'Modell',
    colTokens: 'In / Hit / Out',
    colCost: 'Gesch. USD',
    unpricedBadge: 'Nicht bepreist',
    noSessionsFound: 'Noch keine Antigravity-Transkript-Telemetrie gefunden.',
    pricingSourceLabel: 'Preise: Google Gemini API (Stand 2026-12-17)',
    privacyNotice: 'Local-first · Nur Metadaten · Keine Prompt-Übertragung',
    languageLabel: 'Sprache',
  },
  zh: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: '实时',
    statusNoData: '暂无遥测数据',
    statusUnpricedWarning: '包含未定价的模型调用',
    estimatedSessionCost: '预估会话费用 (API 等效)',
    costEstimateNote: '基于 Gemini 开发者 API 付费层确定性估算 · 不存储任何提示词内容',
    cacheSavings: '缓存节省',
    cacheHitRate: '缓存命中率',
    cacheUnavailable: '数据源未提供',
    tokenBucketsTitle: 'Token 分类统计',
    bucketUncachedInput: '未缓存输入',
    bucketCacheHit: '缓存命中',
    bucketCacheWrite: '缓存写入',
    bucketOutput: '输出 (含推理)',
    bucketTotal: 'Token 总计',
    quotaLabel: '配额 / 余额',
    quotaUnavailable: '不可用（无官方应用 API）',
    modelTierLabel: '当前模型与层级',
    contextStandard: '标准 (<=200k)',
    contextLong: '长上下文 (>200k)',
    contextUnknown: '未知上下文',
    serviceTierStandard: '标准',
    serviceTierBatch: '批处理 (-50%)',
    serviceTierFlex: '弹性 (-50%)',
    sessionSelectorLabel: '会话',
    refreshButton: '刷新',
    recentCallsTitle: '近期调用（仅元数据）',
    colTurn: '轮次',
    colModel: '模型',
    colTokens: '输入 / 命中 / 输出',
    colCost: '预估美元',
    unpricedBadge: '未定价',
    noSessionsFound: '尚未发现 Antigravity 转录遥测数据。',
    pricingSourceLabel: '定价来源：Google Gemini API（2026-12-17 验证）',
    privacyNotice: '本地优先 · 仅元数据 · 绝不上传提示词',
    languageLabel: '语言',
  },
  ja: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'ライブ',
    statusNoData: 'テレメトリなし',
    statusUnpricedWarning: '価格未設定のモデル呼び出しを含む',
    estimatedSessionCost: '推定セッション費用 (API換算)',
    costEstimateNote: 'Gemini API 有料枠の決定論的見積もり · プロンプト内容は保存しません',
    cacheSavings: 'キャッシュ節約額',
    cacheHitRate: 'キャッシュヒット率',
    cacheUnavailable: 'データソース未提供',
    tokenBucketsTitle: 'トークン内訳',
    bucketUncachedInput: '非キャッシュ入力',
    bucketCacheHit: 'キャッシュヒット',
    bucketCacheWrite: 'キャッシュ書込',
    bucketOutput: '出力 (思考含む)',
    bucketTotal: '合計トークン',
    quotaLabel: 'クォータ / 残高',
    quotaUnavailable: '利用不可（公式アプリAPIなし）',
    modelTierLabel: '使用モデルとティア',
    contextStandard: '標準 (<=200k)',
    contextLong: '長コンテキスト (>200k)',
    contextUnknown: 'コンテキスト不明',
    serviceTierStandard: '標準',
    serviceTierBatch: 'バッチ (-50%)',
    serviceTierFlex: 'フレックス (-50%)',
    sessionSelectorLabel: 'セッション',
    refreshButton: '更新',
    recentCallsTitle: '最近の呼び出し（メタデータのみ）',
    colTurn: '回',
    colModel: 'モデル',
    colTokens: '入力 / ヒット / 出力',
    colCost: '推定 USD',
    unpricedBadge: '価格未設定',
    noSessionsFound: 'Antigravity のトランスクリプト記録がまだありません。',
    pricingSourceLabel: '価格表: Google Gemini API (2026-12-17 確認)',
    privacyNotice: 'ローカル優先 · メタデータのみ · プロンプト送信なし',
    languageLabel: '言語',
  },
  es: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Activo',
    statusNoData: 'Sin telemetría',
    statusUnpricedWarning: 'Incluye llamadas sin tarifa',
    estimatedSessionCost: 'Costo estimado de sesión (Eq. API)',
    costEstimateNote: 'Estimación determinista Gemini API Paid Tier · Sin guardar prompts',
    cacheSavings: 'Ahorro por caché',
    cacheHitRate: 'Tasa de aciertos caché',
    cacheUnavailable: 'No provisto por la fuente',
    tokenBucketsTitle: 'Desglose de tokens',
    bucketUncachedInput: 'Entrada sin caché',
    bucketCacheHit: 'Acierto de caché',
    bucketCacheWrite: 'Escritura en caché',
    bucketOutput: 'Salida (incl. razonamiento)',
    bucketTotal: 'Tokens totales',
    quotaLabel: 'Cuota / Saldo',
    quotaUnavailable: 'No disponible (sin API oficial)',
    modelTierLabel: 'Modelo activo y nivel',
    contextStandard: 'Estándar (<=200k)',
    contextLong: 'Contexto largo (>200k)',
    contextUnknown: 'Contexto desconocido',
    serviceTierStandard: 'Estándar',
    serviceTierBatch: 'Lote (-50%)',
    serviceTierFlex: 'Flex (-50%)',
    sessionSelectorLabel: 'Sesión',
    refreshButton: 'Actualizar',
    recentCallsTitle: 'Turnos recientes (solo metadatos)',
    colTurn: 'Turno',
    colModel: 'Modelo',
    colTokens: 'Ent / Caché / Sal',
    colCost: 'USD est.',
    unpricedBadge: 'Sin tarifa',
    noSessionsFound: 'Aún no se encontraron registros de transcripción de Antigravity.',
    pricingSourceLabel: 'Tarifas: Google Gemini API (verificado 2026-12-17)',
    privacyNotice: 'Local-first · Solo metadatos · Nunca envía prompts',
    languageLabel: 'Idioma',
  },
  fr: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Actif',
    statusNoData: 'Aucune télémétrie',
    statusUnpricedWarning: 'Contient des appels non tarifés',
    estimatedSessionCost: 'Coût de session estimé (Éq. API)',
    costEstimateNote: 'Estimation déterministe Gemini API Paid Tier · Aucun prompt stocké',
    cacheSavings: 'Économie de cache',
    cacheHitRate: 'Taux de succès cache',
    cacheUnavailable: 'Non fourni par la source',
    tokenBucketsTitle: 'Répartition des jetons',
    bucketUncachedInput: 'Entrée hors cache',
    bucketCacheHit: 'Succès cache',
    bucketCacheWrite: 'Écriture cache',
    bucketOutput: 'Sortie (réflexion incl.)',
    bucketTotal: 'Total des jetons',
    quotaLabel: 'Quota / Solde',
    quotaUnavailable: 'Indisponible (aucune API officielle)',
    modelTierLabel: 'Modèle actif et palier',
    contextStandard: 'Standard (<=200k)',
    contextLong: 'Contexte long (>200k)',
    contextUnknown: 'Contexte inconnu',
    serviceTierStandard: 'Standard',
    serviceTierBatch: 'Lot (-50%)',
    serviceTierFlex: 'Flex (-50%)',
    sessionSelectorLabel: 'Session',
    refreshButton: 'Actualiser',
    recentCallsTitle: 'Appels récents (métadonnées seules)',
    colTurn: 'Tour',
    colModel: 'Modèle',
    colTokens: 'Ent / Cache / Sor',
    colCost: 'USD est.',
    unpricedBadge: 'Non tarifé',
    noSessionsFound: 'Aucune télémétrie de transcription Antigravity trouvée.',
    pricingSourceLabel: 'Tarifs : Google Gemini API (vérifié le 2026-12-17)',
    privacyNotice: 'Local-first · Métadonnées seules · Aucun envoi de prompt',
    languageLabel: 'Langue',
  },
  ru: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Активно',
    statusNoData: 'Нет телеметрии',
    statusUnpricedWarning: 'Есть вызовы без тарифа',
    estimatedSessionCost: 'Оценка стоимости сессии (API экв.)',
    costEstimateNote: 'Детерминированный расчёт по Gemini API Paid Tier · Промпты не сохраняются',
    cacheSavings: 'Экономия кэша',
    cacheHitRate: 'Попадания в кэш',
    cacheUnavailable: 'Не передаётся источником',
    tokenBucketsTitle: 'Категории токенов',
    bucketUncachedInput: 'Ввод без кэша',
    bucketCacheHit: 'Попадания в кэш',
    bucketCacheWrite: 'Запись в кэш',
    bucketOutput: 'Вывод (вкл. размышления)',
    bucketTotal: 'Всего токенов',
    quotaLabel: 'Квота / Баланс',
    quotaUnavailable: 'Недоступно (нет официального API)',
    modelTierLabel: 'Модель и тариф',
    contextStandard: 'Стандарт (<=200k)',
    contextLong: 'Длинный контекст (>200k)',
    contextUnknown: 'Контекст неизвестен',
    serviceTierStandard: 'Стандарт',
    serviceTierBatch: 'Batch (-50%)',
    serviceTierFlex: 'Flex (-50%)',
    sessionSelectorLabel: 'Сессия',
    refreshButton: 'Обновить',
    recentCallsTitle: 'Последние вызовы (только метаданные)',
    colTurn: 'Шаг',
    colModel: 'Модель',
    colTokens: 'Вх / Кэш / Вых',
    colCost: 'Оценка USD',
    unpricedBadge: 'Без тарифа',
    noSessionsFound: 'Телеметрия транскриптов Antigravity пока не найдена.',
    pricingSourceLabel: 'Тарифы: Google Gemini API (проверено 2026-12-17)',
    privacyNotice: 'Local-first · Только метаданные · Промпты не передаются',
    languageLabel: 'Язык',
  },
  pt: {
    appName: 'Antigravity Pulse',
    brandCredit: 'Designed by VisionGaiaTechnology',
    statusActive: 'Ativo',
    statusNoData: 'Sem telemetria',
    statusUnpricedWarning: 'Contém chamadas sem tarifa',
    estimatedSessionCost: 'Custo estimado da sessão (Eq. API)',
    costEstimateNote: 'Estimativa determinística Gemini API Paid Tier · Sem salvar prompts',
    cacheSavings: 'Economia de cache',
    cacheHitRate: 'Taxa de acerto cache',
    cacheUnavailable: 'Não fornecido pela fonte',
    tokenBucketsTitle: 'Categorias de tokens',
    bucketUncachedInput: 'Entrada sem cache',
    bucketCacheHit: 'Acerto de cache',
    bucketCacheWrite: 'Escrita em cache',
    bucketOutput: 'Saída (incl. raciocínio)',
    bucketTotal: 'Total de tokens',
    quotaLabel: 'Cota / Saldo',
    quotaUnavailable: 'Indisponível (sem API oficial)',
    modelTierLabel: 'Modelo ativo e nível',
    contextStandard: 'Padrão (<=200k)',
    contextLong: 'Contexto longo (>200k)',
    contextUnknown: 'Contexto desconhecido',
    serviceTierStandard: 'Padrão',
    serviceTierBatch: 'Lote (-50%)',
    serviceTierFlex: 'Flex (-50%)',
    sessionSelectorLabel: 'Sessão',
    refreshButton: 'Atualizar',
    recentCallsTitle: 'Chamadas recentes (só metadados)',
    colTurn: 'Turno',
    colModel: 'Modelo',
    colTokens: 'Ent / Cache / Saí',
    colCost: 'USD est.',
    unpricedBadge: 'Sem tarifa',
    noSessionsFound: 'Nenhuma telemetria de transcrição do Antigravity encontrada.',
    pricingSourceLabel: 'Preços: Google Gemini API (verificado em 2026-12-17)',
    privacyNotice: 'Local-first · Apenas metadados · Nunca envia prompts',
    languageLabel: 'Idioma',
  },
};

export function resolveLocale(rawLocale?: string | null): SupportedLocale {
  if (!rawLocale) return 'en';
  const normalized = rawLocale.trim().toLowerCase().replace('_', '-');
  const base = normalized.split('-')[0] ?? 'en';
  if ((SUPPORTED_LOCALES as readonly string[]).includes(base)) {
    return base as SupportedLocale;
  }
  return 'en';
}

export function formatUsd(amount: number, locale: SupportedLocale): string {
  const maxDigits = amount > 0 && amount < 0.01 ? 6 : 4;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDigits,
  }).format(amount);
}

export function formatInteger(value: string | number, locale: SupportedLocale): string {
  const num = typeof value === 'string' ? BigInt(value) : BigInt(Math.trunc(value));
  return new Intl.NumberFormat(locale).format(num);
}

export function formatPercent(value: number, locale: SupportedLocale): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100);
}
