import React from 'react';
import { cx } from './utils.js';

export type ButtonVariant = 'primary' | 'outline' | 'ghost';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'outline', size = 'md', type = 'button', className, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cx('ds-btn', `ds-btn-${variant}`, size === 'sm' && 'ds-btn-sm', className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cx('ds-input', className)} {...props} />
  )
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={cx('ds-select', className)} {...props} />
  )
);
Select.displayName = 'Select';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, className, ...props }, ref) => {
    const input = <input ref={ref} type="checkbox" className={cx('ds-checkbox', className)} {...props} />;
    if (!label) return input;
    return (
      <label className="ds-check-label">
        {input}
        <span>{label}</span>
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

export interface RangeProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {}

export const Range = React.forwardRef<HTMLInputElement, RangeProps>(
  ({ className, ...props }, ref) => (
    <input ref={ref} type="range" className={cx('ds-range', className)} {...props} />
  )
);
Range.displayName = 'Range';

export interface FieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  htmlFor?: string;
  valueLabel?: React.ReactNode;
  helper?: React.ReactNode;
  error?: React.ReactNode;
}

export function Field({
  label,
  htmlFor,
  valueLabel,
  helper,
  error,
  className,
  children,
  ...props
}: FieldProps) {
  return (
    <div className={cx('ds-field', className)} {...props}>
      <div className="ds-field-head">
        <label className="ds-label" htmlFor={htmlFor}>
          {label}
        </label>
        {valueLabel !== undefined && <span className="ds-field-val">{valueLabel}</span>}
      </div>
      {children}
      {error ? (
        <span className="ds-error">{error}</span>
      ) : helper ? (
        <span className="ds-helper">{helper}</span>
      ) : null}
    </div>
  );
}
