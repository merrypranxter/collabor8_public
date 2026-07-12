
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
        className={`w-full bg-brand-surface/50 border border-brand-border rounded-lg px-3.5 py-2 text-brand-text-light placeholder-brand-text-dark focus:outline-none focus:ring-2 focus:ring-brand-primary/40 focus:border-brand-primary transition-all duration-300 shadow-inner resize-y ${className}`}
        {...props}
      />
    </div>
  );
};

export default Textarea;