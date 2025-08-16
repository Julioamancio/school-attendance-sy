# Error Handling Implementation Guide

This document demonstrates how to use the comprehensive error handling system implemented in the CSA Chamada application.

## Overview

The error handling system provides:
- User-friendly error messages in Portuguese
- Automatic recovery options
- Loading states and feedback
- Form validation
- Confirmation dialogs for destructive actions
- Error boundaries for component isolation

## Components and Utilities

### 1. Error Boundary (`ErrorBoundary`)
Catches JavaScript errors anywhere in the component tree and displays a user-friendly error page.

```tsx
import { ErrorBoundary } from '@/components/common/ErrorBoundary'

// Wrap components that might throw errors
function App() {
  return (
    <ErrorBoundary>
      <MyComponent />
    </ErrorBoundary>
  )
}
```

### 2. Error Handler Hook (`useErrorHandler`)
Provides consistent error handling across components.

```tsx
import { useErrorHandler } from '@/hooks/useErrorHandler'

function MyComponent() {
  const { handleError, handleAsyncError } = useErrorHandler()
  
  const saveData = async () => {
    try {
      await handleAsyncError(
        () => api.saveData(data),
        'save-data',
        'Erro ao salvar dados'
      )
    } catch (error) {
      // Error is automatically handled with user-friendly message
    }
  }
}
```

### 3. Toast Service (`ToastService`)
Consistent notifications with recovery actions.

```tsx
import { ToastService, CommonToasts } from '@/lib/toast-service'

// Basic notifications
ToastService.success('Operação realizada com sucesso!')
ToastService.error('Erro ao processar solicitação')
ToastService.warning('Atenção: dados podem estar desatualizados')

// With recovery actions
ToastService.error('Erro ao salvar', {
  action: {
    label: 'Tentar Novamente',
    onClick: () => saveData()
  }
})

// Common patterns
CommonToasts.saveSuccess('chamada')
CommonToasts.deleteConfirm('aluno', () => deleteStudent())
```

### 4. Form Validation (`Validator`)
Comprehensive form validation with user-friendly messages.

```tsx
import { Validator, validateStudent } from '@/lib/validation'

function StudentForm() {
  const handleSubmit = (data) => {
    const validation = validateStudent(data)
    
    if (!validation.isValid) {
      validation.errors.forEach(error => {
        ToastService.warning(error.message)
      })
      return
    }
    
    // Process valid data
  }
}

// Custom validation
const validator = new Validator()
const result = validator
  .required(email, 'email')
  .email(email, 'email', 'Email deve ser válido')
  .minLength(password, 8, 'senha')
  .getResult()
```

### 5. Form Wrapper (`FormWrapper`)
Automatic form handling with validation and error display.

```tsx
import { FormWrapper, useFormState } from '@/components/common/FormWrapper'

function MyForm() {
  const { formData, updateField, validateForm, fieldErrors } = useFormState(
    { name: '', email: '' },
    (data) => validateStudent(data)
  )
  
  return (
    <FormWrapper
      onSubmit={async (data) => {
        await api.saveStudent(data)
        ToastService.success('Aluno salvo com sucesso!')
      }}
      validation={validateForm}
      submitLabel="Salvar Aluno"
    >
      <input
        value={formData.name}
        onChange={(e) => updateField('name', e.target.value)}
        className={fieldErrors.name ? 'border-red-500' : ''}
      />
      {fieldErrors.name && <span className="text-red-500">{fieldErrors.name}</span>}
    </FormWrapper>
  )
}
```

### 6. Loading States (`DataStateWrapper`)
Consistent loading, error, and empty states.

```tsx
import { DataStateWrapper } from '@/components/common/LoadingStates'

function DataTable() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  return (
    <DataStateWrapper
      loading={loading}
      error={error}
      empty={data.length === 0}
      emptyTitle="Nenhum aluno encontrado"
      emptyDescription="Adicione alunos para começar"
      onRetry={() => loadData()}
      onEmptyAction={() => showAddStudentModal()}
      emptyActionLabel="Adicionar Aluno"
    >
      <table>
        {data.map(item => (
          <tr key={item.id}>...</tr>
        ))}
      </table>
    </DataStateWrapper>
  )
}
```

### 7. Confirmation Dialogs
Safe handling of destructive actions.

```tsx
import { ConfirmationDialog, DeleteConfirmation } from '@/components/common/ConfirmationDialog'

function StudentList() {
  return (
    <div>
      <DeleteConfirmation
        trigger={<button>Excluir</button>}
        itemName="João Silva"
        itemType="aluno"
        onConfirm={async () => {
          await api.deleteStudent(studentId)
          ToastService.success('Aluno excluído com sucesso!')
        }}
        requiresTyping={true}
      />
      
      <ConfirmationDialog
        trigger={<button>Ação Perigosa</button>}
        title="Confirmar Ação"
        description="Esta ação afetará múltiplos registros."
        variant="warning"
        requiresConfirmation="CONFIRMO"
        onConfirm={() => performBulkAction()}
      />
    </div>
  )
}
```

### 8. Error Recovery Utilities
Advanced error handling patterns.

```tsx
import { ErrorRecovery } from '@/lib/error-recovery'

// Automatic retry for save operations
const result = await ErrorRecovery.handleSave(
  () => api.saveData(data),
  'chamada',
  (result) => {
    ToastService.success('Chamada salva!')
    redirectToList()
  },
  3 // max retries
)

// Bulk operations with progress
await ErrorRecovery.handleBulkOperation(
  students,
  (student) => api.saveStudent(student),
  'importação de alunos',
  (completed, total) => {
    console.log(`${completed}/${total} processados`)
  }
)

// Network operations with offline support
const data = await ErrorRecovery.handleNetworkOperation(
  () => api.fetchData(),
  'carregamento de dados',
  true // enable offline queue
)
```

## Best Practices

### 1. Error Message Guidelines
- Use clear, non-technical language
- Provide specific guidance on how to fix the problem
- Include context about what the user was trying to do
- Offer alternatives when possible

```tsx
// ❌ Bad
"Error 500: Internal server error"

// ✅ Good  
"Erro ao salvar chamada. Verifique sua conexão e tente novamente."
```

### 2. Recovery Actions
Always provide actionable recovery options:

```tsx
ToastService.error('Erro ao carregar dados', {
  action: {
    label: 'Tentar Novamente',
    onClick: () => retryLoad()
  }
})
```

### 3. Loading States
Show appropriate loading indicators:

```tsx
// For quick operations
<LoadingState type="spinner" size="sm" message="Salvando..." />

// For data loading
<LoadingState type="skeleton" />

// For file operations  
<LoadingState type="dots" message="Processando arquivo..." />
```

### 4. Form Validation
Validate early and provide immediate feedback:

```tsx
// Real-time validation
<input
  onChange={(e) => {
    updateField('email', e.target.value)
    if (e.target.value && !isValidEmail(e.target.value)) {
      setFieldError('email', 'Email deve ter um formato válido')
    }
  }}
/>
```

### 5. Error Boundaries
Use granular error boundaries:

```tsx
// Page-level boundary
<ErrorBoundary>
  <StudentPage />
</ErrorBoundary>

// Component-level boundary
<ErrorBoundary fallback={<InlineError />}>
  <StudentTable />
</ErrorBoundary>
```

## Integration Examples

### Complete Form Example
```tsx
function CreateStudentForm() {
  const { formData, updateField, validateForm, fieldErrors, resetForm } = useFormState(
    {
      nome: '',
      email: '',
      turmaId: '',
      dataNascimento: '',
      responsavel: '',
      telefoneResponsavel: ''
    },
    validateStudent
  )
  
  const { handleAsyncError } = useErrorHandler()
  
  const handleSubmit = async (data) => {
    try {
      await handleAsyncError(
        () => api.createStudent(data),
        'create-student'
      )
      
      ToastService.success('Aluno criado com sucesso!')
      resetForm()
      onSuccess()
    } catch (error) {
      // Error automatically handled by handleAsyncError
    }
  }
  
  return (
    <ErrorBoundary>
      <FormWrapper
        onSubmit={handleSubmit}
        validation={validateForm}
        submitLabel="Criar Aluno"
      >
        <FormInput
          label="Nome"
          value={formData.nome}
          onChange={(e) => updateField('nome', e.target.value)}
          error={fieldErrors.nome}
          required
        />
        
        <FormInput
          label="Email"
          type="email"
          value={formData.email}
          onChange={(e) => updateField('email', e.target.value)}
          error={fieldErrors.email}
          required
        />
        
        <FormSelect
          label="Turma"
          value={formData.turmaId}
          onChange={(e) => updateField('turmaId', e.target.value)}
          options={turmas.map(t => ({ value: t.id, label: t.nome }))}
          error={fieldErrors.turmaId}
          required
        />
      </FormWrapper>
    </ErrorBoundary>
  )
}
```

This comprehensive error handling system ensures users always have a clear path forward, even when things go wrong.