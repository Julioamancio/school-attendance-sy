import React, { Component, ReactNode } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { AlertTriangle, RefreshCw, Home, ChevronDown, Copy, Bug } from '@phosphor-icons/react'
import { toast } from 'sonner'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: React.ErrorInfo | null
  isDetailsOpen: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isDetailsOpen: false
    }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo
    })
    
    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo)
    
    // Log error for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      isDetailsOpen: false
    })
  }

  handleGoHome = () => {
    window.location.href = '/'
  }

  handleReload = () => {
    window.location.reload()
  }

  handleCopyError = () => {
    const errorText = `
Erro: ${this.state.error?.message || 'Erro desconhecido'}
Stack: ${this.state.error?.stack || 'Stack não disponível'}
Component Stack: ${this.state.errorInfo?.componentStack || 'Component stack não disponível'}
Timestamp: ${new Date().toISOString()}
URL: ${window.location.href}
User Agent: ${navigator.userAgent}
    `.trim()

    navigator.clipboard.writeText(errorText).then(() => {
      toast.success('Detalhes do erro copiados para a área de transferência')
    }).catch(() => {
      toast.error('Erro ao copiar detalhes')
    })
  }

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback
      }

      const error = this.state.error
      const isNetworkError = error?.message.toLowerCase().includes('network') || 
                            error?.message.toLowerCase().includes('fetch')
      const isChunkError = error?.message.toLowerCase().includes('chunk') ||
                          error?.message.toLowerCase().includes('loading')

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-destructive/10 rounded-full">
                  <AlertTriangle className="w-8 h-8 text-destructive" />
                </div>
              </div>
              <CardTitle className="text-xl">Ops! Algo deu errado</CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <Alert variant="destructive">
                <Bug className="h-4 w-4" />
                <AlertTitle>
                  {isNetworkError ? 'Problema de Conexão' : 
                   isChunkError ? 'Erro de Carregamento' : 
                   'Erro Inesperado'}
                </AlertTitle>
                <AlertDescription>
                  {isNetworkError ? 
                    'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.' :
                   isChunkError ?
                    'Erro ao carregar parte da aplicação. Isso pode ter ocorrido devido a uma atualização.' :
                    'A aplicação encontrou um erro inesperado. Nossa equipe foi notificada automaticamente.'
                  }
                </AlertDescription>
              </Alert>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button 
                  onClick={this.handleRetry}
                  className="w-full"
                  variant="default"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Tentar Novamente
                </Button>
                
                <Button 
                  onClick={this.handleReload}
                  className="w-full"
                  variant="outline"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Recarregar Página
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button 
                  onClick={this.handleGoHome}
                  className="w-full"
                  variant="outline"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Ir para Início
                </Button>
                
                <Button 
                  onClick={this.handleCopyError}
                  className="w-full"
                  variant="ghost"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copiar Detalhes
                </Button>
              </div>

              {/* Error Details Collapsible */}
              <Collapsible 
                open={this.state.isDetailsOpen} 
                onOpenChange={(open) => this.setState({ isDetailsOpen: open })}
              >
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between">
                    Ver Detalhes Técnicos
                    <ChevronDown className={`w-4 h-4 transition-transform ${
                      this.state.isDetailsOpen ? 'rotate-180' : ''
                    }`} />
                  </Button>
                </CollapsibleTrigger>
                
                <CollapsibleContent className="mt-4">
                  <div className="bg-muted/50 border rounded-lg p-4 space-y-4">
                    <div>
                      <h4 className="font-medium text-sm text-muted-foreground mb-2">
                        Mensagem do Erro:
                      </h4>
                      <pre className="text-xs bg-background p-3 rounded border overflow-auto">
                        {error?.message || 'Mensagem não disponível'}
                      </pre>
                    </div>
                    
                    {error?.stack && (
                      <div>
                        <h4 className="font-medium text-sm text-muted-foreground mb-2">
                          Stack Trace:
                        </h4>
                        <pre className="text-xs bg-background p-3 rounded border overflow-auto max-h-32">
                          {error.stack}
                        </pre>
                      </div>
                    )}
                    
                    {this.state.errorInfo?.componentStack && (
                      <div>
                        <h4 className="font-medium text-sm text-muted-foreground mb-2">
                          Component Stack:
                        </h4>
                        <pre className="text-xs bg-background p-3 rounded border overflow-auto max-h-32">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                    
                    <div className="text-xs text-muted-foreground">
                      <p>Timestamp: {new Date().toISOString()}</p>
                      <p>URL: {window.location.href}</p>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Help Text */}
              <div className="bg-muted/30 border rounded-lg p-4">
                <h4 className="font-medium text-sm mb-2">O que fazer agora?</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Tente usar o botão "Tentar Novamente" primeiro</li>
                  <li>• Se o erro persistir, recarregue a página</li>
                  <li>• Verifique sua conexão com a internet</li>
                  <li>• Se necessário, copie os detalhes e entre em contato com o suporte</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}

/**
 * Higher-order component to wrap components with error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode,
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
) {
  return function WrappedComponent(props: P) {
    return (
      <ErrorBoundary fallback={fallback} onError={onError}>
        <Component {...props} />
      </ErrorBoundary>
    )
  }
}