'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function InputField({
  id,
  label,
  type = 'text',
  multiline = false,
  rows = 4,
  className = '',
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === 'password';
  const effectiveType = isPasswordField ? (showPassword ? 'text' : 'password') : type;

  const inputClasses =
    'w-full rounded-2xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#ccede8]/25 dark:bg-[#0b1e1b] px-4 py-2.5 text-sm text-[#00211c] dark:text-white placeholder:text-[#006455]/50 dark:placeholder:text-[#99dcd2]/40 transition-colors focus:border-[#00a78e] focus:bg-white dark:focus:bg-[#061a16] focus:outline-none';

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-1.5"
        >
          {label}
        </label>
      )}
      {multiline ? (
        <textarea id={id} rows={rows} className={inputClasses} {...rest} />
      ) : isPasswordField ? (
        <div className="relative">
          <input
            id={id}
            type={effectiveType}
            className={`${inputClasses} pe-11`}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            className="absolute inset-y-0 end-0 pe-3.5 flex items-center text-[#006455]/60 hover:text-[#006455] dark:text-[#99dcd2]/60 dark:hover:text-[#99dcd2] cursor-pointer transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      ) : (
        <input id={id} type={type} className={inputClasses} {...rest} />
      )}
    </div>
  );
}
