import CONFIG from '@/config/constants'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 object-contain',
    md: 'h-10 w-10 object-contain', 
    lg: 'h-16 w-16 object-contain'
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg'
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img 
        src={CONFIG.LOGO_URL} 
        alt={`Logo ${CONFIG.SCHOOL_NAME}`}
        className={`${sizeClasses[size]} flex-shrink-0`}
      />
      <div className="flex flex-col min-w-0">
        {size !== 'sm' && (
          <span className={`${textClasses[size]} font-semibold text-primary truncate leading-tight`}>
            {CONFIG.SCHOOL_NAME}
          </span>
        )}
        <span className={`${size === 'sm' ? 'text-xs font-semibold text-primary' : 'text-xs text-muted-foreground'} truncate leading-tight`}>
          {CONFIG.APP_NAME}
        </span>
      </div>
    </div>
  )
}