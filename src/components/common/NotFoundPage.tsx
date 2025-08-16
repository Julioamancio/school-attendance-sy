import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { House, ArrowLeft, RefreshCw, Search } from '@phosphor-icons/react'

interface NotFoundPageProps {
  title?: string
  description?: string
  showHomeButton?: boolean
  showBackButton?: boolean
  showRefreshButton?: boolean
  showSearchButton?: boolean
  onHome?: () => void
  onBack?: () => void
  onRefresh?: () => void
  onSearch?: () => void
  className?: string
}

/**
 * User-friendly 404 Not Found page with helpful recovery options
 */
export function NotFoundPage({
  title = 'Página não encontrada',
  description = 'A página que você está procurando não existe ou foi movida.',
  showHomeButton = true,
  showBackButton = true,
  showRefreshButton = true,
  showSearchButton = false,
  onHome,
  onBack,
  onRefresh,
  onSearch,
  className = ''
}: NotFoundPageProps) {
  const handleHome = () => {
    if (onHome) {
      onHome()
    } else {
      window.location.href = '/'
    }
  }

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      window.history.back()
    }
  }

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh()
    } else {
      window.location.reload()
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center bg-background p-4 ${className}`}>
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center pb-6">
          <div className="mx-auto mb-6 w-24 h-24 bg-muted rounded-full flex items-center justify-center">
            <span className="text-4xl font-bold text-muted-foreground">404</span>
          </div>
          <CardTitle className="text-2xl">{title}</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <p className="text-center text-muted-foreground">
            {description}
          </p>

          <div className="space-y-3">
            {showHomeButton && (
              <Button 
                onClick={handleHome}
                className="w-full"
                variant="default"
              >
                <House className="w-4 h-4 mr-2" />
                Ir para Página Inicial
              </Button>
            )}

            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              {showBackButton && (
                <Button 
                  onClick={handleBack}
                  variant="outline"
                  className="w-full"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </Button>
              )}

              {showRefreshButton && (
                <Button 
                  onClick={handleRefresh}
                  variant="outline"
                  className="w-full"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Atualizar
                </Button>
              )}
            </div>

            {showSearchButton && onSearch && (
              <Button 
                onClick={onSearch}
                variant="ghost"
                className="w-full"
              >
                <Search className="w-4 h-4 mr-2" />
                Buscar
              </Button>
            )}
          </div>

          <div className="bg-muted/30 border rounded-lg p-4">
            <h4 className="font-medium text-sm mb-2">Possíveis soluções:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Verifique se o endereço está correto</li>
              <li>• Volte à página anterior e tente novamente</li>
              <li>• Vá para a página inicial e navegue até o conteúdo desejado</li>
              <li>• Atualize a página se o erro persistir</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Minimal inline not found component for use within other pages
 */
export function InlineNotFound({
  title = 'Conteúdo não encontrado',
  description = 'O item solicitado não existe ou não está disponível.',
  onRetry,
  retryLabel = 'Tentar Novamente'
}: {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <div className="mb-4 w-16 h-16 bg-muted rounded-full flex items-center justify-center">
        <span className="text-2xl font-bold text-muted-foreground">?</span>
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-md">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          {retryLabel}
        </Button>
      )}
    </div>
  )
}