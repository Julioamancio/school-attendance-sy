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
  // Test component with minimal content
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
      <p>Component is being rebuilt...</p>
    </div>
  )
}