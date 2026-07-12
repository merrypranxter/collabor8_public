import React, { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { motion } from 'motion/react';
import { ArenaSession, ConversationTurn, PersonaCard } from '../types';
import ChatMessage from './ChatMessage';
import Spinner from './ui/Spinner';
import Button from './ui/Button';
import { Share2, Copy, Download, Sparkles, StopCircle, ArrowLeft, Check, Terminal, FileText } from 'lucide-react';
import { getAvatarGradient, getInitials } from './PersonaPanel';

interface ConversationPanelProps {
  session: ArenaSession;
  conversation: ConversationTurn[];
  personas: PersonaCard[];
  isLoading: boolean;
  error: string | null;
  isSessionActive: boolean;
  onEndSession: () => void;
  onReturnToConfig: () => void;
  userApiKey?: string;
  selectedModel?: string;
  customProvider?: 'gemini' | 'openai_compatible';
}

const ConversationPanel: React.FC<ConversationPanelProps> = ({
  session,
  conversation,
  personas,
  isLoading,
  error,
  isSessionActive,
  onEndSession,
  onReturnToConfig,
  userApiKey,
  selectedModel = 'gemini-3.1-flash-lite',
  customProvider = 'gemini',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('Copy Transcript');

  const renderEngineBanner = () => {
    const isFreeTier = customProvider === 'gemini' && !userApiKey;
    if (isFreeTier) {
      return (
        <div className="p-3.5 bg-amber-950/20 border border-amber-500/30 text-amber-200/90 rounded-xl text-xs text-left flex items-start space-x-2.5 shadow-md leading-relaxed w-full">
          <span className="text-sm mt-0.5">⚠️</span>
          <div className="flex-grow">
            <strong className="text-amber-200 block font-bold font-sans">Free Default Tier Engaged</strong>
            <p className="mt-0.5 opacity-85">
              Characters are running on a lightweight, low-grade model (<code>{selectedModel}</code>). They may think slower or lose conversational nuance. Switch to the <span className="text-brand-primary font-bold">AI Engine</span> tab on the right to add your own API key and unlock full intelligence with <strong>Gemini 3.1 Pro</strong>!
            </p>
          </div>
        </div>
      );
    } else {
      return (
        <div className="p-3.5 bg-emerald-950/20 border border-emerald-500/30 text-emerald-200/95 rounded-xl text-xs text-left flex items-start space-x-2.5 shadow-md leading-relaxed w-full">
          <span className="text-sm mt-0.5">✨</span>
          <div className="flex-grow">
            <strong className="text-emerald-200 block font-bold font-sans">Custom Engine Active</strong>
            <p className="mt-0.5 opacity-85">
              Characters are running on <code>{selectedModel}</code> using your secure personal API key. Full cognitive capabilities enabled.
            </p>
          </div>
        </div>
      );
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation, isLoading]);

  const getPersonaById = (id: string) => personas.find(p => p.id === id);

  const formatTranscript = () => {
    let text = `Topic: ${session.topic}\n\n`;
    text += conversation.map(turn => `${turn.personaName}:\n${turn.message}`).join('\n\n---\n\n');
    return text;
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(formatTranscript()).then(() => {
      setCopyStatus('Copied!');
      setTimeout(() => setCopyStatus('Copy Transcript'), 2000);
    });
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formatTranscript()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `collabor8-session-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    doc.setFont('Helvetica');
    doc.setFontSize(16);
    doc.text(`Topic: ${session.topic}`, 10, 10);
    doc.setFontSize(11);
    const transcript = conversation.map(turn => `${turn.personaName}:\n${turn.message}`);
    const splitText = doc.splitTextToSize(transcript.join('\n\n---\n\n'), 180);
    doc.text(splitText, 10, 20);
    doc.save(`collabor8-session-${Date.now()}.pdf`);
    setIsExportMenuOpen(false);
  };

  if (!isSessionActive) {
    const activePersonas = personas.filter(p => session.personas.includes(p.id));

    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-brand-surface/30 border border-brand-border/60 rounded-xl relative overflow-hidden min-h-[450px]">
          {/* Subtle glowing core design in standby */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-brand-primary/5 rounded-full blur-[80px] pointer-events-none"></div>
          
          <div className="relative text-center max-w-md mx-auto space-y-5 flex flex-col items-center">
            <div className="p-4 bg-brand-surface/80 border border-brand-border rounded-2xl shadow-glow">
              <Sparkles className="w-10 h-10 text-brand-secondary animate-pulse" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white tracking-wide">Ready for Discussion</h2>
              <p className="text-sm text-brand-text-dark leading-relaxed">
                Click <strong className="text-white">Launch Simulation</strong> in the side panel to begin the collaborative brainstorm session.
              </p>
            </div>

            {renderEngineBanner()}

            {/* Selected Personas overview in standby */}
            {activePersonas.length > 0 && (
              <div className="bg-brand-surface/40 border border-brand-border/50 rounded-xl p-4 w-full text-left space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-text-dark font-mono block">Active Cast ({activePersonas.length})</span>
                <div className="flex flex-wrap gap-2">
                  {activePersonas.map(p => {
                    const gradient = getAvatarGradient(p.display_name);
                    const initials = getInitials(p.display_name);
                    return (
                      <div key={p.id} className="flex items-center space-x-1.5 bg-brand-bg/80 border border-brand-border/40 px-2.5 py-1 rounded-lg">
                        <div className={`w-4 h-4 rounded-md bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-[8px] font-bold`}>
                          {initials}
                        </div>
                        <span className="text-xs text-white font-medium truncate max-w-[120px]">{p.display_name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-brand-surface/90 border border-brand-border/80 rounded-xl overflow-hidden shadow-2xl relative">
      {/* Header */}
      <div className="flex-shrink-0 p-5 border-b border-brand-border/60 bg-brand-surface/30 backdrop-blur-md flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono">Live Simulation</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold font-display text-white truncate" title={session.topic}>{session.topic}</h3>
          <p className="text-xs text-brand-text-dark line-clamp-1">{session.instructions}</p>
        </div>
        <div className="flex items-center space-x-2.5 flex-shrink-0">
          {isLoading ? (
            <Button variant="secondary" size="sm" onClick={onEndSession} className="border-red-500/30 hover:bg-red-950/20 hover:border-red-500 text-red-200">
              <StopCircle className="w-4 h-4 mr-1.5 text-red-400" />
              <span>Stop</span>
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={onReturnToConfig} className="hover:border-brand-primary/30">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              <span>Back</span>
            </Button>
          )}
          <div className="relative">
            <button
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="p-2 rounded-lg bg-brand-surface border border-brand-border/60 hover:border-brand-primary/30 text-brand-text-dark hover:text-white transition-all duration-300 shadow-md"
              aria-label="Export conversation"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {isExportMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsExportMenuOpen(false)}></div>
                <div className="absolute right-0 mt-2 w-52 bg-brand-surface border border-brand-border rounded-xl shadow-2xl z-20 p-1.5">
                  <button onClick={handleCopyToClipboard} className="w-full text-left px-3 py-2 text-xs text-brand-text-light hover:text-white hover:bg-white/5 rounded-lg flex items-center space-x-2 transition-all">
                    {copyStatus === 'Copied!' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copyStatus}</span>
                  </button>
                  <button onClick={handleDownloadTxt} className="w-full text-left px-3 py-2 text-xs text-brand-text-light hover:text-white hover:bg-white/5 rounded-lg flex items-center space-x-2 transition-all">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download TXT Transcript</span>
                  </button>
                  <button onClick={handleDownloadPdf} className="w-full text-left px-3 py-2 text-xs text-brand-text-light hover:text-white hover:bg-white/5 rounded-lg flex items-center space-x-2 transition-all">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Download PDF Report</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Conversation Body */}
      <div ref={scrollRef} className="flex-grow overflow-y-auto p-5 space-y-4">
        {renderEngineBanner()}
        {conversation.map((turn, index) => {
          const isLatestLoading = isLoading && index === conversation.length - 1 && !turn.message;
          return (
            <ChatMessage 
              key={index} 
              turn={turn} 
              persona={getPersonaById(turn.personaId)} 
              isGenerating={isLatestLoading}
            />
          );
        })}
        {isLoading && (
          <div className="flex items-center space-x-3 p-4 bg-brand-surface/20 border border-dashed border-brand-border/40 rounded-xl">
            <Spinner />
            <p className="text-xs text-brand-text-dark italic font-medium">Awaiting next persona formulation...</p>
          </div>
        )}
        {error && (
          <div className="p-4 bg-red-950/30 border border-red-900/40 text-red-200 rounded-xl text-sm flex items-start space-x-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0"></span>
            <div>
              <p className="font-bold">Execution Error</p>
              <p className="text-xs text-red-300/85 mt-0.5">{error}</p>
            </div>
          </div>
        )}
        {!isLoading && !error && conversation.length > 0 && (
          <div className="text-center text-xs font-mono uppercase tracking-widest text-brand-text-dark/40 py-6 border-t border-brand-border/10">
            -- Conversation Cycle Concluded --
          </div>
        )}
      </div>
    </div>
  );
};

export default ConversationPanel;