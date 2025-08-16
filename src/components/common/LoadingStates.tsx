import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Loader, AlertTriangle, RefreshCw } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

interface LoadingStateProps {
  type?: 'spinner' | 'skeleton' | 'dots'
  message?: string
  size?: 'sm' | 'md' | 'lg'
  fullPage?: boolean
}

/**
 * Loading state component with different visual styles
 */
export function LoadingState({ 
  type = 'spinner', 
  message = 'Carregando...', 
  size = 'md',
  fullPage = false 
}: LoadingStateProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }

  const containerClass = fullPage 
    ? 'min-h-screen flex items-center justify-center bg-background'
    : 'flex items-center justify-center p-8'

  const renderLoader = () => {
    switch (type) {
      case 'spinner':
        return (
          <div className="flex flex-col items-center space-y-4">
            <Loader className={`${sizeClasses[size]} animate-spin text-primary`} />
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}
          </div>
        )
      
      case 'dots':
        return (
          <div className="flex flex-col items-center space-y-4">
            <div className="flex space-x-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`${size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-3 h-3' : 'w-4 h-4'} bg-primary rounded-full animate-pulse`}
                  style={{
                    animationDelay: `${i * 0.2}s`,
                    animationDuration: '1.4s'
                  }}
                />
              ))}
            </div>
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}
          </div>
        )
      
      case 'skeleton':
        return (
          <div className="w-full space-y-4">
            <Skeleton className="h-8 w-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        )
      
      default:
        return null
    }
  }

  return (
    <div className={containerClass}>
      {renderLoader()}
    </div>
  )
}

/**
 * Table loading skeleton
 */
export function TableLoadingSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-4">
      {/* Header skeleton */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
      
      {/* Rows skeleton */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-8" />
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Card loading skeleton
 */
export function CardLoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <div className="space-y-4">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="flex space-x-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-20" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/**
 * Empty state component
 */
interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({ 
  icon, 
  title, 
  description, 
  action, 
  className = '' 
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      {icon && (
        <div className="mb-4 p-3 bg-muted/50 rounded-full">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground mb-4 max-w-md">{description}</p>
      )}
      {action && (
        <Button onClick={action.onClick} variant="outline">
          {action.label}
        </Button>
      )}
    </div>
  )
}

/**
 * Error state component with retry option
 */
interface ErrorStateProps {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({ 
  title = 'Erro ao carregar dados',
  message = 'Ocorreu um erro inesperado. Tente novamente.',
  onRetry,
  className = ''
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <div className="mb-4 p-3 bg-destructive/10 rounded-full">
        <AlertTriangle className="w-8 h-8 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-md">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Tentar Novamente
        </Button>
      )}
    </div>
  )
}

/**
 * Data state wrapper that handles loading, error, and empty states
 */
interface DataStateWrapperProps {
  loading: boolean
  error?: string | null
  empty?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: React.ReactNode
  onRetry?: () => void
  onEmptyAction?: () => void
  emptyActionLabel?: string
  loadingType?: 'spinner' | 'skeleton' | 'dots'
  children: React.ReactNode
}

export function DataStateWrapper({
  loading,
  error,
  empty = false,
  emptyTitle = 'Nenhum dado encontrado',
  emptyDescription = 'Não há dados para exibir no momento.',
  emptyIcon,
  onRetry,
  onEmptyAction,
  emptyActionLabel = 'Adicionar',
  loadingType = 'spinner',
  children
}: DataStateWrapperProps) {
  if (loading) {
    return <LoadingState type={loadingType} />
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />
  }

  if (empty) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={onEmptyAction ? {
          label: emptyActionLabel,
          onClick: onEmptyAction
        } : undefined}
      />
    )
  }

  return <>{children}</>
}