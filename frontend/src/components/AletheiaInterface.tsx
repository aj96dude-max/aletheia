'use client';

import React, { useState } from 'react';
import { VerificationResponse, InspectorLogEntry } from '@/types/aletheia';
import { TerminalInspector } from './TerminalInspector';
import { VerdictBadge } from './VerdictBadge';
import { ShieldCheck, Send, ExternalLink, Cpu, Sparkles } from 'lucide-react';

const SAMPLE_QUERIES = [
  "Water boils at 200 degrees Celsius under standard atmospheric conditions.",
  "On July 20, 1969, NASA's Apollo 11 Lunar Module Eagle landed on the Moon.",
  "Extensive global cohort studies prove MMR vaccines have a direct causal link to autism spectrum disorder."
];

export default function AletheiaInterface() {
  const [query, setQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [response, setResponse] = useState<VerificationResponse | null>(null);
  const [logs, setLogs] = useState<InspectorLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'logs' | 'nli' | 'json'>('logs');

  const dispatchVerification = async (claimQuery: string) => {
    if (!claimQuery.trim() || isProcessing) return;

    setIsProcessing(true);
    setResponse(null);
    setLogs([]);
    setActiveTab('logs');

    try {
      // Connect via Server-Sent Events (SSE) to real-time verification pipeline
      const eventSource = new EventSource(`http://localhost:8000/api/v1/verify/stream?query=${encodeURIComponent(claimQuery)}&max_sources=4`);
      
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.event_type === 'INSPECTOR_LOG') {
            setLogs((prev) => [...prev, payload.data]);
          } else if (payload.event_type === 'VERDICT_COMPLETE') {
            setResponse(payload.data);
            setIsProcessing(false);
            eventSource.close();
          }
        } catch (e) {
          console.error("Error parsing stream event:", e);
        }
      };

      eventSource.onerror = () => {
        setIsProcessing(false);
        eventSource.close();
      };
    } catch (err) {
      console.error('Verification Dispatch Error:', err);
      setIsProcessing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchVerification(query);
  };

  return (
    <div className="flex h-screen w-full bg-[#0D0D0D] text-[#F8F8F2] font-sans antialiased overflow-hidden selection:bg-[#00F0FF]/30">
      {/* Left Chat & Verification Pane (65% width) */}
      <div className="flex flex-col flex-1 h-full border-r border-[#262626]">
        {/* Top Navbar */}
        <header className="flex items-center justify-between px-6 py-4 bg-[#0D0D0D]/90 backdrop-blur border-b border-[#262626] z-10">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00F0FF] to-[#FF003C] p-0.5 flex items-center justify-center shadow-[0_0_20px_rgba(0,240,255,0.3)]">
              <div className="w-full h-full bg-[#0D0D0D] rounded-[6px] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-[#00F0FF]" />
              </div>
            </div>
            <div>
              <h1 className="font-extrabold tracking-wider text-base text-[#F8F8F2] flex items-center gap-2.5">
                ALETHEIA <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1A1A1A] text-[#00F0FF] border border-[#262626] tracking-normal">FACT & LIE DETECTOR</span>
              </h1>
              <p className="text-[11px] font-mono text-[#777]">Clinical Truth-Seeking via NLI Cross-Encoder Mathematics</p>
            </div>
          </div>
          <div className="flex items-center space-x-3 font-mono text-xs text-[#888]">
            <span className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 rounded border border-[#222] text-[#00FF66]">
              <Cpu className="w-3.5 h-3.5" /> nli-deberta-v3-large
            </span>
          </div>
        </header>

        {/* Main Verdict & Analysis Display Area */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {!response && !isProcessing && (
            <div className="flex flex-col items-center justify-center h-full max-w-xl mx-auto text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-[#141414] border border-[#262626] flex items-center justify-center shadow-2xl relative group">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#00F0FF]/20 to-[#FF003C]/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <Sparkles className="w-8 h-8 text-[#00F0FF] relative z-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-[#F8F8F2] tracking-tight">Verify Statements with Clinical Precision</h2>
                <p className="text-xs text-[#888] leading-relaxed max-w-md mx-auto">
                  Unlike standard LLMs that generate creative text, Aletheia forces every claim through rigorous cross-encoder NLI matrix calculations to mathematically detect contradictions against empirical historical and scientific records.
                </p>
              </div>

              {/* Sample Queries */}
              <div className="w-full space-y-2 pt-2">
                <span className="text-[11px] font-mono text-[#666] uppercase tracking-widest block mb-3">Or select a verification test case:</span>
                <div className="flex flex-col gap-2">
                  {SAMPLE_QUERIES.map((sample, idx) => (
                    <button
                      key={idx}
                      onClick={() => { setQuery(sample); dispatchVerification(sample); }}
                      className="text-left text-xs font-mono bg-[#141414] hover:bg-[#1C1C1C] text-[#D0D0D0] p-3.5 rounded-lg border border-[#222] hover:border-[#383838] transition-all flex items-center justify-between group"
                    >
                      <span className="truncate pr-4">"{sample}"</span>
                      <span className="text-[#00F0FF] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-[10px] uppercase font-bold">Inspect →</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="flex flex-col items-center justify-center h-72 space-y-5">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <div className="absolute inset-0 border-4 border-[#00F0FF]/20 rounded-full" />
                <div className="absolute inset-0 border-4 border-[#00F0FF] border-t-transparent rounded-full animate-spin" />
                <Cpu className="w-5 h-5 text-[#00F0FF] animate-pulse" />
              </div>
              <div className="text-center space-y-1">
                <p className="font-mono text-sm text-[#F8F8F2] font-semibold tracking-wide">Calculating NLI Softmax Probability Matrix</p>
                <p className="font-mono text-xs text-[#777] animate-pulse">Extracting atomic claims & cross-referencing authoritative registries...</p>
              </div>
            </div>
          )}

          {response && (
            <div className="space-y-6 animate-fadeIn">
              {/* Overall Verdict Banner */}
              <div className="p-6 rounded-xl bg-[#121212] border border-[#262626] shadow-2xl relative overflow-hidden">
                <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#00F0FF]/5 blur-3xl pointer-events-none" />
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono text-[#888] uppercase tracking-widest block mb-2.5">Synthesized Verdict Evaluation</span>
                    <VerdictBadge verdict={response.overall_verdict} size="lg" />
                  </div>
                </div>
                <div className="mt-4 font-mono text-xs text-[#E0E0E0] leading-relaxed bg-[#080808] p-4 rounded-lg border border-[#1E1E1E]">
                  {response.clinical_summary}
                </div>
              </div>

              {/* Atomic Claims Breakdown */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#888] flex items-center justify-between">
                  <span>Atomic Claim Dissection ({response.claims.length})</span>
                  <span className="text-[#00F0FF] text-[11px] font-normal">Cross-Encoder Validated</span>
                </h3>
                {response.claims.map((claim, idx) => (
                  <div key={idx} className="p-5 rounded-lg bg-[#111111] border border-[#202020] space-y-3 shadow-lg">
                    <div className="flex items-center justify-between pb-2 border-b border-[#1C1C1C]">
                      <span className="font-mono text-xs text-[#00F0FF] font-semibold">Atomic Premise #{idx + 1}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-[#888]">Confidence: <strong className="text-[#F8F8F2]">{(claim.confidence_score * 100).toFixed(1)}%</strong></span>
                        <VerdictBadge verdict={claim.verdict} size="sm" />
                      </div>
                    </div>
                    <p className="font-sans font-medium text-[#F8F8F2] text-base leading-snug">"{claim.atomic_claim}"</p>
                    <div className="font-mono text-xs text-[#B5B5B5] bg-[#0A0A0A] p-3.5 rounded border border-[#161616] leading-relaxed">
                      {claim.clinical_breakdown}
                    </div>
                    {claim.cited_sources && claim.cited_sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1A1A1A]">
                        <span className="text-[11px] font-mono text-[#666] pr-1">Verified Citations:</span>
                        {claim.cited_sources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.url || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded bg-[#161616] text-[#00F0FF] hover:bg-[#202020] transition-colors border border-[#262626]"
                          >
                            <span>[{sIdx + 1}] {src.title || 'Source Index'}</span>
                            <ExternalLink className="w-3 h-3 text-[#777]" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Bottom Input Bar */}
        <footer className="p-4 bg-[#0D0D0D] border-t border-[#262626]">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex items-center gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter statement, narrative, or factual claim to dissect..."
              className="flex-1 bg-[#141414] border border-[#262626] rounded-lg px-4 py-3 text-sm text-[#F8F8F2] placeholder-[#555] font-sans focus:outline-none focus:border-[#00F0FF] transition-colors shadow-inner"
            />
            <button
              type="submit"
              disabled={isProcessing || !query.trim()}
              className="bg-gradient-to-r from-[#00F0FF] to-[#00CCFF] text-[#0D0D0D] font-mono font-bold px-6 py-3 rounded-lg text-sm flex items-center gap-2 hover:opacity-90 disabled:opacity-40 transition-all shadow-[0_0_15px_rgba(0,240,255,0.25)] flex-shrink-0 cursor-pointer"
            >
              <span>DISSECT</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </footer>
      </div>

      {/* Right Terminal/Inspector Pane (35% width) */}
      <div className="w-[430px] h-full flex-shrink-0">
        <TerminalInspector
          logs={logs}
          isProcessing={isProcessing}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          rawResponse={response}
        />
      </div>
    </div>
  );
}
