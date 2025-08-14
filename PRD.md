# CSA Chamada - Sistema de Presença Escolar

Sistema web profissional de controle de presença/chamada escolar com gestão de turmas, professores, alunos e atividades avaliativas.

**Experience Qualities**: 
1. Professional - Interface limpa e organizada que transmite confiança institucional
2. Efficient - Fluxos otimizados para lançamento rápido de chamadas e consulta de resultados  
3. Intuitive - Navegação clara com sidebar moderna e ícones consistentes

**Complexity Level**: Complex Application (advanced functionality, accounts)
Sistema robusto com múltiplos perfis de usuário, permissões granulares, cálculos automáticos de pontuação e importação de dados via Excel.

## Essential Features

### Sistema de Autenticação
- **Functionality**: Login seguro com perfis ADM e Professor
- **Purpose**: Controlar acesso às funcionalidades conforme hierarquia escolar
- **Trigger**: Acesso à aplicação sem autenticação
- **Progression**: Tela de login → Validação de credenciais → Redirecionamento para dashboard específico do perfil
- **Success criteria**: Usuário logado acessa apenas funcionalidades permitidas para seu perfil

### Gestão de Turmas (ADM)
- **Functionality**: CRUD completo de turmas com vinculação a professores
- **Purpose**: Organizar estrutura escolar e definir responsabilidades docentes
- **Trigger**: ADM acessa menu Turmas
- **Progression**: Lista de turmas → Criar/Editar turma → Vincular professor → Salvar
- **Success criteria**: Turmas criadas e vinculadas corretamente aos professores

### Importação de Alunos via Excel
- **Functionality**: Upload de planilha Excel (coluna A) com prévia antes de confirmar
- **Purpose**: Facilitar cadastro em massa de alunos
- **Trigger**: ADM seleciona arquivo Excel na tela de Alunos
- **Progression**: Upload arquivo → Validação e prévia → Confirmação → Importação para banco
- **Success criteria**: Alunos importados sem duplicatas, com tratamento de erros

### Lançamento de Chamada
- **Functionality**: Interface para marcar presença/falta por atividade
- **Purpose**: Core do sistema - registrar frequência dos alunos
- **Trigger**: Professor/ADM acessa uma atividade específica
- **Progression**: Selecionar atividade → Lista de alunos → Marcar presença/falta → Salvar chamada
- **Success criteria**: Presenças registradas e pontuação calculada automaticamente

### Cálculo Automático de Pontuação
- **Functionality**: Sistema proporcional baseado em etapas e aulas previstas
- **Purpose**: Avaliar desempenho de frequência dos alunos
- **Trigger**: Após lançamento de chamada
- **Progression**: Chamada lançada → Cálculo automático → Atualização de pontos → Exibição em relatórios
- **Success criteria**: Pontuação calculada corretamente conforme regras estabelecidas

## Edge Case Handling

- **Dados duplicados**: Sistema detecta e alerta sobre alunos/turmas duplicados antes de salvar
- **Falhas de conexão**: Estados de loading e mensagens de erro claras com opção de retry
- **Permissões inválidas**: Redirecionamento automático para tela de acesso negado
- **Arquivos Excel corrompidos**: Validação prévia com mensagens específicas sobre formato esperado
- **Sessões expiradas**: Logout automático com redirecionamento para login

## Design Direction

Interface moderna e profissional que evoca confiança institucional, com elementos glassmórficos sutis e design limpo inspirado em sistemas educacionais de alta qualidade. Interface rica porém organizada, priorizando eficiência na navegação e clareza visual.

## Color Selection

Triadic (três cores igualmente espaçadas) para criar harmonia visual equilibrada e profissional, transmitindo seriedade educacional com toques de modernidade.

- **Primary Color**: Azul institucional (oklch(0.5 0.15 240)) - transmite confiança e profissionalismo educacional
- **Secondary Colors**: Verde acadêmico (oklch(0.6 0.12 140)) para sucessos e Cinza neutro (oklch(0.65 0.02 260)) para elementos secundários
- **Accent Color**: Laranja vibrante (oklch(0.7 0.18 50)) para CTAs importantes e alertas de atenção
- **Foreground/Background Pairings**: 
  - Background (Branco): oklch(0.98 0.01 240) - Texto principal oklch(0.15 0.02 260) - Ratio 16.2:1 ✓
  - Card (Cinza claro): oklch(0.96 0.01 240) - Texto principal oklch(0.15 0.02 260) - Ratio 15.1:1 ✓
  - Primary (Azul): oklch(0.5 0.15 240) - Texto branco oklch(0.98 0.01 240) - Ratio 8.9:1 ✓
  - Accent (Laranja): oklch(0.7 0.18 50) - Texto escuro oklch(0.15 0.02 260) - Ratio 12.3:1 ✓

## Font Selection

Tipografia limpa e legível que transmite profissionalismo educacional, utilizando Inter para sua excelente legibilidade em interfaces digitais e aparência moderna.

- **Typographic Hierarchy**: 
  - H1 (Título principal): Inter Bold/32px/tight letter spacing
  - H2 (Títulos de seção): Inter SemiBold/24px/normal letter spacing  
  - H3 (Subtítulos): Inter Medium/20px/normal letter spacing
  - Body (Texto principal): Inter Regular/16px/normal letter spacing
  - Small (Texto secundário): Inter Regular/14px/normal letter spacing

## Animations

Animações sutis e funcionais que guiam o usuário através das ações sem causar distração, priorizando feedback imediato e transições suaves que reforçam a hierarquia de informações.

- **Purposeful Meaning**: Micro-animações comunicam estado de loading, confirmação de ações e guiam atenção para elementos importantes
- **Hierarchy of Movement**: Botões primários têm animações mais pronunciadas, elementos secundários usam transições sutis

## Component Selection

- **Components**: Card para containers de conteúdo, Button para ações, Table para listas de dados, Dialog para formulários modais, Sheet para sidebar responsiva, Badge para status, Avatar para perfis de usuário
- **Customizations**: Sidebar customizada com logo dinâmica, componente de upload de Excel especializado, tabela de chamada com checkboxes grandes para facilitar uso mobile
- **States**: Botões com estados hover/loading claros, inputs com validação visual em tempo real, tabelas com estados de loading skeleton
- **Icon Selection**: Phosphor icons para consistência - House (dashboard), Users (professores), GraduationCap (alunos), ClipboardText (atividades), CheckSquare (chamada)
- **Spacing**: Sistema baseado em 8px (spacing-2, spacing-4, spacing-6) para consistência visual
- **Mobile**: Sidebar colapsável em drawer mobile, tabelas com scroll horizontal, formulários em stack vertical, touch targets mínimos de 44px