import { toast } from 'sonner'
import { useCallback } from 'react'

export interface ErrorInfo {
  code?: string
  message: string
  userMessage?: string
  recoveryActions?: RecoveryAction[]
}

export interface RecoveryAction {
  label: string
  action: () => void | Promise<void>
  variant?: 'default' | 'destructive' | 'outline'
}

/**
 * Hook for consistent error handling across the application
 * Provides user-friendly error messages and recovery options
 */
export function useErrorHandler() {
  const handleError = useCallback((error: unknown, context?: string) => {
    console.error('Error occurred:', error, 'Context:', context)
    
    let errorInfo: ErrorInfo
    
    if (error instanceof Error) {
      errorInfo = parseError(error, context)
    } else if (typeof error === 'string') {
      errorInfo = {
        message: error,
        userMessage: 'Ocorreu um erro inesperado. Tente novamente.'
      }
    } else {
      errorInfo = {
        message: 'Unknown error',
        userMessage: 'Ocorreu um erro inesperado. Tente novamente.'
      }
    }
    
    // Show error toast with recovery actions if available
    if (errorInfo.recoveryActions && errorInfo.recoveryActions.length > 0) {
      toast.error(errorInfo.userMessage || errorInfo.message, {
        action: errorInfo.recoveryActions[0] ? {
          label: errorInfo.recoveryActions[0].label,
          onClick: errorInfo.recoveryActions[0].action
        } : undefined,
        duration: 8000
      })
    } else {
      toast.error(errorInfo.userMessage || errorInfo.message)
    }
    
    return errorInfo
  }, [])

  const handleAsyncError = useCallback(async (
    asyncOperation: () => Promise<any>,
    context?: string,
    customErrorMessage?: string
  ) => {
    try {
      return await asyncOperation()
    } catch (error) {
      const errorInfo = handleError(error, context)
      if (customErrorMessage) {
        toast.error(customErrorMessage)
      }
      throw error
    }
  }, [handleError])

  return {
    handleError,
    handleAsyncError
  }
}

/**
 * Parse different types of errors and provide appropriate user messages
 */
function parseError(error: Error, context?: string): ErrorInfo {
  const message = error.message.toLowerCase()
  
  // Network errors
  if (message.includes('network') || message.includes('fetch')) {
    return {
      code: 'NETWORK_ERROR',
      message: error.message,
      userMessage: 'Problema de conexão. Verifique sua internet.',
      recoveryActions: [
        {
          label: 'Tentar Novamente',
          action: () => window.location.reload()
        }
      ]
    }
  }
  
  // Validation errors
  if (message.includes('validation') || message.includes('required')) {
    return {
      code: 'VALIDATION_ERROR',
      message: error.message,
      userMessage: 'Dados inválidos. Verifique os campos obrigatórios.',
      recoveryActions: [
        {
          label: 'OK',
          action: () => {}
        }
      ]
    }
  }
  
  // Permission errors
  if (message.includes('permission') || message.includes('unauthorized')) {
    return {
      code: 'PERMISSION_ERROR',
      message: error.message,
      userMessage: 'Você não tem permissão para esta ação.',
      recoveryActions: [
        {
          label: 'Voltar',
          action: () => window.history.back()
        }
      ]
    }
  }
  
  // Data not found errors
  if (message.includes('not found') || message.includes('404')) {
    return {
      code: 'NOT_FOUND_ERROR',
      message: error.message,
      userMessage: 'Dados não encontrados. Eles podem ter sido removidos.',
      recoveryActions: [
        {
          label: 'Atualizar Página',
          action: () => window.location.reload()
        }
      ]
    }
  }
  
  // Context-specific errors
  if (context) {
    const contextErrors = getContextSpecificError(context, error)
    if (contextErrors) return contextErrors
  }
  
  // Generic error
  return {
    code: 'GENERIC_ERROR',
    message: error.message,
    userMessage: 'Ocorreu um erro inesperado. Tente novamente.',
    recoveryActions: [
      {
        label: 'Tentar Novamente',
        action: () => window.location.reload()
      }
    ]
  }
}

/**
 * Get context-specific error messages and recovery actions
 */
function getContextSpecificError(context: string, error: Error): ErrorInfo | null {
  switch (context) {
    case 'login':
      return {
        code: 'LOGIN_ERROR',
        message: error.message,
        userMessage: 'Falha no login. Verifique suas credenciais.',
        recoveryActions: [
          {
            label: 'OK',
            action: () => {}
          }
        ]
      }
    
    case 'save-attendance':
      return {
        code: 'SAVE_ATTENDANCE_ERROR',
        message: error.message,
        userMessage: 'Erro ao salvar a chamada. Dados podem não ter sido salvos.',
        recoveryActions: [
          {
            label: 'Tentar Salvar Novamente',
            action: () => {
              toast.info('Por favor, tente salvar a chamada novamente.')
            }
          }
        ]
      }
    
    case 'load-data':
      return {
        code: 'LOAD_DATA_ERROR',
        message: error.message,
        userMessage: 'Erro ao carregar dados. Alguns dados podem estar desatualizados.',
        recoveryActions: [
          {
            label: 'Recarregar',
            action: () => window.location.reload()
          }
        ]
      }
    
    case 'delete-record':
      return {
        code: 'DELETE_ERROR',
        message: error.message,
        userMessage: 'Erro ao excluir registro. O item pode ainda estar presente.',
        recoveryActions: [
          {
            label: 'Atualizar Lista',
            action: () => window.location.reload()
          }
        ]
      }
    
    case 'export-data':
      return {
        code: 'EXPORT_ERROR',
        message: error.message,
        userMessage: 'Erro ao exportar dados. Tente novamente ou verifique os filtros.',
        recoveryActions: [
          {
            label: 'Tentar Novamente',
            action: () => {
              toast.info('Por favor, tente exportar novamente.')
            }
          }
        ]
      }
    
    default:
      return null
  }
}

/**
 * Utility function to create user-friendly error messages for specific scenarios
 */
export function createErrorMessage(scenario: string, details?: string): string {
  const scenarios = {
    'no-students': 'Nenhum aluno encontrado para esta turma.',
    'no-activities': 'Nenhuma atividade encontrada para esta turma.',
    'no-classes': 'Nenhuma turma encontrada.',
    'invalid-date': 'Data inválida selecionada.',
    'duplicate-attendance': 'Já existe uma chamada para esta data e atividade.',
    'missing-required-fields': 'Preencha todos os campos obrigatórios.',
    'insufficient-permissions': 'Você não tem permissão para executar esta ação.',
    'data-validation': 'Os dados fornecidos são inválidos.',
    'server-unavailable': 'Servidor indisponível. Tente novamente mais tarde.',
    'quota-exceeded': 'Limite de dados excedido.',
    'session-expired': 'Sua sessão expirou. Faça login novamente.'
  }
  
  const baseMessage = scenarios[scenario] || 'Ocorreu um erro inesperado.'
  return details ? `${baseMessage} ${details}` : baseMessage
}