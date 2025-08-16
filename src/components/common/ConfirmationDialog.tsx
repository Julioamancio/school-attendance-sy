import React, { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertTriangle, Trash, Shield, Warning } from '@phosphor-icons/react'

interface ConfirmationDialogProps {
  trigger: React.ReactNode
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: 'destructive' | 'warning' | 'default'
  requiresConfirmation?: string // If provided, user must type this text to confirm
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
  disabled?: boolean
}

/**
 * Confirmation dialog with safety features for destructive actions
 */
export function ConfirmationDialog({
  trigger,
  title,
  description,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'default',
  requiresConfirmation,
  onConfirm,
  onCancel,
  disabled = false
}: ConfirmationDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [confirmationInput, setConfirmationInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const canConfirm = !requiresConfirmation || 
    confirmationInput.toLowerCase() === requiresConfirmation.toLowerCase()

  const handleConfirm = async () => {
    if (!canConfirm || disabled) return

    setIsLoading(true)
    try {
      await onConfirm()
      setIsOpen(false)
      setConfirmationInput('')
    } catch (error) {
      // Error handling should be done by the parent component
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setIsOpen(false)
    setConfirmationInput('')
    onCancel?.()
  }

  const getIcon = () => {
    switch (variant) {
      case 'destructive':
        return <AlertTriangle className="h-6 w-6 text-destructive" />
      case 'warning':
        return <Warning className="h-6 w-6 text-yellow-500" />
      default:
        return <Shield className="h-6 w-6 text-blue-500" />
    }
  }

  const getButtonVariant = () => {
    switch (variant) {
      case 'destructive':
        return 'destructive'
      case 'warning':
        return 'default'
      default:
        return 'default'
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        {trigger}
      </AlertDialogTrigger>
      
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            {getIcon()}
            <AlertDialogTitle>{title}</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-left">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {requiresConfirmation && (
          <div className="space-y-2">
            <Label htmlFor="confirmation-input">
              Digite "{requiresConfirmation}" para confirmar:
            </Label>
            <Input
              id="confirmation-input"
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
              placeholder={requiresConfirmation}
              className={
                confirmationInput && !canConfirm 
                  ? 'border-destructive' 
                  : ''
              }
            />
            {confirmationInput && !canConfirm && (
              <p className="text-sm text-destructive">
                O texto deve coincidir exatamente.
              </p>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel} disabled={isLoading}>
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={!canConfirm || disabled || isLoading}
            variant={getButtonVariant()}
          >
            {isLoading ? 'Processando...' : confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Quick confirmation for delete actions
 */
export function DeleteConfirmation({
  trigger,
  itemName,
  itemType = 'item',
  onConfirm,
  requiresTyping = false
}: {
  trigger: React.ReactNode
  itemName: string
  itemType?: string
  onConfirm: () => void | Promise<void>
  requiresTyping?: boolean
}) {
  return (
    <ConfirmationDialog
      trigger={trigger}
      title={`Excluir ${itemType}`}
      description={`Tem certeza que deseja excluir "${itemName}"? Esta ação não pode ser desfeita.`}
      confirmText="Excluir"
      cancelText="Cancelar"
      variant="destructive"
      requiresConfirmation={requiresTyping ? 'EXCLUIR' : undefined}
      onConfirm={onConfirm}
    />
  )
}

/**
 * Bulk action confirmation
 */
export function BulkActionConfirmation({
  trigger,
  action,
  itemCount,
  itemType = 'itens',
  onConfirm,
  variant = 'warning'
}: {
  trigger: React.ReactNode
  action: string
  itemCount: number
  itemType?: string
  onConfirm: () => void | Promise<void>
  variant?: 'destructive' | 'warning' | 'default'
}) {
  return (
    <ConfirmationDialog
      trigger={trigger}
      title={`${action} em lote`}
      description={`Você está prestes a ${action.toLowerCase()} ${itemCount} ${itemType}. Esta ação afetará múltiplos registros.`}
      confirmText={action}
      cancelText="Cancelar"
      variant={variant}
      requiresConfirmation={variant === 'destructive' ? 'CONFIRMO' : undefined}
      onConfirm={onConfirm}
    />
  )
}

/**
 * Data loss warning for navigation
 */
export function UnsavedChangesDialog({
  trigger,
  onConfirm,
  onSave
}: {
  trigger: React.ReactNode
  onConfirm: () => void
  onSave?: () => void
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger}
      </AlertDialogTrigger>
      
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <Warning className="h-6 w-6 text-yellow-500" />
            <AlertDialogTitle>Alterações não salvas</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            Você tem alterações não salvas que serão perdidas se continuar. 
            Deseja salvar antes de prosseguir?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          
          <Button variant="outline" onClick={onConfirm}>
            Descartar Alterações
          </Button>
          
          {onSave && (
            <AlertDialogAction onClick={onSave}>
              Salvar e Continuar
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}