type FakeCopilotQuota = {
  entitlement?: number;
  has_quota?: boolean;
  percent_remaining?: number;
  remaining?: number;
  unlimited?: boolean;
};

export function buildFakeCopilotQuota(overrides: FakeCopilotQuota) {
  return {
    overage_count: 0,
    overage_permitted: false,
    unlimited: false,
    has_quota: true,
    token_based_billing: true,
    ...overrides,
  };
}
