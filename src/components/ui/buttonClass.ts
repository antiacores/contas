export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'glass-dark text-on-accent hover:opacity-90',
  secondary: 'bg-line/70 text-ink hover:bg-line',
  ghost: 'text-soft hover:bg-line/60 hover:text-ink',
  danger: 'bg-error-ink text-canvas hover:opacity-90',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-3.5 text-sm',
  md: 'min-h-12 px-5 text-[15px]',
}

// Aparte del componente para poder darle aspecto de botón a un <Link>.
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return `inline-flex shrink-0 items-center justify-center gap-2 rounded-button font-medium transition duration-200 ease-spring active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]}`
}
