# CSA Chamada - Sistema de Presença Escolar

## Core Purpose & Success

**Mission Statement**: Fornecer um sistema profissional e intuitivo para gerenciamento de presença escolar, facilitando o controle de frequência e a gestão acadêmica.

**Success Indicators**: 
- Interface limpa e profissional
- Funcionalidades estáveis e confiáveis  
- Facilidade de uso para professores e administradores
- Dados consistentes e bem organizados

**Experience Qualities**: Profissional, Intuitivo, Confiável

## Project Classification & Approach

**Complexity Level**: Light Application (múltiplas funcionalidades com estado básico)
**Primary User Activity**: Acting (professores lançando chamadas, administradores gerenciando dados)

## Essential Features

### Autenticação
- Sistema de login simples com base no email
- Dois perfis: ADM (administrador) e PROFESSOR
- Persistência de sessão do usuário

### Gestão de Turmas (ADM)
- Cadastro de turmas com nome, ano, período
- Vinculação opcional com professores
- Visualização do número de alunos por turma

### Gestão de Professores (ADM)
- Cadastro de professores com dados básicos
- Vinculação com turmas específicas

### Gestão de Alunos (ADM)
- Cadastro de alunos com dados pessoais
- Vinculação com turmas

### Gestão de Atividades (ADM/PROFESSOR)
- Criação de atividades do tipo "Comum" ou "Participação"
- Configuração de etapas, pontos e período
- Professores só veem atividades de suas turmas

### Lançamento de Chamada (ADM/PROFESSOR)
- Interface para marcar presença/ausência
- Cálculo automático de pontos para atividades de participação
- Persistência das chamadas realizadas

### Dashboard
- Visão geral com estatísticas principais
- Atividades recentes
- Chamadas realizadas
- Cards informativos

### Configurações (ADM)
- Personalização do logo da instituição
- Configuração de dados da escola
- Informações de contato

## Design Direction

### Visual Tone & Identity
- **Emotional Response**: Confiança, profissionalismo, clareza
- **Design Personality**: Sério, elegante, corporativo
- **Visual Metaphors**: Educação, organização, tecnologia
- **Simplicity Spectrum**: Interface limpa e minimalista

### Color Strategy
- **Color Scheme Type**: Monocromático com azul profissional
- **Primary Color**: Azul escuro (#4F46E5) - transmite confiança e profissionalismo
- **Secondary Colors**: Cinza claro para fundos, cinza médio para textos secundários
- **Accent Color**: Azul mais claro para estados hover e elementos interativos
- **Color Psychology**: Azul inspira confiança e estabilidade, ideal para ambiente educacional

### Typography System
- **Font**: Inter - fonte moderna, limpa e altamente legível
- **Typographic Hierarchy**: 
  - H1: 24px, bold - títulos principais
  - H2: 20px, semibold - subtítulos
  - Body: 14px, regular - texto padrão
  - Small: 12px, regular - textos auxiliares

### UI Elements & Component Selection
- **Cards**: Para organizar informações e funcionalidades
- **Forms**: Campos limpos com labels claros
- **Buttons**: Estilo moderno com estados bem definidos
- **Icons**: Phosphor Icons para consistência visual
- **Tables/Lists**: Para exibir dados de forma organizada
- **Dialogs**: Para ações que precisam de confirmação

### Layout & Navigation
- **Sidebar**: Navegação lateral fixa com logo e menu
- **Responsive**: Adaptação para mobile com menu colapsável
- **Grid System**: Layout organizado em cards e colunas
- **Spacing**: Espaçamento generoso para clareza visual

## Technical Implementation

### Stack
- **Frontend**: React + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **State**: useKV hook para persistência
- **Icons**: Phosphor Icons React
- **Notifications**: Sonner toasts

### Data Structure
- Turmas, Professores, Alunos, Atividades, Chamadas
- Relacionamentos claros entre entidades
- Persistência via hooks do Spark

### Security & Permissions
- Controle de acesso baseado em roles
- ADM tem acesso total
- PROFESSOR tem acesso limitado às suas turmas

## Current Status
Sistema restaurado para estado profissional e estável com:
- Interface limpa e organizada
- Funcionalidades principais implementadas
- Código limpo e bem estruturado
- Tema visual profissional
- Componentes reutilizáveis
- Error boundaries para estabilidade

O sistema está pronto para uso em ambiente educacional com foco na simplicidade e confiabilidade.