import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useKV } from '@github/spark/hooks'
import { toast } from 'sonner'
import { User } from '../../App'

interface LoginPageProps {
  onLogin: (user: User) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [logoUrl] = useKV('logo_url', 'https://via.placeholder.com/80x80/4F46E5/FFFFFF?text=CSA')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Simulated authentication - in a real app this would call an API
      if (email === 'admin@csa.edu.br' && password === 'admin123') {
        const user: User = {
          id: '1',
          name: 'Administrador',
          email: 'admin@csa.edu.br',
          role: 'ADM'
        }
        onLogin(user)
        toast.success('Login realizado com sucesso!')
      } else if (email === 'professor@csa.edu.br' && password === 'prof123') {
        const user: User = {
          id: '2',
          name: 'Professor Silva',
          email: 'professor@csa.edu.br',
          role: 'PROFESSOR',
          turmasVinculadas: ['1', '2']
        }
        onLogin(user)
        toast.success('Login realizado com sucesso!')
      } else {
        toast.error('Email ou senha incorretos')
      }
    } catch (error) {
      toast.error('Erro ao realizar login')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <img 
              src={logoUrl} 
              alt="Logo CSA" 
              className="h-20 w-20 object-contain rounded-lg"
            />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">
            CSA Chamada
          </CardTitle>
          <p className="text-muted-foreground">
            Sistema de Presença Escolar
          </p>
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
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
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