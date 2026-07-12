
import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
}

const Select: React.FC<SelectProps> = ({ label, id, children, className = '', ...props }) => {
  const selectId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);
  
  return (
    <div>
      {label && <label htmlFor={selectId} className="block text-sm font-medium text-brand-text-dark mb-1">{label}</label>}
      <select
        id={selectId}
        className={`w-full bg-brand-surface/25 hover:bg-brand-surface/45 border border-brand-border/80 focus:border-brand-primary rounded-xl px-4 py-2.5 text-brand-text-light placeholder-brand-text-dark/70 focus:outline-none focus:ring-1 focus:ring-brand-primary/30 transition-all duration-300 appearance-none bg-no-repeat bg-right pr-10 bg-[url('data:image/svg+xml;charset=utf-8,<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20"><path stroke="%2300F2FE" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m6 8 4 4 4-4"/></svg>')] cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
};

export default Select;