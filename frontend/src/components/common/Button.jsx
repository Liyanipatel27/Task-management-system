import React from 'react';

const Button = ({ children, onClick, color = 'blue', variant = 'solid', type = 'button', className = '', disabled = false }) => {
  const baseStyles = "inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer";
  
  const colors = {
    blue: {
      solid: "bg-brand-primary text-white hover:opacity-90 focus:ring-brand-primary shadow-md shadow-brand-primary/20",
      outline: "border border-brand-primary text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary",
      ghost: "text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary"
    },
    brand: {
      solid: "bg-brand-primary text-white hover:opacity-90 focus:ring-brand-primary shadow-sm",
      outline: "border border-brand-primary text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary",
      ghost: "text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary"
    },
    indigo: {
      solid: "bg-brand-primary text-white hover:opacity-90 focus:ring-brand-primary shadow-md shadow-brand-primary/20",
      outline: "border border-brand-primary text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary",
      ghost: "text-brand-primary hover:bg-brand-primary/5 focus:ring-brand-primary"
    },
    red: {
      solid: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-sm",
      outline: "border border-red-300 text-red-600 hover:bg-red-50 focus:ring-red-500",
      ghost: "text-red-600 hover:bg-red-50 focus:ring-red-500"
    },
    green: {
      solid: "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500 shadow-sm",
      outline: "border border-emerald-300 text-emerald-600 hover:bg-emerald-50 focus:ring-emerald-500",
      ghost: "text-emerald-600 hover:bg-emerald-50 focus:ring-emerald-500"
    },
    gray: {
      solid: "bg-slate-800 text-white hover:bg-slate-900 focus:ring-slate-500 shadow-sm",
      outline: "border border-slate-300 text-slate-700 hover:bg-slate-50 focus:ring-slate-500",
      ghost: "text-slate-600 hover:bg-slate-100 focus:ring-slate-500"
    }
  };

  const currentStyles = colors[color]?.[variant] || colors.blue.solid;

  return (
    <button 
      type={type} 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyles} ${currentStyles} ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
