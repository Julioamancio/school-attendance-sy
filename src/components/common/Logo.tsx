import CONFIG from '@/config/constants'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-auto',
    md: 'h-12 w-auto', 
    lg: 'h-16 w-auto'
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img 
        src={CONFIG.LOGO_URL} 
        alt={`Logo ${CONFIG.SCHOOL_NAME}`}
        className={sizeClasses[size]}
      />
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-primary">{CONFIG.SCHOOL_NAME}</span>
        <span className="text-xs text-muted-foreground">{CONFIG.APP_NAME}</span>
      </div>
    </div>
  )
}