import type { Notizy } from '../core/notizy';
import type { Response } from '../types/http';

export interface Quota {
  used: number;
  /** null: unlimited. */
  limit: number | null;
  /** true: resets when the period ends; false: counts what you have now. */
  per_cycle: boolean;
}

export interface PlanUsage {
  /** Plan name (`Custom` for a custom deal); null without an active plan. */
  plan: string | null;
  period: { start: string; end: string } | null;
  /** Only the quotas your plan has. */
  quotas: Partial<
    Record<
      | 'ai_credits'
      | 'template_messages'
      | 'broadcasts'
      | 'contacts'
      | 'members'
      | 'whatsapp_numbers',
      Quota
    >
  >;
  features: { calls: boolean; ai_calls: boolean };
}

export type PlanUsageResponse = Response<PlanUsage>;

export class Usage {
  constructor(private readonly notizy: Notizy) {}

  /** What the plan allows and how much is used. */
  async get(): Promise<PlanUsageResponse> {
    return this.notizy.get<PlanUsage>('/v1/usage');
  }
}
