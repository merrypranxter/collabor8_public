/**
 * @file ChatMessage.tsx
 * A presentational component responsible for rendering a single turn in a conversation.
 * It displays the persona's avatar icon, their display name, and the message content.
 * It also shows a loading indicator for messages that are currently being generated.
 */
import React from 'react';
import { motion } from 'motion/react';
import { ConversationTurn, PersonaCard } from '../types';
import { getAvatarGradient, getInitials } from './PersonaPanel';

interface ChatMessageProps {
  turn: ConversationTurn;
  persona: PersonaCard | undefined;
  isGenerating?: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ turn, persona, isGenerating = false }) => {
  const name = persona?.display_name || turn.personaName;
  const initials = getInitials(name);
  const gradient = getAvatarGradient(name);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex items-start space-x-3.5 mb-1.5"
    >
      <div className={`flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold text-xs shadow-md border border-white/10 ${isGenerating ? 'animate-pulse ring-2 ring-brand-primary/30' : ''}`}>
        {initials}
      </div>
      <div className="flex-grow bg-brand-surface/40 backdrop-blur-sm p-4 rounded-xl border border-brand-border/60 shadow-md">
        <div className="flex items-center justify-between mb-1">
          <p className="font-bold text-sm text-white tracking-wide">{name}</p>
          {persona?.style?.tone && (
            <span className="text-[10px] font-mono text-brand-text-dark px-2 py-0.5 rounded-full bg-brand-bg/50 border border-brand-border/20">
              {persona.style.tone.split(',')[0]}
            </span>
          )}
        </div>
        <div className="text-brand-text-light text-sm whitespace-pre-wrap mt-2 leading-relaxed font-sans prose prose-invert max-w-none">
          {turn.message ? (
             <p>{turn.message}</p>
          ) : (
            <div className="flex space-x-1.5 items-center py-1">
              <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce"></span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ChatMessage;
