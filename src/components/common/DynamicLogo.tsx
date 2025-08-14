import { useKV } from '@github/spark/hooks'
import CONFIG from '@/config/constants'

interface DynamicLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function DynamicLogo({ size = 'md', className = '' }: DynamicLogoProps) {
  const [logoUrl] = useKV('logo_url', CONFIG.LOGO_URL)
  const [nomeInstituicao] = useKV('nome_instituicao', CONFIG.SCHOOL_NAME)
  const [descricaoInstituicao] = useKV('descricao_instituicao', CONFIG.APP_NAME)

  const sizeClasses = {
    sm: 'h-10 w-10 object-contain',
    md: 'h-14 w-14 object-contain', 
    lg: 'h-18 w-18 object-contain'
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg'
  }

  const hasLogo = logoUrl && logoUrl.trim() !== ''

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {hasLogo && (
        <img 
          src={logoUrl} 
          alt={`Logo ${nomeInstituicao}`}
          className={`${sizeClasses[size]} flex-shrink-0`}
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
        />
      )}
      <div className="flex flex-col min-w-0">
        {size !== 'sm' && (
          <span className={`${textClasses[size]} font-semibold text-primary truncate leading-tight`}>
            {nomeInstituicao}
          </span>
        )}
        <span className={`${size === 'sm' ? 'text-xs font-semibold text-primary' : 'text-xs text-muted-foreground'} truncate leading-tight`}>
          {descricaoInstituicao}
        </span>
      </div>
    </div>
  )
}