import React from 'react';
import { ArenaSession, PersonaCard, DebateStyle, OutputMode, AppMode, ModeConfig } from '../types';
import Button from './ui/Button';
import Input from './ui/Input';
import Textarea from './ui/Textarea';
import Select from './ui/Select';
import { Sparkles, HelpCircle, Flame, Swords, Compass } from 'lucide-react';

interface SessionConfigPanelProps {
  config: ArenaSession;
  setConfig: React.Dispatch<React.SetStateAction<ArenaSession>>;
  personas: PersonaCard[];
  isLoading: boolean;
  onStart: () => void;
  debateStyles: DebateStyle[];
  outputModes: OutputMode[];
  modes: ModeConfig[];
  isDisabled: boolean;
}

const SessionConfigPanel: React.FC<SessionConfigPanelProps> = ({
  config,
  setConfig,
  personas,
  isLoading,
  onStart,
  debateStyles,
  outputModes,
  modes,
  isDisabled
}) => {
  const handlePersonaToggle = (personaId: string) => {
    const newPersonas = config.personas.includes(personaId)
      ? config.personas.filter(id => id !== personaId)
      : [...config.personas, personaId];
    setConfig({ ...config, personas: newPersonas });
  };

  const selectedMode = modes.find(m => m.name === config.mode);

  return (
    <fieldset disabled={isDisabled} className="h-full flex flex-col disabled:opacity-50 transition-all duration-300">
        <div className="p-5 space-y-5 overflow-y-auto flex-grow">
          <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">Debate Topic</label>
              <Input
                value={config.topic}
                onChange={e => setConfig({ ...config, topic: e.target.value })}
                placeholder="What should the AI participants discuss?"
              />
          </div>
          <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">Context & Directives</label>
              <Textarea
                value={config.instructions}
                onChange={e => setConfig({ ...config, instructions: e.target.value })}
                placeholder="Direct specific constraints, focus areas, or expected goals for the participants..."
                rows={3}
              />
          </div>
          <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark font-mono">Participating Personas</label>
                <span className="text-[10px] font-mono font-semibold bg-brand-border/40 text-brand-text-light px-2 py-0.5 rounded-full">
                  {config.personas.length} Selected
                </span>
              </div>
              <p className="text-[11px] text-brand-text-dark mb-2.5 leading-relaxed">Select characters to engage in this brainstorm/discussion.</p>
              <div className="grid grid-cols-2 gap-2 mt-1">
              {personas.map(p => {
                const isSelected = config.personas.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => handlePersonaToggle(p.id)}
                    className={`text-xs px-3 py-2.5 rounded-xl transition-all duration-300 border text-left flex flex-col justify-between ${
                      isSelected
                      ? 'bg-brand-primary/10 border-brand-primary text-white font-bold shadow-md shadow-brand-primary/5'
                      : 'bg-brand-surface hover:bg-brand-surface/80 border-brand-border text-brand-text-dark hover:text-white'
                    }`}
                  >
                    <span className="truncate">{p.display_name}</span>
                    <span className={`text-[9px] font-mono mt-1 font-semibold ${isSelected ? 'text-brand-secondary' : 'text-brand-text-dark/60'}`}>
                      {isSelected ? '✓ Active' : '+ Join'}
                    </span>
                  </button>
                );
              })}
              </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">Debate Style</label>
                  <Select
                    value={config.debate_style}
                    onChange={e => setConfig({ ...config, debate_style: e.target.value as DebateStyle })}
                  >
                    {debateStyles.map(style => <option key={style} value={style}>{style}</option>)}
                  </Select>
              </div>
              <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">Output Mode</label>
                  <Select
                    value={config.output_mode}
                    onChange={e => setConfig({ ...config, output_mode: e.target.value as OutputMode })}
                  >
                    {outputModes.map(mode => <option key={mode} value={mode}>{mode.replace(/_/g, ' ')}</option>)}
                  </Select>
              </div>
          </div>
          <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark font-mono">Conversation Rounds</label>
                <span className="text-brand-primary font-mono font-bold bg-brand-border/40 px-2 py-0.5 rounded text-xs">
                  {config.rounds} turns
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <input
                    type="range"
                    min="1"
                    max={selectedMode?.max_rounds || 20}
                    value={config.rounds}
                    onChange={e => setConfig({ ...config, rounds: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 bg-brand-border rounded-lg appearance-none cursor-pointer accent-brand-primary"
                />
              </div>
          </div>
          <div className="border-t border-brand-border/40 pt-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-2.5 font-mono">Engine Temperature Mode</label>
              <div className="grid grid-cols-3 gap-2">
              {modes.map(mode => {
                const isSelected = config.mode === mode.name;
                return (
                  <button
                    key={mode.name}
                    onClick={() => setConfig({ ...config, mode: mode.name, rounds: Math.min(config.rounds, mode.max_rounds) })}
                    className={`px-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 border-2 ${
                      isSelected
                      ? `${mode.visuals === 'border-brand-primary' ? 'border-brand-primary bg-brand-primary/10' : mode.visuals === 'border-brand-secondary' ? 'border-brand-secondary bg-brand-secondary/10' : 'border-emerald-500 bg-emerald-500/10'} text-white shadow-md`
                      : 'border-transparent bg-brand-surface/40 hover:bg-brand-surface text-brand-text-dark hover:text-white'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-1">
                      {mode.name === 'Normal' && <Compass className="w-4 h-4" />}
                      {mode.name === 'Unhinged' && <Flame className="w-4 h-4" />}
                      {mode.name === 'ShootTheShit' && <Swords className="w-4 h-4" />}
                      <span>{mode.name}</span>
                    </div>
                  </button>
                );
              })}
              </div>
              {selectedMode?.disclaimer && (
                <div className="text-xs text-brand-text-dark mt-3 p-3 bg-brand-bg/60 border border-brand-border/50 rounded-xl leading-relaxed flex items-start space-x-2">
                  <HelpCircle className="w-4 h-4 text-brand-secondary flex-shrink-0 mt-0.5" />
                  <span>{selectedMode.disclaimer}</span>
                </div>
              )}
          </div>
        </div>
        <div className="p-4 mt-auto border-t border-brand-border/60 bg-brand-surface/30">
            <Button onClick={onStart} disabled={isLoading || config.personas.length < 1} className="w-full h-12 shadow-glow">
                <Sparkles className="w-5 h-5 mr-2 animate-pulse" />
                <span className="text-sm font-bold tracking-wider">{isLoading ? 'Engaging Engine...' : 'Launch Simulation'}</span>
            </Button>
        </div>
    </fieldset>
  );
};

export default SessionConfigPanel;
