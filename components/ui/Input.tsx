
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input: React.FC<InputProps> = ({ label, id, className = '', ...props }) => {
  const inputId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);
  
  return (
    <div>
      {label && <label htmlFor={inputId} className="block text-sm font-medium text-brand-text-dark mb-1">{label}{props.required && <span className="text-red-400 ml-1">*</span>}</label>}
      <input
        id={inputId}
        className={`w-full bg-brand-surface/25 hover:bg-brand-surface/45 border border-brand-border/80 focus:border-brand-primary rounded-xl px-4 py-2.5 text-brand-text-light placeholder-brand-text-dark/70 focus:outline-none focus:ring-1 focus:ring-brand-primary/30 transition-all duration-300 shadow-lg ${className}`}
        {...props}
      />
    </div>
  );
};

export default Input;