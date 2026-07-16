import React from 'react';
import { InspectorLogEntry } from '@/types/aletheia';
import { Terminal, Cpu, Activity, Code } from 'lucide-react';

interface TerminalInspectorProps {
  logs: InspectorLogEntry[];
  isProcessing: boolean;
  activeTab: 'logs' | 'nli' | 'json';
  setActiveTab: (tab: 'logs' | 'nli' | 'json') => void;
  rawResponse: any;
}

export const TerminalInspector: React.FC<TerminalInspectorProps> = ({
  logs,
  isProcessing,
  activeTab,
  setActiveTab,
  rawResponse,
}) => {
  return (
    <div className="flex flex-col h-full bg-[#080808] border-l border-[#262626] font-mono text-xs text-[#A0A0A0]">
      {/* Inspector Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0D0D0D] border-b border-[#262626]">
        <div className="flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-[#00F0FF]" />
          <span className="font-bold text-[#F8F8F2] tracking-wider uppercase">Aletheia Inspector</span>
        </div>
        {isProcessing && (
          <div className="flex items-center space-x-2 text-[#00FF66]">
            <span className="w-2 h-2 rounded-full bg-[#00FF66] animate-ping" />
            <span className="text-[10px] uppercase tracking-widest">Pipeline Active</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#262626] bg-[#0A0A0A]">
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center space-x-2 px-4 py-2 border-r border-[#262626] transition-colors ${
            activeTab === 'logs' ? 'bg-[#141414] text-[#F8F8F2] border-b-2 border-b-[#00F0FF]' : 'hover:bg-[#121212]'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Execution Log ({logs.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('nli')}
          className={`flex items-center space-x-2 px-4 py-2 border-r border-[#262626] transition-colors ${
            activeTab === 'nli' ? 'bg-[#141414] text-[#F8F8F2] border-b-2 border-b-[#00FF66]' : 'hover:bg-[#121212]'
          }`}
        >
          <Cpu className="w-3.5 h-3.5 text-[#00FF66]" />
          <span>NLI Logit Matrix</span>
        </button>
        <button
          onClick={() => setActiveTab('json')}
          className={`flex items-center space-x-2 px-4 py-2 transition-colors ${
            activeTab === 'json' ? 'bg-[#141414] text-[#F8F8F2] border-b-2 border-b-[#FFB800]' : 'hover:bg-[#121212]'
          }`}
        >
          <Code className="w-3.5 h-3.5 text-[#FFB800]" />
          <span>Raw JSON</span>
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {activeTab === 'logs' && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-[#555]">Awaiting verification query dispatch...</div>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  className="p-2.5 rounded bg-[#111111] border border-[#1C1C1C] hover:border-[#333] transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-[#00F0FF] uppercase">{log.step}</span>
                    <span className="text-[#666]">+{log.timestamp}s</span>
                  </div>
                  <pre className="text-[10px] text-[#C5C5C5] overflow-x-auto whitespace-pre-wrap font-mono bg-[#080808] p-2 rounded mt-1 border border-[#161616]">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'nli' && (
          <div className="space-y-4">
            {rawResponse?.claims ? (
              rawResponse.claims.map((claim: any, idx: number) => (
                <div key={idx} className="p-3 rounded bg-[#111111] border border-[#222]">
                  <div className="text-[#F8F8F2] font-bold text-xs mb-2 pb-1 border-b border-[#262626]">
                    Claim #{idx + 1}: "{claim.atomic_claim}"
                  </div>
                  <div className="space-y-2 mt-2">
                    {claim.nli_evaluations?.map((nli: any, nliIdx: number) => (
                      <div key={nliIdx} className="bg-[#0A0A0A] p-2.5 rounded border border-[#1A1A1A] text-[11px]">
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[#00F0FF] font-semibold truncate max-w-[200px]">
                            {nli.source_title || 'Reference Source'}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            nli.predicted_relation === 'Contradiction' ? 'bg-[#FF003C]/20 text-[#FF003C] border border-[#FF003C]/40' :
                            nli.predicted_relation === 'Entailment' ? 'bg-[#00FF66]/20 text-[#00FF66] border border-[#00FF66]/40' :
                            'bg-slate-700 text-slate-300'
                          }`}>
                            {nli.predicted_relation}
                          </span>
                        </div>
                        <p className="text-[#888] italic mb-2.5 line-clamp-2">"{nli.evidence_snippet}"</p>
                        
                        {/* Softmax Probability Bars */}
                        <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-[#161616] text-[10px]">
                          <div>
                            <div className="flex justify-between text-[#FF003C]">
                              <span>Contra:</span>
                              <span className="font-bold">{(nli.contradiction_prob * 100).toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-[#1A1A1A] h-1.5 rounded mt-0.5 overflow-hidden">
                              <div className="bg-[#FF003C] h-full" style={{ width: `${nli.contradiction_prob * 100}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[#00FF66]">
                              <span>Entail:</span>
                              <span className="font-bold">{(nli.entailment_prob * 100).toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-[#1A1A1A] h-1.5 rounded mt-0.5 overflow-hidden">
                              <div className="bg-[#00FF66] h-full" style={{ width: `${nli.entailment_prob * 100}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[#A0A0A0]">
                              <span>Neutral:</span>
                              <span className="font-bold">{(nli.neutral_prob * 100).toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-[#1A1A1A] h-1.5 rounded mt-0.5 overflow-hidden">
                              <div className="bg-[#666] h-full" style={{ width: `${nli.neutral_prob * 100}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-[#555]">Execute verification to populate Cross-Encoder matrix.</div>
            )}
          </div>
        )}

        {activeTab === 'json' && (
          <pre className="text-[11px] text-[#00FF66] bg-[#0A0A0A] p-3 rounded border border-[#1C1C1C] overflow-x-auto whitespace-pre-wrap">
            {rawResponse ? JSON.stringify(rawResponse, null, 2) : '// No response payload available yet.'}
          </pre>
        )}
      </div>
    </div>
  );
};
