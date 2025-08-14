import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Gear, Image, Palette, Info, Save } from '@phosphor-icons/react'
import { User } from '../../App'

interface ConfiguracoesPageProps {
  user: User
}

export function ConfiguracoesPage({ user }: ConfiguracoesPageProps) {
  const [logoUrl, setLogoUrl] = useKV('logo_url', 'https://images.unsplash.com/photo-1562774053-701939374585?w=80&h=80&fit=crop&crop=center&auto=format&q=80')
  const [nomeInstituicao, setNomeInstituicao] = useKV('nome_instituicao', 'CSA Chamada')
  const [descricaoInstituicao, setDescricaoInstituicao] = useKV('descricao_instituicao', 'Sistema de Presença Escolar')
  const [emailContato, setEmailContato] = useKV('email_contato', 'contato@csa.edu.br')
  const [telefoneContato, setTelefoneContato] = useKV('telefone_contato', '(11) 99999-9999')
  const [enderecoInstituicao, setEnderecoInstituicao] = useKV('endereco_instituicao', '')
  
  const [tempLogoUrl, setTempLogoUrl] = useState('')
  const [tempNome, setTempNome] = useState('')
  const [tempDescricao, setTempDescricao] = useState('')
  const [tempEmail, setTempEmail] = useState('')
  const [tempTelefone, setTempTelefone] = useState('')
  const [tempEndereco, setTempEndereco] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Sincronizar valores temporários com os valores persistidos
  useEffect(() => {
    setTempLogoUrl(logoUrl)
    setTempNome(nomeInstituicao)
    setTempDescricao(descricaoInstituicao)
    setTempEmail(emailContato)
    setTempTelefone(telefoneContato)
    setTempEndereco(enderecoInstituicao)
  }, [logoUrl, nomeInstituicao, descricaoInstituicao, emailContato, telefoneContato, enderecoInstituicao])

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem acessar as configurações.</p>
      </div>
    )
  }

  const handleSalvar = async () => {
    setSalvando(true)
    
    try {
      // Usar as funções de set diretamente
      setLogoUrl(tempLogoUrl)
      setNomeInstituicao(tempNome)
      setDescricaoInstituicao(tempDescricao)
      setEmailContato(tempEmail)
      setTelefoneContato(tempTelefone)
      setEnderecoInstituicao(tempEndereco)
      
      toast.success('Configurações salvas com sucesso!')
    } catch (error) {
      toast.error('Erro ao salvar configurações')
      console.error('Erro ao salvar configurações:', error)
    } finally {
      setSalvando(false)
    }
  }

  const handleResetLogo = () => {
    const defaultLogo = 'https://images.unsplash.com/photo-1562774053-701939374585?w=80&h=80&fit=crop&crop=center&auto=format&q=80'
    setTempLogoUrl(defaultLogo)
    toast.info('Logo redefinida para o padrão')
  }

  const logosExemplo = [
    'https://images.unsplash.com/photo-1562774053-701939374585?w=80&h=80&fit=crop&crop=center&auto=format&q=80',
    'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=80&h=80&fit=crop&crop=center&auto=format&q=80',
    'https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=80&h=80&fit=crop&crop=center&auto=format&q=80',
    'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=80&h=80&fit=crop&crop=center&auto=format&q=80'
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Configurações</h1>
          <p className="text-muted-foreground">Personalize o sistema da sua instituição</p>
        </div>
        
        <Button onClick={handleSalvar} disabled={salvando}>
          <Save className="mr-2 h-4 w-4" />
          {salvando ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Configurações Visuais */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              Identidade Visual
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="logo-url">URL da Logo</Label>
              <Input
                id="logo-url"
                value={tempLogoUrl}
                onChange={(e) => setTempLogoUrl(e.target.value)}
                placeholder="https://exemplo.com/logo.png"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Insira a URL de uma imagem para usar como logo da instituição
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div>
                <p className="text-sm font-medium mb-2">Prévia atual:</p>
                <img 
                  src={tempLogoUrl} 
                  alt="Prévia da logo" 
                  className="h-16 w-16 object-contain rounded-lg border bg-muted"
                  onError={(e) => {
                    e.currentTarget.src = 'https://via.placeholder.com/80x80/4F46E5/FFFFFF?text=ERRO'
                  }}
                />
              </div>
              <Button variant="outline" size="sm" onClick={handleResetLogo}>
                Usar Logo Padrão
              </Button>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Exemplos de logos:</p>
              <div className="flex gap-2">
                {logosExemplo.map((logoUrl, index) => (
                  <button
                    key={index}
                    onClick={() => setTempLogoUrl(logoUrl)}
                    className="h-12 w-12 rounded border hover:border-primary transition-colors"
                  >
                    <img 
                      src={logoUrl} 
                      alt={`Exemplo ${index + 1}`}
                      className="h-full w-full object-contain rounded"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="nome-instituicao">Nome da Instituição</Label>
              <Input
                id="nome-instituicao"
                value={tempNome}
                onChange={(e) => setTempNome(e.target.value)}
                placeholder="Ex: CSA Chamada"
              />
            </div>

            <div>
              <Label htmlFor="descricao-instituicao">Descrição</Label>
              <Input
                id="descricao-instituicao"
                value={tempDescricao}
                onChange={(e) => setTempDescricao(e.target.value)}
                placeholder="Ex: Sistema de Presença Escolar"
              />
            </div>
          </CardContent>
        </Card>

        {/* Informações de Contato */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Informações da Instituição
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email-contato">Email de Contato</Label>
              <Input
                id="email-contato"
                type="email"
                value={tempEmail}
                onChange={(e) => setTempEmail(e.target.value)}
                placeholder="contato@escola.edu.br"
              />
            </div>

            <div>
              <Label htmlFor="telefone-contato">Telefone de Contato</Label>
              <Input
                id="telefone-contato"
                value={tempTelefone}
                onChange={(e) => setTempTelefone(e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </div>

            <div>
              <Label htmlFor="endereco-instituicao">Endereço Completo</Label>
              <Textarea
                id="endereco-instituicao"
                value={tempEndereco}
                onChange={(e) => setTempEndereco(e.target.value)}
                placeholder="Rua, número, bairro, cidade, CEP"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Informações do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gear className="h-5 w-5" />
            Informações do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium">Versão do Sistema</p>
              <p className="text-lg font-bold">1.0.0</p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium">Usuário Atual</p>
              <p className="text-lg font-bold">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.role}</p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium">Última Atualização</p>
              <p className="text-lg font-bold">Hoje</p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium">Status</p>
              <p className="text-lg font-bold text-green-600">Online</p>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2">💡 Dicas de Uso:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• A logo será exibida no cabeçalho da sidebar e na tela de login</li>
              <li>• Use imagens em formato PNG ou JPG com fundo transparente para melhor resultado</li>
              <li>• Recomendamos logos quadradas com resolução de pelo menos 80x80 pixels</li>
              <li>• As alterações são aplicadas imediatamente após salvar</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Prévia das Alterações */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Prévia do Cabeçalho
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-card border rounded-lg">
            <div className="flex items-center gap-3">
              <img 
                src={tempLogoUrl} 
                alt="Logo" 
                className="h-10 w-10 object-contain rounded-lg"
                onError={(e) => {
                  e.currentTarget.src = 'https://via.placeholder.com/40x40/4F46E5/FFFFFF?text=ERRO'
                }}
              />
              <div>
                <h1 className="text-lg font-bold">{tempNome}</h1>
                <p className="text-xs text-muted-foreground">{tempDescricao}</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Assim aparecerá no cabeçalho da sidebar e na tela de login
          </p>
        </CardContent>
      </Card>
    </div>
  )
}