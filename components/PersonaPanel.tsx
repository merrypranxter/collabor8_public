import React from 'react';
import { PersonaCard } from '../types';
import Button from './ui/Button';
import Card from './ui/Card';
import { Plus, Pencil, Trash2, User } from 'lucide-react';

interface PersonaPanelProps {
  personas: PersonaCard[];
  onAdd: () => void;
  onEdit: (persona: PersonaCard) => void;
  onDelete: (personaId: string) => void;
  isDisabled: boolean;
}

// Generate premium gradients based on persona name
export const getAvatarGradient = (name: string): string => {
  const gradients = [
    'from-indigo-500 to-purple-600 shadow-indigo-500/10',
    'from-emerald-400 to-teal-600 shadow-emerald-500/10',
    'from-rose-500 to-pink-600 shadow-rose-500/10',
    'from-amber-400 to-orange-600 shadow-orange-500/10',
    'from-sky-400 to-blue-600 shadow-blue-500/10',
    'from-violet-500 to-fuchsia-600 shadow-violet-500/10',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % gradients.length;
  return gradients[index];
};

export const getInitials = (name: string): string => {
  const cleanName = name.replace(/\(Emulation\)/gi, '').trim();
  const parts = cleanName.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleanName.slice(0, 2).toUpperCase();
};

const PersonaPanel: React.FC<PersonaPanelProps> = ({ personas, onAdd, onEdit, onDelete, isDisabled }) => {
  return (
    <fieldset disabled={isDisabled} className="h-full flex flex-col disabled:opacity-60 transition-opacity">
      <div className="p-4 flex-shrink-0">
          <Button onClick={onAdd} size="md" className="w-full h-11">
              <Plus className="w-4 h-4 mr-2" />
              <span>Create New Persona</span>
          </Button>
      </div>

      <div className="space-y-3.5 flex-grow overflow-y-auto px-4 pb-6">
        {personas.map(p => {
          const initials = getInitials(p.display_name);
          const gradient = getAvatarGradient(p.display_name);

          return (
            <Card key={p.id} className="p-4 bg-brand-surface/40 hover:bg-brand-surface/90 border border-brand-border/60 hover:border-brand-primary/30 transition-all duration-300 shadow-md">
              <div className="flex items-start space-x-3.5">
                {/* Visual Avatar representation */}
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} shadow-md flex items-center justify-center text-white font-bold text-sm tracking-wider flex-shrink-0`}>
                  {initials}
                </div>
                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-white text-sm truncate">{p.display_name}</h3>
                    <div className="flex space-x-1 flex-shrink-0 ml-2">
                       <button 
                         onClick={() => onEdit(p)} 
                         className="text-brand-text-dark hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-all duration-200"
                         title="Edit Persona"
                       >
                          <Pencil className="w-3.5 h-3.5" />
                       </button>
                       <button 
                         onClick={() => onDelete(p.id)} 
                         className="text-brand-text-dark hover:text-red-400 p-1.5 rounded-lg hover:bg-white/5 transition-all duration-200"
                         title="Delete Persona"
                       >
                          <Trash2 className="w-3.5 h-3.5" />
                       </button>
                    </div>
                  </div>
                  <p className="text-xs text-brand-text-dark mt-1.5 leading-relaxed line-clamp-2" title={p.voice.bio}>
                    {p.voice.bio}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    <span className="text-[10px] font-semibold font-mono px-2 py-0.5 rounded-md bg-brand-bg text-brand-secondary border border-brand-border/20">
                      {p.knowledge_mode.basis.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] font-semibold font-mono px-2 py-0.5 rounded-md bg-brand-bg text-brand-text-dark border border-brand-border/20">
                      {p.style.tone.split(',')[0]}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        {personas.length === 0 && (
          <div className="text-center py-12 bg-brand-surface/20 border border-dashed border-brand-border rounded-xl px-4">
            <User className="w-10 h-10 mx-auto text-brand-border mb-3" />
            <p className="text-white font-semibold text-sm">No personas found</p>
            <p className="text-xs text-brand-text-dark mt-1 leading-relaxed">Create a custom character first to let them join the conversation.</p>
          </div>
        )}
      </div>
    </fieldset>
  );
};

export default PersonaPanel;
