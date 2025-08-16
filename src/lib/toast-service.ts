import { toast } from 'sonner'
import { CheckCircle, XCircle, Warning, Info, Clock, Question, Users, BookOpen, Calendar } from '@phosphor-icons/react'
import { createElement } from 'react'

export interface ToastOptions {
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
  cancel?: {
    label: string
    onClick?: () => void
  }
  onDismiss?: () => void
  onAutoClose?: () => void
}

/**
 * Enhanced toast service with user-friendly messages and consistent styling
 */
export class ToastService {
  /**
   * Show success toast
   */
  static success(message: string, options?: ToastOptions) {
    return toast.success(message, {
      duration: options?.duration || 4000,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon: createElement(CheckCircle, { 
        size: 20, 
        weight: 'fill',
        className: 'text-green-500'
      })
    })
  }

  /**
   * Show error toast
   */
  static error(message: string, options?: ToastOptions) {
    return toast.error(message, {
      duration: options?.duration || 6000,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon: createElement(XCircle, { 
        size: 20, 
        weight: 'fill',
        className: 'text-red-500'
      })
    })
  }

  /**
   * Show warning toast
   */
  static warning(message: string, options?: ToastOptions) {
    return toast.warning(message, {
      duration: options?.duration || 5000,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon: createElement(Warning, { 
        size: 20, 
        weight: 'fill',
        className: 'text-amber-500'
      })
    })
  }

  /**
   * Show info toast
   */
  static info(message: string, options?: ToastOptions) {
    return toast.info(message, {
      duration: options?.duration || 4000,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon: createElement(Info, { 
        size: 20, 
        weight: 'fill',
        className: 'text-blue-500'
      })
    })
  }

  /**
   * Show loading toast
   */
  static loading(message: string, options?: Omit<ToastOptions, 'duration'>) {
    return toast.loading(message, {
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon: createElement(Clock, { 
        size: 20, 
        weight: 'bold',
        className: 'text-gray-500 animate-spin'
      })
    })
  }

  /**
   * Show promise toast with automatic state handling
   */
  static promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string
      success: string | ((data: T) => string)
      error: string | ((error: any) => string)
    },
    options?: ToastOptions
  ) {
    return toast.promise(promise, {
      loading: messages.loading,
      success: messages.success,
      error: messages.error,
      duration: options?.duration,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose
    })
  }

  /**
   * Show confirmation toast with action
   */
  static confirm(
    message: string,
    onConfirm: () => void,
    options?: {
      confirmLabel?: string
      cancelLabel?: string
      duration?: number
    }
  ) {
    return toast.info(message, {
      duration: options?.duration || 8000,
      action: {
        label: options?.confirmLabel || 'Confirmar',
        onClick: onConfirm
      },
      cancel: {
        label: options?.cancelLabel || 'Cancelar'
      },
      icon: createElement(Question, { 
        size: 20, 
        weight: 'fill',
        className: 'text-orange-500'
      })
    })
  }

  /**
   * Dismiss all toasts
   */
  static dismiss() {
    toast.dismiss()
  }

  /**
   * Dismiss specific toast
   */
  static dismissToast(toastId: string | number) {
    toast.dismiss(toastId)
  }

  /**
   * Custom toast with specific icon and styling
   */
  static custom(
    message: string,
    icon: React.ReactElement,
    type: 'success' | 'error' | 'warning' | 'info' = 'info',
    options?: ToastOptions
  ) {
    const toastFn = type === 'success' ? toast.success :
                   type === 'error' ? toast.error :
                   type === 'warning' ? toast.warning : toast.info

    return toastFn(message, {
      duration: options?.duration || 4000,
      action: options?.action,
      cancel: options?.cancel,
      onDismiss: options?.onDismiss,
      onAutoClose: options?.onAutoClose,
      icon
    })
  }

  /**
   * Attendance-specific toast
   */
  static attendance(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', options?: ToastOptions) {
    return this.custom(
      message,
      createElement(Users, { 
        size: 20, 
        weight: 'fill',
        className: type === 'success' ? 'text-green-500' :
                   type === 'error' ? 'text-red-500' :
                   type === 'warning' ? 'text-amber-500' : 'text-blue-500'
      }),
      type,
      options
    )
  }

  /**
   * Activity-specific toast
   */
  static activity(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', options?: ToastOptions) {
    return this.custom(
      message,
      createElement(BookOpen, { 
        size: 20, 
        weight: 'fill',
        className: type === 'success' ? 'text-green-500' :
                   type === 'error' ? 'text-red-500' :
                   type === 'warning' ? 'text-amber-500' : 'text-blue-500'
      }),
      type,
      options
    )
  }

  /**
   * Schedule-specific toast
   */
  static schedule(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', options?: ToastOptions) {
    return this.custom(
      message,
      createElement(Calendar, { 
        size: 20, 
        weight: 'fill',
        className: type === 'success' ? 'text-green-500' :
                   type === 'error' ? 'text-red-500' :
                   type === 'warning' ? 'text-amber-500' : 'text-blue-500'
      }),
      type,
      options
    )
  }
}

/**
 * Common toast messages for the application
 */
export const CommonToasts = {
  // Save operations
  saveSuccess: (entity: string) => 
    ToastService.success(`${entity} salvo com sucesso!`),
  
  saveError: (entity: string, retry?: () => void) => 
    ToastService.error(`Erro ao salvar ${entity}.`, {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  // Delete operations
  deleteSuccess: (entity: string) => 
    ToastService.success(`${entity} excluído com sucesso!`),
  
  deleteError: (entity: string, retry?: () => void) => 
    ToastService.error(`Erro ao excluir ${entity}.`, {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  deleteConfirm: (entity: string, onConfirm: () => void) => 
    ToastService.confirm(
      `Tem certeza que deseja excluir ${entity}? Esta ação não pode ser desfeita.`,
      onConfirm,
      {
        confirmLabel: 'Excluir',
        cancelLabel: 'Cancelar'
      }
    ),

  // Load operations
  loadError: (entity: string, retry?: () => void) => 
    ToastService.error(`Erro ao carregar ${entity}.`, {
      action: retry ? {
        label: 'Recarregar',
        onClick: retry
      } : undefined
    }),

  // Export operations
  exportSuccess: (format: string) => 
    ToastService.success(`Dados exportados para ${format} com sucesso!`),
  
  exportError: (retry?: () => void) => 
    ToastService.error('Erro ao exportar dados.', {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  // Authentication
  loginSuccess: () => 
    ToastService.success('Login realizado com sucesso!'),
  
  loginError: () => 
    ToastService.error('Email ou senha incorretos.'),
  
  sessionExpired: () => 
    ToastService.warning('Sua sessão expirou. Faça login novamente.'),

  // Validation
  validationError: (message?: string) => 
    ToastService.warning(message || 'Verifique os campos obrigatórios.'),

  // Attendance specific
  attendanceSaved: () => 
    ToastService.attendance('Chamada salva com sucesso!', 'success'),
  
  attendanceError: (retry?: () => void) => 
    ToastService.attendance('Erro ao salvar chamada.', 'error', {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  attendanceExists: () => 
    ToastService.attendance('Já existe uma chamada para esta data e atividade.', 'warning'),

  randomAttendanceGenerated: (count: number) => 
    ToastService.attendance(`Chamada aleatória gerada para ${count} alunos (80% de presença).`, 'success'),

  // Batch operations
  batchSuccess: (count: number, operation: string) => 
    ToastService.success(`${operation} realizada para ${count} itens.`),
  
  batchError: (operation: string, retry?: () => void) => 
    ToastService.error(`Erro na ${operation} em lote.`, {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  // Network errors
  networkError: () => 
    ToastService.error('Problema de conexão. Verifique sua internet.', {
      action: {
        label: 'Tentar Novamente',
        onClick: () => window.location.reload()
      }
    }),

  // Permission errors
  permissionError: () => 
    ToastService.error('Você não tem permissão para esta ação.'),

  // Data not found
  notFoundError: (entity: string) => 
    ToastService.error(`${entity} não encontrado(a).`),

  // Generic success and error
  genericSuccess: (message?: string) => 
    ToastService.success(message || 'Operação realizada com sucesso!'),
  
  genericError: (message?: string, retry?: () => void) => 
    ToastService.error(message || 'Ocorreu um erro inesperado.', {
      action: retry ? {
        label: 'Tentar Novamente',
        onClick: retry
      } : undefined
    }),

  // Copy to clipboard
  copySuccess: () => 
    ToastService.success('Copiado para a área de transferência!'),
  
  copyError: () => 
    ToastService.error('Erro ao copiar para a área de transferência.'),

  // Feature unavailable
  featureUnavailable: () => 
    ToastService.info('Esta funcionalidade não está disponível no momento.'),

  // Unsaved changes
  unsavedChanges: (onSave: () => void, onDiscard: () => void) => 
    ToastService.warning('Você tem alterações não salvas.', {
      duration: 8000,
      action: {
        label: 'Salvar',
        onClick: onSave
      },
      cancel: {
        label: 'Descartar',
        onClick: onDiscard
      }
    })
}