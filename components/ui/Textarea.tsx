
import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
}

const Textarea: React.FC<TextareaProps> = ({ label, id, className = '', ...props }) => {
  const textareaId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);
  
  return (
    <div>
      {label && <label htmlFor={textareaId} className="block text-sm font-medium text-brand-text-dark mb-1">{label}</label>}
      <textarea
        id={textareaId}
        className={`w-full bg-brand-surface/25 hover:bg-brand-surface/45 border border-brand-border/80 focus:border-brand-primary rounded-xl px-4 py-2.5 text-brand-text-light placeholder-brand-text-dark/70 focus:outline-none focus:ring-1 focus:ring-brand-primary/30 transition-all duration-300 shadow-lg resize-y ${className}`}
        {...props}
      />
    </div>
  );
};

export default Textarea;