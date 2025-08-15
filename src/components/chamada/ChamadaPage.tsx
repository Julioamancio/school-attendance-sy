import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { CheckSquare, Clock, Users, Save, Calculator, CheckCircle, XCircle, Zap, Calendar, History, Trash2, FileSpreadsheet, SquaresFour, Edit, Trash, Shuffle } from '@phosphor-icons/react'
import { User } from '../../App'
import { calcularPontuacaoParticipacao, calcularResultadosAtividade, type RegistroPresenca } from '../../lib/participacao-automatica'
import { ExcelExporter } from '../../lib/excel-export'

interface ChamadaPageProps {
  user: User
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [registros, setRegistros] = useKV<RegistroPresenca[]>('chamadas', [])
  const [resultadosParticipacao, setResultadosParticipacao] = useKV('resultados_participacao', [])
  const [historicoAusencias, setHistoricoAusencias] = useKV<Record<string, number>>('historico_ausencias_aleatorias', {})
  
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [salvando, setSalvando] = useState(false)
  const [isChamadaLoteOpen, setIsChamadaLoteOpen] = useState(false)
  const [isHistoricoOpen, setIsHistoricoOpen] = useState(false)
  const [isChamadaAleatoriaOpen, setIsChamadaAleatoriaOpen] = useState(false)
  const [turmaSelecionadaLote, setTurmaSelecionadaLote] = useState('')
  const [alunosSelecionados, setAlunosSelecionados] = useState<string[]>([])
  const [dataChamada, setDataChamada] = useState(new Date().toISOString().split('T')[0])
  const [etapasSelecionadasLote, setEtapasSelecionadasLote] = useState<number[]>([])
  
  // Estados para chamada aleatória específica
  const [turmaSelecionadaAleatoria, setTurmaSelecionadaAleatoria] = useState('')
  const [etapaSelecionadaAleatoria, setEtapaSelecionadaAleatoria] = useState('')
  const [atividadeSelecionadaAleatoria, setAtividadeSelecionadaAleatoria] = useState('')
  const [dataChamadaAleatoria, setDataChamadaAleatoria] = useState(new Date().toISOString().split('T')[0])
  
  // Estados para a visualização organizada
  const [turmaSelecionadaOrganizada, setTurmaSelecionadaOrganizada] = useState('')
  const [etapaSelecionadaOrganizada, setEtapaSelecionadaOrganizada] = useState('')
  const [dataChamadaOrganizada, setDataChamadaOrganizada] = useState(new Date().toISOString().split('T')[0])
  const [presencasOrganizadas, setPresencasOrganizadas] = useState<Record<string, Record<string, boolean>>>({})
  const [editandoAluno, setEditandoAluno] = useState<{ alunoId: string, atividadeId: string } | null>(null)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos nas atividades</p>
        </div>
      </div>
      
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Clock className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Componente em Reconstrução</h3>
          <p className="text-muted-foreground text-center max-w-md">
            O componente de chamada está sendo reconstruído para corrigir problemas de sintaxe. 
            Esta funcionalidade estará disponível em breve.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}