import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { FileSpreadsheet, AlertCircle, CheckCircle } from '@phosphor-icons/react'
import Papa from 'papaparse'

interface ImportExcelDialogProps {
  isOpen: boolean
  onClose: () => void
  turmas: any[]
  alunos: any[]
  onImport: (nomes: string[], turmaId: string) => void
}

export function ImportExcelDialog({ isOpen, onClose, turmas, alunos, onImport }: ImportExcelDialogProps) {
  const [selectedTurma, setSelectedTurma] = useState('')
  const [importPreview, setImportPreview] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [processandoArquivo, setProcessandoArquivo] = useState(false)

  const resetDialog = () => {
    setSelectedTurma('')
    setImportPreview([])
    setWarnings([])
    setProcessandoArquivo(false)
  }

  const processExcelFile = (file: File) => {
    setProcessandoArquivo(true)
    
    Papa.parse(file, {
      complete: (results) => {
        try {
          const nomes: string[] = []
          
          // Extrair nomes da primeira coluna (coluna A)
          for (const row of results.data as any[]) {
            if (Array.isArray(row) && row.length > 0) {
              const primeiroValor = row[0]
              const nomeProcessado = processarNome(primeiroValor)
              if (nomeProcessado) {
                nomes.push(nomeProcessado)
              }
            }
          }
          
          const nomesUnicos = [...new Set(nomes)] // Remover duplicatas
          
          if (nomesUnicos.length === 0) {
            toast.error('Nenhum nome válido encontrado na primeira coluna do arquivo')
            setProcessandoArquivo(false)
            return
          }
          
          // Verificar duplicatas com alunos existentes
          const duplicatas = nomesUnicos.filter(nome => 
            alunos.some(aluno => aluno.nome.toLowerCase().trim() === nome.toLowerCase().trim())
          )
          
          const avisos: string[] = []
          if (duplicatas.length > 0) {
            avisos.push(`${duplicatas.length} aluno(s) já cadastrado(s) e será(ão) ignorado(s)`)
          }
          
          setImportPreview(nomesUnicos)
          setWarnings(avisos)
          toast.success(`${nomesUnicos.length} nome(s) encontrado(s) na coluna A`)
          
        } catch (error) {
          toast.error('Erro ao processar arquivo. Verifique se é um arquivo Excel/CSV válido.')
          console.error('Erro na importação:', error)
        } finally {
          setProcessandoArquivo(false)
        }
      },
      error: (error) => {
        toast.error('Erro ao ler arquivo: ' + error.message)
        console.error('Erro Papa Parse:', error)
        setProcessandoArquivo(false)
      },
      header: false,
      skipEmptyLines: true,
      encoding: 'UTF-8'
    })
  }

  const processarNome = (valor: any): string | null => {
    if (!valor || typeof valor !== 'string') return null
    
    // Limpar aspas, espaços e caracteres especiais
    let nomeProcessado = valor
      .replace(/^["']|["']$/g, '') // Remover aspas
      .replace(/^\s+|\s+$/g, '') // Remover espaços
      .replace(/[^\p{L}\s'-]/gu, '') // Manter apenas letras, espaços, hífen e apóstrofe
    
    // Validar se é um nome válido
    if (nomeProcessado && 
        nomeProcessado.length >= 2 && 
        !nomeProcessado.toLowerCase().includes('nome') &&
        !nomeProcessado.toLowerCase().includes('aluno') &&
        !nomeProcessado.toLowerCase().includes('student') &&
        !nomeProcessado.toLowerCase().includes('name') &&
        /^[\p{L}\s'-]+$/u.test(nomeProcessado)) {
      return nomeProcessado
    }
    
    return null
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!selectedTurma) {
      toast.error('Por favor, selecione uma turma primeiro')
      e.target.value = ''
      return
    }

    const extensoesPermitidas = ['.xlsx', '.xls', '.csv']
    const extensaoArquivo = file.name.toLowerCase().slice(file.name.lastIndexOf('.'))
    
    if (!extensoesPermitidas.includes(extensaoArquivo)) {
      toast.error('Formato de arquivo não suportado. Use Excel (.xlsx/.xls) ou CSV (.csv)')
      e.target.value = ''
      return
    }

    processExcelFile(file)
  }

  const handleConfirmarImportacao = () => {
    if (!selectedTurma) {
      toast.error('Selecione uma turma para importação')
      return
    }
    
    if (importPreview.length === 0) {
      toast.error('Nenhum nome para importar')
      return
    }
    
    // Filtrar nomes que não são duplicatas
    const nomesNovos = importPreview.filter(nome => 
      !alunos.some(aluno => aluno.nome.toLowerCase().trim() === nome.toLowerCase().trim())
    )
    
    onImport(nomesNovos, selectedTurma)
    onClose()
    resetDialog()
  }

  const handleClose = () => {
    onClose()
    resetDialog()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Importar Alunos do Excel
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Seleção de Turma */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <Label htmlFor="turma-select" className="text-base font-medium">1. Selecione a Turma de Destino</Label>
            <p className="text-sm text-blue-600 mb-3">⚠️ Escolha primeiro a turma onde os alunos serão matriculados</p>
            <Select value={selectedTurma} onValueChange={setSelectedTurma}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Escolha a turma onde os alunos serão matriculados" />
              </SelectTrigger>
              <SelectContent>
                {turmas.map((turma: any) => (
                  <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                    {turma.nome} - {turma.ano} ({turma.periodo})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Upload de Arquivo */}
          {selectedTurma && (
            <div className="p-4 border rounded-lg">
              <Label htmlFor="file-upload" className="text-base font-medium">2. Escolha o Arquivo Excel/CSV</Label>
              <Input
                id="file-upload"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                disabled={processandoArquivo}
                className="mt-3"
              />
              <p className="text-xs text-muted-foreground mt-2">
                ✓ Apenas a <strong>primeira coluna (coluna A)</strong> será lida<br/>
                ✓ Formatos aceitos: Excel (.xlsx, .xls) ou CSV (.csv)<br/>
                ✓ Para melhores resultados, salve a planilha Excel como CSV<br/>
                ✓ Primeira linha pode ser cabeçalho (será ignorada automaticamente)<br/>
                ✓ Um nome por linha na coluna A<br/>
                ✓ Nomes duplicados serão ignorados automaticamente
              </p>
            </div>
          )}

          {!selectedTurma && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
              <p className="text-yellow-700">👆 Primeiro selecione uma turma para continuar</p>
            </div>
          )}
          
          {processandoArquivo && (
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="text-sm">Processando arquivo...</span>
            </div>
          )}
          
          {/* Avisos */}
          {warnings.length > 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {warnings.map((aviso, index) => (
                  <div key={index}>{aviso}</div>
                ))}
              </AlertDescription>
            </Alert>
          )}
          
          {/* Prévia da Importação */}
          {importPreview.length > 0 && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <Label className="text-base font-medium">3. Prévia da Importação</Label>
              <div className="max-h-40 overflow-y-auto border rounded-lg p-3 bg-white mt-3">
                <p className="text-sm font-medium mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  {importPreview.length} aluno(s) encontrado(s):
                </p>
                <div className="space-y-1">
                  {importPreview.slice(0, 10).map((nome, index) => (
                    <div key={index} className="text-sm text-foreground">
                      • {nome}
                    </div>
                  ))}
                  {importPreview.length > 10 && (
                    <div className="text-xs text-muted-foreground italic">
                      ... e mais {importPreview.length - 10} aluno(s)
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* Botões de Ação */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              onClick={handleConfirmarImportacao}
              disabled={!selectedTurma || importPreview.length === 0 || processandoArquivo}
            >
              Confirmar Importação
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}