export type AccessQuote = {
  rule_id: string | null;
  object_type: string;
  object_id: string;
  access_type: string;
  tier_key: string;
  base_key_cost: number;
  raw_key_cost: number;
  final_key_cost: number;
  key_cost_multiplier: number;
  allowed: boolean;
  denial_reason: string | null;
  already_unlocked: boolean;
  fallback_applied?: boolean;
};
