import React, { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertTriangle, Loader } from '@phosphor-icons/react'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import { ValidationResult, Validator } from '../../lib/validation'
import { ToastService } from '../../lib/toast-service'

interface FormWrapperProps {
  children: React.ReactNode
  onSubmit: (data: any) => Promise<void> | void
  validation?: () => ValidationResult
  className?: string
  submitLabel?: string
  submitLoadingLabel?: string
  disabled?: boolean
  showErrors?: boolean
  errorMessage?: string
}

/**
 * Form wrapper component that provides consistent error handling,
 * validation, and loading states across the application
 */
export function FormWrapper({
  children,
  onSubmit,
  validation,
  className = '',
  submitLabel = 'Salvar',
  submitLoadingLabel = 'Salvando...',
  disabled = false,
  showErrors = true,
  errorMessage
}: FormWrapperProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const { handleAsyncError } = useErrorHandler()

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Clear previous errors
    setErrors([])
    
    // Run validation if provided
    if (validation) {
      const validationResult = validation()
      if (!validationResult.isValid) {
        const errorMessages = validationResult.errors.map(error => error.message)
        setErrors(errorMessages)
        ToastService.warning('Verifique os campos obrigatórios.')
        return
      }
    }

    if (disabled) return

    setIsLoading(true)

    try {
      const formData = new FormData(e.target as HTMLFormElement)
      const data = Object.fromEntries(formData.entries())
      
      await handleAsyncError(
        () => onSubmit(data),
        'form-submission',
        'Erro ao processar formulário.'
      )
      
    } catch (error) {
      // Error is already handled by handleAsyncError
    } finally {
      setIsLoading(false)
    }
  }, [onSubmit, validation, disabled, handleAsyncError])

  return (
    <form onSubmit={handleSubmit} className={className}>
      {/* Error Messages */}
      {showErrors && (errors.length > 0 || errorMessage) && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {errorMessage || (
              <ul className="space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Form Content */}
      <div className="space-y-4">
        {children}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-4">
        <Button 
          type="submit" 
          disabled={disabled || isLoading}
          className="min-w-[120px]"
        >
          {isLoading && <Loader className="w-4 h-4 mr-2 animate-spin" />}
          {isLoading ? submitLoadingLabel : submitLabel}
        </Button>
      </div>
    </form>
  )
}

/**
 * Hook for managing form state with validation and error handling
 */
export function useFormState<T extends Record<string, any>>(
  initialState: T,
  validator?: (data: T) => ValidationResult
) {
  const [formData, setFormData] = useState<T>(initialState)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isValid, setIsValid] = useState(true)

  const updateField = useCallback((field: keyof T, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear field error when user starts typing
    if (fieldErrors[field as string]) {
      setFieldErrors(prev => ({ ...prev, [field as string]: '' }))
    }
  }, [fieldErrors])

  const validateForm = useCallback(() => {
    if (!validator) return { isValid: true, errors: [] }
    
    const result = validator(formData)
    setIsValid(result.isValid)
    
    // Set field-specific errors
    const newFieldErrors: Record<string, string> = {}
    result.errors.forEach(error => {
      newFieldErrors[error.field] = error.message
    })
    setFieldErrors(newFieldErrors)
    
    return result
  }, [formData, validator])

  const resetForm = useCallback(() => {
    setFormData(initialState)
    setFieldErrors({})
    setIsValid(true)
  }, [initialState])

  const setFormData2 = useCallback((data: Partial<T>) => {
    setFormData(prev => ({ ...prev, ...data }))
  }, [])

  return {
    formData,
    fieldErrors,
    isValid,
    updateField,
    validateForm,
    resetForm,
    setFormData: setFormData2,
    getFieldError: (field: keyof T) => fieldErrors[field as string] || '',
    hasFieldError: (field: keyof T) => Boolean(fieldErrors[field as string])
  }
}

/**
 * Input wrapper with error display
 */
interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  required?: boolean
}

export function FormInput({ 
  label, 
  error, 
  required, 
  className = '', 
  ...props 
}: FormInputProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </label>
      )}
      <input
        className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? 'border-destructive' : ''
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}

/**
 * Select wrapper with error display
 */
interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  required?: boolean
  options: { value: string; label: string }[]
  placeholder?: string
}

export function FormSelect({ 
  label, 
  error, 
  required, 
  options, 
  placeholder,
  className = '', 
  ...props 
}: FormSelectProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </label>
      )}
      <select
        className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? 'border-destructive' : ''
        } ${className}`}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}