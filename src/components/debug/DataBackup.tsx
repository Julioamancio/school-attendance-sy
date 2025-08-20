import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Download, Upload, FileText, Save } from '@phosphor-icons/react'
import { toast } from 'sonner'

export function DataBackup() {
  const [backupData, setBackupData] = useState<any>(null)
  const [restoring, setRestoring] = useState(false)

  const createBackup = async () => {
    try {
      if (typeof window !== 'undefined' && window.spark?.kv) {
        const keys = await window.spark.kv.keys()
        const backup: Record<string, any> = {}
        
        for (const key of keys) {
          try {
            const value = await window.spark.kv.get(key)
            backup[key] = value
          } catch (error) {
            console.warn(`Erro ao fazer backup da chave ${key}:`, error)
          }
        }
        
        backup._metadata = {
          timestamp: new Date().toISOString(),
          version: '1.0',
          totalKeys: keys.length
        }
        
        setBackupData(backup)
        toast.success('Backup criado com sucesso!')
      }
    } catch (error) {
      toast.error('Erro ao criar backup')
      console.error('Erro no backup:', error)
    }
  }

  const downloadBackup = () => {
    if (!backupData) {
      toast.error('Nenhum backup disponível para download')
      return
    }

    const dataStr = JSON.stringify(backupData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `csa-chamada-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    toast.success('Backup baixado com sucesso!')
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/json') {
      toast.error('Por favor, selecione um arquivo JSON válido')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const data = JSON.parse(content)
        
        if (!data._metadata) {
          toast.error('Arquivo de backup inválido - metadados ausentes')
          return
        }
        
        setBackupData(data)
        toast.success('Arquivo de backup carregado com sucesso!')
      } catch (error) {
        toast.error('Erro ao ler arquivo de backup')
        console.error('Erro ao processar arquivo:', error)
      }
    }
    reader.readAsText(file)
  }

  const restoreBackup = async () => {
    if (!backupData) {
      toast.error('Nenhum backup carregado para restaurar')
      return
    }

    setRestoring(true)
    try {
      if (typeof window !== 'undefined' && window.spark?.kv) {
        // Limpar dados existentes primeiro
        const currentKeys = await window.spark.kv.keys()
        for (const key of currentKeys) {
          if (!key.startsWith('current_user') && !key.startsWith('logo_url')) {
            await window.spark.kv.delete(key)
          }
        }

        // Restaurar dados do backup
        let restoredCount = 0
        for (const [key, value] of Object.entries(backupData)) {
          if (key === '_metadata') continue
          
          try {
            await window.spark.kv.set(key, value)
            restoredCount++
          } catch (error) {
            console.warn(`Erro ao restaurar chave ${key}:`, error)
          }
        }

        toast.success(`Backup restaurado! ${restoredCount} chaves restauradas.`)
      }
    } catch (error) {
      toast.error('Erro ao restaurar backup')
      console.error('Erro na restauração:', error)
    } finally {
      setRestoring(false)
    }
  }

  const clearBackup = () => {
    setBackupData(null)
    toast.info('Backup limpo da memória')
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Save className="w-5 h-5" />
            Backup e Restauração
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <FileText className="h-4 w-4" />
            <AlertDescription>
              Crie backups regulares dos seus dados antes de fazer modificações importantes. 
              O backup inclui turmas, alunos, professores, atividades e chamadas.
            </AlertDescription>
          </Alert>

          <div className="grid gap-4">
            <div className="space-y-2">
              <h3 className="font-medium">Criar Backup</h3>
              <p className="text-sm text-muted-foreground">
                Cria um backup completo de todos os dados do sistema
              </p>
              <Button onClick={createBackup} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Criar Backup
              </Button>
            </div>

            {backupData && (
              <div className="space-y-2">
                <h3 className="font-medium">Backup Atual</h3>
                <div className="bg-muted p-3 rounded-lg text-sm">
                  <p><strong>Data:</strong> {new Date(backupData._metadata.timestamp).toLocaleString()}</p>
                  <p><strong>Total de Chaves:</strong> {backupData._metadata.totalKeys}</p>
                  <p><strong>Versão:</strong> {backupData._metadata.version}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={downloadBackup} variant="outline" className="flex-1">
                    <Download className="w-4 h-4 mr-2" />
                    Baixar
                  </Button>
                  <Button onClick={clearBackup} variant="outline" className="flex-1">
                    Limpar
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-medium">Carregar Backup</h3>
              <p className="text-sm text-muted-foreground">
                Carregue um arquivo de backup para visualizar ou restaurar
              </p>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="w-full p-2 border border-input rounded-md text-sm"
              />
            </div>

            {backupData && (
              <div className="space-y-2">
                <h3 className="font-medium text-destructive">Zona Perigosa</h3>
                <Alert className="border-destructive">
                  <AlertDescription>
                    <strong>Atenção:</strong> A restauração irá SUBSTITUIR todos os dados atuais pelos dados do backup.
                    Esta ação não pode ser desfeita. Crie um backup dos dados atuais antes de prosseguir.
                  </AlertDescription>
                </Alert>
                <Button 
                  onClick={restoreBackup} 
                  disabled={restoring}
                  variant="destructive" 
                  className="w-full"
                >
                  <Upload className={`w-4 h-4 mr-2 ${restoring ? 'animate-spin' : ''}`} />
                  {restoring ? 'Restaurando...' : 'Restaurar Backup'}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}