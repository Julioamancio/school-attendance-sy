import CONFIG from '@/config/constants'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-6 w-6 object-contain',
    md: 'h-8 w-8 object-contain', 
    lg: 'h-12 w-12 object-contain'
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img 
        src={CONFIG.LOGO_URL} 
        alt={`Logo ${CONFIG.SCHOOL_NAME}`}
        className={`${sizeClasses[size]} flex-shrink-0`}
      />
      <div className="flex flex-col min-w-0">
        {size !== 'sm' && (
          <span className={`${textClasses[size]} font-semibold text-primary truncate`}>
            {CONFIG.SCHOOL_NAME}
          </span>
        )}
        <span className={`${size === 'sm' ? 'text-xs' : 'text-xs'} ${size === 'sm' ? 'font-semibold text-primary' : 'text-muted-foreground'} truncate`}>
          {CONFIG.APP_NAME}
        </span>
      </div>
    </div>
  )
}