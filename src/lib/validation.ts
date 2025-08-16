export interface ValidationError {
  field: string
  message: string
  code?: string
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

/**
 * Validation utility for form data
 */
export class Validator {
  private errors: ValidationError[] = []

  /**
   * Reset validation errors
   */
  reset(): this {
    this.errors = []
    return this
  }

  /**
   * Add a validation error
   */
  addError(field: string, message: string, code?: string): this {
    this.errors.push({ field, message, code })
    return this
  }

  /**
   * Validate required field
   */
  required(value: any, field: string, customMessage?: string): this {
    if (value === undefined || value === null || value === '') {
      this.addError(
        field, 
        customMessage || `O campo ${field} é obrigatório.`,
        'REQUIRED'
      )
    }
    return this
  }

  /**
   * Validate email format
   */
  email(value: string, field: string = 'email', customMessage?: string): this {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.addError(
        field,
        customMessage || 'Email deve ter um formato válido.',
        'INVALID_EMAIL'
      )
    }
    return this
  }

  /**
   * Validate minimum length
   */
  minLength(value: string, minLength: number, field: string, customMessage?: string): this {
    if (value && value.length < minLength) {
      this.addError(
        field,
        customMessage || `${field} deve ter pelo menos ${minLength} caracteres.`,
        'MIN_LENGTH'
      )
    }
    return this
  }

  /**
   * Validate maximum length
   */
  maxLength(value: string, maxLength: number, field: string, customMessage?: string): this {
    if (value && value.length > maxLength) {
      this.addError(
        field,
        customMessage || `${field} deve ter no máximo ${maxLength} caracteres.`,
        'MAX_LENGTH'
      )
    }
    return this
  }

  /**
   * Validate date format and validity
   */
  date(value: string, field: string = 'data', customMessage?: string): this {
    if (value) {
      const date = new Date(value)
      if (isNaN(date.getTime())) {
        this.addError(
          field,
          customMessage || 'Data deve ter um formato válido.',
          'INVALID_DATE'
        )
      }
    }
    return this
  }

  /**
   * Validate future date
   */
  futureDate(value: string, field: string = 'data', customMessage?: string): this {
    if (value) {
      const date = new Date(value)
      const now = new Date()
      now.setHours(0, 0, 0, 0)
      
      if (date < now) {
        this.addError(
          field,
          customMessage || 'Data deve ser futura.',
          'PAST_DATE'
        )
      }
    }
    return this
  }

  /**
   * Validate past date
   */
  pastDate(value: string, field: string = 'data', customMessage?: string): this {
    if (value) {
      const date = new Date(value)
      const now = new Date()
      now.setHours(23, 59, 59, 999)
      
      if (date > now) {
        this.addError(
          field,
          customMessage || 'Data deve ser passada ou atual.',
          'FUTURE_DATE'
        )
      }
    }
    return this
  }

  /**
   * Validate numeric value
   */
  numeric(value: any, field: string, customMessage?: string): this {
    if (value !== undefined && value !== null && value !== '' && isNaN(Number(value))) {
      this.addError(
        field,
        customMessage || `${field} deve ser um número válido.`,
        'INVALID_NUMBER'
      )
    }
    return this
  }

  /**
   * Validate minimum numeric value
   */
  min(value: number, minValue: number, field: string, customMessage?: string): this {
    if (value !== undefined && value !== null && value < minValue) {
      this.addError(
        field,
        customMessage || `${field} deve ser pelo menos ${minValue}.`,
        'MIN_VALUE'
      )
    }
    return this
  }

  /**
   * Validate maximum numeric value
   */
  max(value: number, maxValue: number, field: string, customMessage?: string): this {
    if (value !== undefined && value !== null && value > maxValue) {
      this.addError(
        field,
        customMessage || `${field} deve ser no máximo ${maxValue}.`,
        'MAX_VALUE'
      )
    }
    return this
  }

  /**
   * Custom validation with function
   */
  custom(
    predicate: () => boolean, 
    field: string, 
    message: string, 
    code?: string
  ): this {
    if (!predicate()) {
      this.addError(field, message, code)
    }
    return this
  }

  /**
   * Get validation result
   */
  getResult(): ValidationResult {
    return {
      isValid: this.errors.length === 0,
      errors: [...this.errors]
    }
  }

  /**
   * Get errors for a specific field
   */
  getFieldErrors(field: string): ValidationError[] {
    return this.errors.filter(error => error.field === field)
  }

  /**
   * Check if a specific field has errors
   */
  hasFieldError(field: string): boolean {
    return this.errors.some(error => error.field === field)
  }

  /**
   * Get first error message for a field
   */
  getFirstFieldError(field: string): string | undefined {
    const error = this.errors.find(error => error.field === field)
    return error?.message
  }
}

/**
 * Validate attendance record data
 */
export function validateAttendanceRecord(data: {
  turmaId?: string
  atividadeId?: string
  data?: string
  alunos?: any[]
}): ValidationResult {
  const validator = new Validator()

  validator
    .required(data.turmaId, 'turma')
    .required(data.atividadeId, 'atividade')
    .required(data.data, 'data')
    .date(data.data || '', 'data')

  if (data.alunos && data.alunos.length === 0) {
    validator.addError('alunos', 'Selecione pelo menos um aluno.')
  }

  return validator.getResult()
}

/**
 * Validate student data
 */
export function validateStudent(data: {
  nome?: string
  email?: string
  turmaId?: string
  dataNascimento?: string
  responsavel?: string
  telefoneResponsavel?: string
}): ValidationResult {
  const validator = new Validator()

  validator
    .required(data.nome, 'nome')
    .minLength(data.nome || '', 2, 'nome')
    .maxLength(data.nome || '', 100, 'nome')
    .required(data.email, 'email')
    .email(data.email || '', 'email')
    .required(data.turmaId, 'turma')
    .required(data.dataNascimento, 'data de nascimento')
    .date(data.dataNascimento || '', 'data de nascimento')
    .pastDate(data.dataNascimento || '', 'data de nascimento', 'Data de nascimento deve ser no passado.')
    .required(data.responsavel, 'responsável')
    .minLength(data.responsavel || '', 2, 'responsável')

  if (data.telefoneResponsavel) {
    validator.custom(
      () => /^\(\d{2}\)\s\d{4,5}-\d{4}$/.test(data.telefoneResponsavel || ''),
      'telefone do responsável',
      'Telefone deve estar no formato (00) 0000-0000 ou (00) 00000-0000.'
    )
  }

  return validator.getResult()
}

/**
 * Validate class data
 */
export function validateClass(data: {
  nome?: string
  ano?: string
  periodo?: string
  professorId?: string
}): ValidationResult {
  const validator = new Validator()

  validator
    .required(data.nome, 'nome')
    .minLength(data.nome || '', 2, 'nome')
    .maxLength(data.nome || '', 50, 'nome')
    .required(data.ano, 'ano')
    .required(data.periodo, 'período')

  if (data.periodo && !['Manhã', 'Tarde', 'Noite'].includes(data.periodo)) {
    validator.addError('período', 'Período deve ser Manhã, Tarde ou Noite.')
  }

  return validator.getResult()
}

/**
 * Validate activity data
 */
export function validateActivity(data: {
  nome?: string
  descricao?: string
  turmaId?: string
  tipo?: string
  etapa?: number
  pontuacaoMaxima?: number
}): ValidationResult {
  const validator = new Validator()

  validator
    .required(data.nome, 'nome')
    .minLength(data.nome || '', 2, 'nome')
    .maxLength(data.nome || '', 100, 'nome')
    .required(data.turmaId, 'turma')
    .required(data.tipo, 'tipo')

  if (data.tipo && !['Comum', 'Participação'].includes(data.tipo)) {
    validator.addError('tipo', 'Tipo deve ser Comum ou Participação.')
  }

  if (data.etapa !== undefined) {
    validator
      .numeric(data.etapa, 'etapa')
      .min(data.etapa, 1, 'etapa')
      .max(data.etapa, 4, 'etapa')
  }

  if (data.pontuacaoMaxima !== undefined) {
    validator
      .numeric(data.pontuacaoMaxima, 'pontuação máxima')
      .min(data.pontuacaoMaxima, 1, 'pontuação máxima')
      .max(data.pontuacaoMaxima, 100, 'pontuação máxima')
  }

  return validator.getResult()
}

/**
 * Get user-friendly error messages for common validation scenarios
 */
export function getValidationErrorMessage(errors: ValidationError[]): string {
  if (errors.length === 0) return ''
  
  if (errors.length === 1) {
    return errors[0].message
  }
  
  const requiredErrors = errors.filter(e => e.code === 'REQUIRED')
  if (requiredErrors.length > 0) {
    const fields = requiredErrors.map(e => e.field).join(', ')
    return `Os seguintes campos são obrigatórios: ${fields}.`
  }
  
  return `${errors.length} erros de validação encontrados. Verifique os campos destacados.`
}