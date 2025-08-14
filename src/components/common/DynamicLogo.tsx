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
    sm: 'h-12 w-12 object-contain',
    md: 'h-16 w-16 object-contain', 
    lg: 'h-20 w-20 object-contain'
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg'
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img 
        src={logoUrl} 
        alt={`Logo ${nomeInstituicao}`}
        className={`${sizeClasses[size]} flex-shrink-0`}
        onError={(e) => {
          e.currentTarget.src = 'https://via.placeholder.com/80x80/4F46E5/FFFFFF?text=CSA'
        }}
      />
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