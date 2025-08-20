import { useKV } from '@github/spark/hooks'
import { useState, useEffect } from 'react'
import CONFIG from '@/config/constants'

interface DynamicLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function DynamicLogo({ size = 'md', className = '' }: DynamicLogoProps) {
  const [logoUrl] = useKV('logo_url', '')
  const [nomeInstituicao] = useKV('nome_instituicao', CONFIG.SCHOOL_NAME)
  const [descricaoInstituicao] = useKV('descricao_instituicao', CONFIG.APP_NAME)
  const [logoError, setLogoError] = useState(false)
  const [currentLogoUrl, setCurrentLogoUrl] = useState('')

  // Controla qual logo exibir com estado estável
  useEffect(() => {
    if (logoUrl && logoUrl.trim() !== '') {
      setCurrentLogoUrl(logoUrl)
      setLogoError(false)
    } else {
      setCurrentLogoUrl('')
    }
  }, [logoUrl])

  const sizeClasses = {
    sm: 'h-8 w-8 object-contain',
    md: 'h-12 w-12 object-contain', 
    lg: 'h-16 w-16 object-contain'
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  }

  const hasValidLogo = currentLogoUrl && currentLogoUrl.trim() !== '' && !logoError

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {hasValidLogo && (
        <img 
          src={currentLogoUrl} 
          alt={`Logo ${nomeInstituicao}`}
          className={`${sizeClasses[size]} flex-shrink-0`}
          onError={() => setLogoError(true)}
          onLoad={() => setLogoError(false)}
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