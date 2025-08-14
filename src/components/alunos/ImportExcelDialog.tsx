import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { FileSpreadsheet, AlertCircle, CheckCircle } from '@phosphor-icons/react'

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
    
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer)
        let content = ''
        
        // Decodificar arquivo baseado na extensão
        if (file.name.toLowerCase().endsWith('.csv')) {
          content = new TextDecoder('utf-8').decode(data)
        } else {
          // Para Excel, tentar decodificar como texto simples
          content = new TextDecoder('utf-8').decode(data)
        }
        
        const nomesExtraidos = extrairNomesDaColuna(content)
        
        if (nomesExtraidos.length === 0) {
          toast.error('Nenhum nome válido encontrado na primeira coluna do arquivo')
          setProcessandoArquivo(false)
          return
        }
        
        // Verificar duplicatas
        const duplicatas = nomesExtraidos.filter(nome => 
          alunos.some(aluno => aluno.nome.toLowerCase().trim() === nome.toLowerCase().trim())
        )
        
        const avisos: string[] = []
        if (duplicatas.length > 0) {
          avisos.push(`${duplicatas.length} aluno(s) já cadastrado(s) e será(ão) ignorado(s)`)
        }
        
        setImportPreview(nomesExtraidos)
        setWarnings(avisos)
        toast.success(`${nomesExtraidos.length} nome(s) encontrado(s) na coluna A`)
        
      } catch (error) {
        toast.error('Erro ao processar arquivo. Verifique se é um arquivo Excel/CSV válido.')
        console.error('Erro na importação:', error)
      } finally {
        setProcessandoArquivo(false)
      }
    }
    
    reader.readAsArrayBuffer(file)
  }

  const extrairNomesDaColuna = (content: string): string[] => {
    const linhas = content.split('\n').filter(linha => linha.trim())
    const nomes: string[] = []
    
    for (const linha of linhas) {
      if (!linha.trim()) continue
      
      // Extrair apenas a primeira coluna (coluna A)
      let primeiroValor = ''
      
      if (linha.includes('\t')) {
        primeiroValor = linha.split('\t')[0]
      } else if (linha.includes(',')) {
        primeiroValor = linha.split(',')[0]
      } else if (linha.includes(';')) {
        primeiroValor = linha.split(';')[0]
      } else {
        primeiroValor = linha
      }
      
      // Limpar aspas, espaços e caracteres especiais
      primeiroValor = primeiroValor
        .replace(/^["']|["']$/g, '')
        .replace(/^\s+|\s+$/g, '')
        .replace(/[^\p{L}\s]/gu, '')
      
      // Validar se é um nome válido
      if (primeiroValor && 
          primeiroValor.length >= 2 && 
          !primeiroValor.toLowerCase().includes('nome') &&
          !primeiroValor.toLowerCase().includes('aluno') &&
          !primeiroValor.toLowerCase().includes('student') &&
          /^[\p{L}\s]+$/u.test(primeiroValor)) {
        nomes.push(primeiroValor)
      }
    }
    
    // Remover duplicatas
    return [...new Set(nomes)]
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
        
        <div className="space-y-4">
          {/* Seleção de Turma */}
          <div>
            <Label htmlFor="turma-select">1. Selecione a Turma de Destino</Label>
            <Select value={selectedTurma} onValueChange={setSelectedTurma}>
              <SelectTrigger>
                <SelectValue placeholder="Escolha a turma onde os alunos serão matriculados" />
              </SelectTrigger>
              <SelectContent>
                {turmas.map((turma: any) => (
                  <SelectItem key={turma.id} value={turma.id}>
                    {turma.nome} - {turma.ano} ({turma.periodo})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Upload de Arquivo */}
          {selectedTurma && (
            <div>
              <Label htmlFor="file-upload">2. Escolha o Arquivo Excel/CSV</Label>
              <Input
                id="file-upload"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                disabled={processandoArquivo}
              />
              <p className="text-xs text-muted-foreground mt-2">
                ✓ Apenas a <strong>primeira coluna (coluna A)</strong> será lida<br/>
                ✓ Formatos aceitos: Excel (.xlsx, .xls) ou CSV (.csv)<br/>
                ✓ Primeira linha pode ser cabeçalho (será ignorada se não for nome)
              </p>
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
            <div>
              <Label>3. Prévia da Importação</Label>
              <div className="max-h-40 overflow-y-auto border rounded-lg p-3 bg-muted/50">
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