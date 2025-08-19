import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { User } from '../../App'
import { DynamicLogo } from '../common/DynamicLogo'

interface LoginPageProps {
  onLogin: (user: User) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState({ email: '', password: '' })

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
      return
    }

    setIsLoading(true)
    
    try {
      // Simular delay de autenticação
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Determinar tipo de usuário baseado no email
      const isAdmin = email.toLowerCase().includes('admin') || email.toLowerCase().includes('diretor')
      
      const user: User = {
        id: `user_${Date.now()}`,
        name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        email,
        role: isAdmin ? 'ADM' : 'PROFESSOR',
        turmasVinculadas: isAdmin ? [] : ['turma_1', 'turma_2'] // Turmas padrão para professores
      }

      toast.success(`Bem-vindo(a), ${user.name}!`)
      onLogin(user)
      
    } catch (error) {
      console.error('Erro no login:', error)
      toast.error('Erro ao fazer login. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo e Título */}
        <div className="text-center space-y-4">
          <DynamicLogo size="lg" className="justify-center" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Acesso ao Sistema</h1>
            <p className="text-muted-foreground">Faça login para continuar</p>
          </div>
        </div>

        {/* Formulário de Login */}
        <Card>
          <CardHeader>
            <CardTitle>Login</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu.email@escola.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={errors.email ? 'border-destructive' : ''}
                  disabled={isLoading}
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
                  onChange={(e) => setPassword(e.target.value)}
                  className={errors.password ? 'border-destructive' : ''}
                  disabled={isLoading}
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
          </CardContent>
        </Card>

        {/* Informações de acesso */}
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">Informações de acesso:</p>
              <div className="space-y-1">
                <p>• <strong>Administrador:</strong> Use email com "admin" ou "diretor"</p>
                <p>• <strong>Professor:</strong> Qualquer outro email válido</p>
                <p>• <strong>Senha:</strong> Qualquer senha com 3+ caracteres</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}