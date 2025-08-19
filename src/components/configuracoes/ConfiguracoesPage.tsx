import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Gear, Image, Info, Save } from '@phosphor-icons/react'
import { User } from '../../App'
import CONFIG from '@/config/constants'

interface ConfiguracoesPageProps {
  user: User
}

export function ConfiguracoesPage({ user }: ConfiguracoesPageProps) {
  const [logoUrl, setLogoUrl] = useKV('logo_url', CONFIG.LOGO_URL)
  const [nomeInstituicao, setNomeInstituicao] = useKV('nome_instituicao', CONFIG.SCHOOL_NAME)
  const [descricaoInstituicao, setDescricaoInstituicao] = useKV('descricao_instituicao', CONFIG.APP_NAME)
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
      await Promise.all([
        setLogoUrl(tempLogoUrl),
        setNomeInstituicao(tempNome),
        setDescricaoInstituicao(tempDescricao),
        setEmailContato(tempEmail),
        setTelefoneContato(tempTelefone),
        setEnderecoInstituicao(tempEndereco)
      ])
      
      toast.success('Configurações salvas com sucesso!')
    } catch (error) {
      console.error('Erro ao salvar configurações:', error)
      toast.error('Erro ao salvar configurações')
    } finally {
      setSalvando(false)
    }
  }

  const hasChanges = () => {
    return (
      tempLogoUrl !== logoUrl ||
      tempNome !== nomeInstituicao ||
      tempDescricao !== descricaoInstituicao ||
      tempEmail !== emailContato ||
      tempTelefone !== telefoneContato ||
      tempEndereco !== enderecoInstituicao
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Gear className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Configurações</h1>
          <p className="text-muted-foreground">Personalize as configurações do sistema</p>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Logo e Branding */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="w-5 h-5" />
              Logo e Identidade Visual
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="logoUrl">URL do Logo</Label>
                  <Input
                    id="logoUrl"
                    value={tempLogoUrl}
                    onChange={(e) => setTempLogoUrl(e.target.value)}
                    placeholder="https://exemplo.com/logo.png"
                  />
                  <p className="text-xs text-muted-foreground">
                    Insira a URL de uma imagem para usar como logo
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nomeInstituicao">Nome da Instituição</Label>
                  <Input
                    id="nomeInstituicao"
                    value={tempNome}
                    onChange={(e) => setTempNome(e.target.value)}
                    placeholder="Nome da Escola"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="descricaoInstituicao">Nome do Sistema</Label>
                  <Input
                    id="descricaoInstituicao"
                    value={tempDescricao}
                    onChange={(e) => setTempDescricao(e.target.value)}
                    placeholder="CSA Chamada"
                  />
                </div>
              </div>

              {/* Preview do Logo */}
              <div className="space-y-2">
                <Label>Preview do Logo</Label>
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 flex items-center justify-center">
                  {tempLogoUrl && tempLogoUrl.trim() !== '' ? (
                    <img
                      src={tempLogoUrl}
                      alt="Preview do Logo"
                      className="max-h-24 max-w-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                        e.currentTarget.nextElementSibling?.classList.remove('hidden')
                      }}
                    />
                  ) : (
                    <div className="text-center text-muted-foreground">
                      <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Nenhuma imagem</p>
                    </div>
                  )}
                  <div className="hidden text-center text-muted-foreground">
                    <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Erro ao carregar imagem</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Informações de Contato */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Informações de Contato
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emailContato">Email de Contato</Label>
                <Input
                  id="emailContato"
                  type="email"
                  value={tempEmail}
                  onChange={(e) => setTempEmail(e.target.value)}
                  placeholder="contato@escola.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefoneContato">Telefone de Contato</Label>
                <Input
                  id="telefoneContato"
                  value={tempTelefone}
                  onChange={(e) => setTempTelefone(e.target.value)}
                  placeholder="(11) 99999-9999"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="enderecoInstituicao">Endereço da Instituição</Label>
              <Textarea
                id="enderecoInstituicao"
                value={tempEndereco}
                onChange={(e) => setTempEndereco(e.target.value)}
                placeholder="Rua da Escola, 123 - Bairro - Cidade/Estado - CEP"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Informações do Sistema */}
        <Card>
          <CardHeader>
            <CardTitle>Informações do Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-medium text-muted-foreground">Versão</p>
                <p>{CONFIG.VERSION}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground">Nome do App</p>
                <p>{CONFIG.APP_NAME}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground">Última Atualização</p>
                <p>{new Date().toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Botão Salvar */}
        <div className="flex justify-end">
          <Button
            onClick={handleSalvar}
            disabled={salvando || !hasChanges()}
            className="min-w-32"
          >
            <Save className="w-4 h-4 mr-2" />
            {salvando ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </div>
    </div>
  )
}