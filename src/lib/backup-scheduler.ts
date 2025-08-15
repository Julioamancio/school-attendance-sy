import { useKV } from '@github/spark/hooks'
import { ExcelExporter } from './excel-export'

export interface BackupSchedule {
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string // HH:MM format
  lastBackup?: string
  autoExport: boolean
}

export class BackupScheduler {
  private static instance: BackupScheduler
  private intervalId: NodeJS.Timeout | null = null
  private isRunning = false

  static getInstance(): BackupScheduler {
    if (!BackupScheduler.instance) {
      BackupScheduler.instance = new BackupScheduler()
    }
    return BackupScheduler.instance
  }

  async startScheduler(schedule: BackupSchedule) {
    if (this.isRunning) {
      this.stopScheduler()
    }

    if (!schedule.enabled) {
      return
    }

    this.isRunning = true
    
    // Calcular próximo horário de execução
    const nextRun = this.calculateNextRun(schedule)
    const delay = nextRun.getTime() - new Date().getTime()

    console.log(`Backup agendado para: ${nextRun.toLocaleString('pt-BR')}`)

    this.intervalId = setTimeout(() => {
      this.executeBackup(schedule)
      
      // Reagendar para próxima execução
      this.startScheduler(schedule)
    }, delay)
  }

  stopScheduler() {
    if (this.intervalId) {
      clearTimeout(this.intervalId)
      this.intervalId = null
    }
    this.isRunning = false
  }

  private calculateNextRun(schedule: BackupSchedule): Date {
    const now = new Date()
    const [hours, minutes] = schedule.time.split(':').map(Number)
    
    let nextRun = new Date()
    nextRun.setHours(hours, minutes, 0, 0)

    // Se o horário já passou hoje, agendar para o próximo período
    if (nextRun <= now) {
      switch (schedule.frequency) {
        case 'daily':
          nextRun.setDate(nextRun.getDate() + 1)
          break
        case 'weekly':
          nextRun.setDate(nextRun.getDate() + 7)
          break
        case 'monthly':
          nextRun.setMonth(nextRun.getMonth() + 1)
          break
      }
    }

    return nextRun
  }

  private async executeBackup(schedule: BackupSchedule) {
    try {
      console.log('Executando backup automático...')
      
      // Simular obtenção de dados (em ambiente real, viria da aplicação)
      const backupData = await this.gatherBackupData()
      
      if (schedule.autoExport) {
        // Gerar backup automático em Excel
        const filename = `backup_automatico_${new Date().toISOString().split('T')[0]}`
        ExcelExporter.exportFullBackup(backupData, filename)
      }

      // Atualizar timestamp do último backup
      await this.updateLastBackupTime()
      
      console.log('Backup automático concluído com sucesso')
      
      // Enviar notificação (simulação)
      this.sendBackupNotification('success', 'Backup automático realizado com sucesso')
      
    } catch (error) {
      console.error('Erro durante backup automático:', error)
      this.sendBackupNotification('error', 'Falha no backup automático')
    }
  }

  private async gatherBackupData() {
    // Em ambiente real, isso viria do estado da aplicação
    // Aqui simulamos uma estrutura de dados
    return {
      turmas: [],
      professores: [],
      alunos: [],
      atividades: [],
      chamadas: [],
      resultados: [],
      configuracoes: {},
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    }
  }

  private async updateLastBackupTime() {
    // Simular atualização do timestamp do último backup
    const timestamp = new Date().toISOString()
    localStorage.setItem('lastBackupTime', timestamp)
  }

  private sendBackupNotification(type: 'success' | 'error', message: string) {
    // Em ambiente real, isso poderia enviar email, push notification, etc.
    console.log(`[BACKUP ${type.toUpperCase()}]: ${message}`)
    
    // Simular notificação na interface
    if (typeof window !== 'undefined' && (window as any).toast) {
      if (type === 'success') {
        (window as any).toast.success(message)
      } else {
        (window as any).toast.error(message)
      }
    }
  }

  getStatus(): { isRunning: boolean; nextRun?: Date } {
    return {
      isRunning: this.isRunning,
      // nextRun seria calculado baseado no schedule atual
    }
  }
}

// Hook para usar o agendador de backup
export function useBackupScheduler() {
  const [backupConfig, setBackupConfig] = useKV<BackupSchedule>('backup_schedule', {
    enabled: false,
    frequency: 'daily',
    time: '02:00',
    autoExport: true
  })

  const scheduler = BackupScheduler.getInstance()

  const updateSchedule = async (newConfig: Partial<BackupSchedule>) => {
    const updatedConfig = { ...backupConfig, ...newConfig }
    setBackupConfig(updatedConfig)
    
    if (updatedConfig.enabled) {
      await scheduler.startScheduler(updatedConfig)
    } else {
      scheduler.stopScheduler()
    }
  }

  const getLastBackupTime = (): string | null => {
    return localStorage.getItem('lastBackupTime')
  }

  const executeManualBackup = async () => {
    try {
      // Simular backup manual
      const backupData = {
        turmas: [],
        professores: [],
        alunos: [],
        atividades: [],
        chamadas: [],
        resultados: [],
        configuracoes: {},
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      }
      
      const filename = `backup_manual_${new Date().toISOString().split('T')[0]}`
      ExcelExporter.exportFullBackup(backupData, filename)
      
      localStorage.setItem('lastBackupTime', new Date().toISOString())
      
      return true
    } catch (error) {
      console.error('Erro no backup manual:', error)
      return false
    }
  }

  return {
    backupConfig,
    updateSchedule,
    getLastBackupTime,
    executeManualBackup,
    schedulerStatus: scheduler.getStatus()
  }
}