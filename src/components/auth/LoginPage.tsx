import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { User } from '../../App'
import { DynamicLogo } from '../common/DynamicLogo'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import { ToastService } from '../../lib/toast-service'

interface LoginPageProps {
  onLogin: (user: User) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState({ email: '', password: '' })
  const { handleAsyncError } = useErrorHandler()

  const validateForm = () => {
    const newErrors = { email: '', password: '' }
    let isValid = true

    if (!email) {
      newErrors.email = 'Email é obrigatório'
      isValid = false
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Email deve ter um formato válido'
      isValid = false
    }

    if (!password) {
      newErrors.password = 'Senha é obrigatória'
      isValid = false
    } else if (password.length < 3) {
      newErrors.password = 'Senha deve ter pelo menos 3 caracteres'
      isValid = false
    }

    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      ToastService.warning('Preencha todos os campos corretamente.')
      return
    }

    setIsLoading(true)

    try {
      await handleAsyncError(async () => {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Simulated authentication - in a real app this would call an API
        if (email === 'admin@csa.edu.br' && password === 'admin123') {
          const user: User = {
            id: '1',
            name: 'Administrador',
            email: 'admin@csa.edu.br',
            role: 'ADM'
          }
          onLogin(user)
          ToastService.loginSuccess()
        } else if (email === 'professor@csa.edu.br' && password === 'prof123') {
          const user: User = {
            id: '2',
            name: 'Professor Silva',
            email: 'professor@csa.edu.br',
            role: 'PROFESSOR',
            turmasVinculadas: ['1', '2']
          }
          onLogin(user)
          ToastService.loginSuccess()
        } else {
          throw new Error('INVALID_CREDENTIALS')
        }
      }, 'login')
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_CREDENTIALS') {
        ToastService.loginError()
        setErrors({ 
          email: 'Credenciais inválidas', 
          password: 'Credenciais inválidas' 
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <DynamicLogo size="md" />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">
            Sistema de Presença Escolar
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errors.email) setErrors(prev => ({ ...prev, email: '' }))
                }}
                className={errors.email ? 'border-destructive' : ''}
                required
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errors.password) setErrors(prev => ({ ...prev, password: '' }))
                }}
                className={errors.password ? 'border-destructive' : ''}
                required
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
          
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Contas de teste:</p>
            <div className="text-xs space-y-1">
              <div><strong>ADM:</strong> admin@csa.edu.br / admin123</div>
              <div><strong>Professor:</strong> professor@csa.edu.br / prof123</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}