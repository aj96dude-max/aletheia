export type VerdictType = 'TRUE' | 'FALSE' | 'MISLEADING' | 'UNVERIFIABLE';

export interface NLIScore {
  claim: string;
  evidence_snippet: string;
  source_url: string;
  source_title: string;
  entailment_prob: number;
  contradiction_prob: number;
  neutral_prob: number;
  predicted_relation: 'Entailment' | 'Contradiction' | 'Neutral';
}

export interface ClaimVerdict {
  atomic_claim: string;
  verdict: VerdictType;
  confidence_score: number;
  nli_evaluations: NLIScore[];
  clinical_breakdown: string;
  cited_sources: { title: string; url: string }[];
}

export interface VerificationResponse {
  overall_verdict: VerdictType;
  clinical_summary: string;
  claims: ClaimVerdict[];
  execution_log?: InspectorLogEntry[];
}

export interface InspectorLogEntry {
  timestamp: number;
  step: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  details: Record<string, any>;
}
