import { ToastService } from './toast-service'
import { useErrorHandler } from '../hooks/useErrorHandler'

/**
 * Common error scenarios and their recovery patterns
 */
export class ErrorRecovery {
  /**
   * Handle save operation with automatic retry
   */
  static async handleSave<T>(
    saveOperation: () => Promise<T>,
    entityName: string,
    onSuccess?: (result: T) => void,
    maxRetries: number = 2
  ): Promise<T | null> {
    let lastError: Error | null = null
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await saveOperation()
        
        if (onSuccess) {
          onSuccess(result)
        } else {
          ToastService.success(`${entityName} salvo com sucesso!`)
        }
        
        return result
      } catch (error) {
        lastError = error as Error
        
        if (attempt < maxRetries) {
          // Show retry notification
          ToastService.warning(
            `Erro ao salvar ${entityName}. Tentando novamente... (${attempt + 1}/${maxRetries})`
          )
          
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000))
        }
      }
    }
    
    // All retries failed
    if (lastError) {
      ToastService.error(`Erro ao salvar ${entityName} após ${maxRetries + 1} tentativas.`, {
        action: {
          label: 'Tentar Novamente',
          onClick: () => ErrorRecovery.handleSave(saveOperation, entityName, onSuccess, maxRetries)
        }
      })
    }
    
    return null
  }

  /**
   * Handle delete operation with confirmation and cleanup
   */
  static async handleDelete(
    deleteOperation: () => Promise<void>,
    entityName: string,
    entityId: string,
    onSuccess?: () => void,
    cleanup?: () => void
  ): Promise<boolean> {
    try {
      await deleteOperation()
      
      ToastService.success(`${entityName} excluído com sucesso!`)
      
      if (onSuccess) {
        onSuccess()
      }
      
      return true
    } catch (error) {
      ToastService.error(`Erro ao excluir ${entityName}.`, {
        action: {
          label: 'Tentar Novamente',
          onClick: () => ErrorRecovery.handleDelete(deleteOperation, entityName, entityId, onSuccess, cleanup)
        }
      })
      
      if (cleanup) {
        cleanup()
      }
      
      return false
    }
  }

  /**
   * Handle bulk operations with progress tracking
   */
  static async handleBulkOperation<T>(
    items: T[],
    operation: (item: T) => Promise<void>,
    operationName: string,
    onProgress?: (completed: number, total: number) => void,
    onComplete?: (successful: number, failed: number) => void
  ): Promise<{ successful: number; failed: number; errors: Error[] }> {
    const errors: Error[] = []
    let successful = 0
    let failed = 0
    
    const loadingToast = ToastService.loading(
      `Processando ${items.length} itens...`
    )
    
    try {
      for (let i = 0; i < items.length; i++) {
        try {
          await operation(items[i])
          successful++
        } catch (error) {
          failed++
          errors.push(error as Error)
        }
        
        if (onProgress) {
          onProgress(i + 1, items.length)
        }
      }
      
      ToastService.dismissToast(loadingToast)
      
      if (failed === 0) {
        ToastService.success(`${operationName} concluída! ${successful} itens processados.`)
      } else if (successful === 0) {
        ToastService.error(`Falha na ${operationName}. Nenhum item foi processado.`)
      } else {
        ToastService.warning(
          `${operationName} parcialmente concluída. ${successful} sucessos, ${failed} falhas.`
        )
      }
      
      if (onComplete) {
        onComplete(successful, failed)
      }
      
    } catch (error) {
      ToastService.dismissToast(loadingToast)
      ToastService.error(`Erro crítico durante ${operationName}.`)
    }
    
    return { successful, failed, errors }
  }

  /**
   * Handle network operations with offline support
   */
  static async handleNetworkOperation<T>(
    operation: () => Promise<T>,
    operationName: string,
    enableOfflineQueue: boolean = false
  ): Promise<T | null> {
    try {
      return await operation()
    } catch (error) {
      const errorMessage = (error as Error).message
      
      if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        if (enableOfflineQueue) {
          ToastService.warning(
            `Sem conexão. ${operationName} será executada quando a conexão for restaurada.`,
            {
              action: {
                label: 'Tentar Agora',
                onClick: () => ErrorRecovery.handleNetworkOperation(operation, operationName, false)
              }
            }
          )
        } else {
          ToastService.error(
            `Erro de conexão durante ${operationName}.`,
            {
              action: {
                label: 'Tentar Novamente',
                onClick: () => ErrorRecovery.handleNetworkOperation(operation, operationName, enableOfflineQueue)
              }
            }
          )
        }
      } else {
        ToastService.error(`Erro durante ${operationName}: ${errorMessage}`)
      }
      
      return null
    }
  }

  /**
   * Handle data validation with field-specific errors
   */
  static handleValidationErrors(
    errors: Array<{ field: string; message: string }>,
    scrollToFirstError: boolean = true
  ): void {
    if (errors.length === 0) return
    
    // Show summary toast
    const errorCount = errors.length
    ToastService.warning(
      errorCount === 1 
        ? errors[0].message
        : `${errorCount} erros de validação encontrados.`
    )
    
    // Scroll to first error field
    if (scrollToFirstError && errors.length > 0) {
      const firstErrorField = document.querySelector(`[name="${errors[0].field}"]`) as HTMLElement
      if (firstErrorField) {
        firstErrorField.focus()
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }

  /**
   * Handle permission errors
   */
  static handlePermissionError(action: string, userRole?: string): void {
    ToastService.error(
      `Você não tem permissão para ${action}.${userRole ? ` (Perfil: ${userRole})` : ''}`,
      {
        action: {
          label: 'Entendi',
          onClick: () => {}
        }
      }
    )
  }

  /**
   * Handle quota/limit errors
   */
  static handleQuotaError(
    limitType: string,
    currentValue: number,
    maxValue: number,
    upgradeAction?: () => void
  ): void {
    ToastService.warning(
      `Limite de ${limitType} atingido (${currentValue}/${maxValue}).`,
      {
        action: upgradeAction ? {
          label: 'Atualizar Plano',
          onClick: upgradeAction
        } : undefined
      }
    )
  }

  /**
   * Handle concurrent modification errors
   */
  static handleConcurrentModification(
    entityName: string,
    reloadData: () => Promise<void>
  ): void {
    ToastService.warning(
      `${entityName} foi modificado por outro usuário.`,
      {
        action: {
          label: 'Recarregar Dados',
          onClick: reloadData
        }
      }
    )
  }

  /**
   * Handle session expiry
   */
  static handleSessionExpiry(redirectToLogin: () => void): void {
    ToastService.warning(
      'Sua sessão expirou. Você será redirecionado para o login.',
      {
        duration: 5000,
        action: {
          label: 'Fazer Login',
          onClick: redirectToLogin
        }
      }
    )
    
    // Auto-redirect after 5 seconds
    setTimeout(redirectToLogin, 5000)
  }

  /**
   * Handle file upload errors
   */
  static handleFileUploadError(
    error: Error,
    fileName: string,
    retryUpload?: () => void
  ): void {
    const errorMessage = error.message.toLowerCase()
    
    let userMessage = `Erro ao enviar arquivo "${fileName}".`
    
    if (errorMessage.includes('size')) {
      userMessage = `Arquivo "${fileName}" é muito grande.`
    } else if (errorMessage.includes('type') || errorMessage.includes('format')) {
      userMessage = `Formato do arquivo "${fileName}" não é suportado.`
    } else if (errorMessage.includes('network')) {
      userMessage = `Erro de conexão ao enviar "${fileName}".`
    }
    
    ToastService.error(userMessage, {
      action: retryUpload ? {
        label: 'Tentar Novamente',
        onClick: retryUpload
      } : undefined
    })
  }

  /**
   * Handle export/download errors
   */
  static handleExportError(
    format: string,
    retryExport?: () => void
  ): void {
    ToastService.error(
      `Erro ao exportar dados em formato ${format}.`,
      {
        action: retryExport ? {
          label: 'Tentar Novamente',
          onClick: retryExport
        } : undefined
      }
    )
  }
}

/**
 * Error boundary hook for component-level error handling
 */
export function useComponentErrorBoundary() {
  const { handleError } = useErrorHandler()
  
  return {
    /**
     * Wrap async operations with error handling
     */
    withErrorBoundary: <T>(
      operation: () => Promise<T>,
      context: string,
      fallbackValue?: T
    ) => {
      return operation().catch(error => {
        handleError(error, context)
        return fallbackValue
      })
    },
    
    /**
     * Handle errors from event handlers
     */
    handleEventError: (error: Error, eventName: string) => {
      handleError(error, `event-${eventName}`)
    }
  }
}