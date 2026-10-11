import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink border-transparent hover:opacity-90',
  secondary: 'bg-paper-raised text-ink border-line-strong hover:bg-paper-sunken',
  ghost: 'bg-transparent text-ink border-transparent hover:bg-paper-sunken',
  danger: 'bg-danger text-accent-ink border-transparent hover:opacity-90'
}

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className = '',
  ...rest
}: ButtonProps): React.JSX.Element {
  const pad = size === 'sm' ? 'px-2.5 py-1 text-sm' : 'px-4 py-2'
  return (
    <button
      type={type}
      data-ui="button"
      data-variant={variant}
      data-size={size}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${pad} ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  )
}
