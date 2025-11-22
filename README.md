# 📚 NuP-Study - Plataforma de Estudos Adaptativa com IA

> **Sistema inteligente de aprendizado personalizado que adapta conteúdo ao perfil do aluno**

## 🎯 O Que É

NuP-Study é uma plataforma de gestão de estudos com IA que personaliza o aprendizado através de:

- 🧠 **Perfil de Aprendizado** - Identifica dificuldades, estilo e objetivos
- 🤖 **AI Professor** - Assistente de IA conversacional com voz
- 📝 **Flashcards Inteligentes** - Gerados automaticamente com IA
- 📚 **Base de Conhecimento** - Upload e busca semântica em materiais
- 🗺️ **Mapas Mentais** - Visualização interativa de conteúdo
- 📊 **Acompanhamento** - Métricas e evolução do aprendizado

## 🚀 Quick Start

```bash
# Instalar dependências
npm install

# Configurar banco de dados
npm run db:push

# Rodar em desenvolvimento
npm run dev
```

Acesse: `http://localhost:5000`

## 🏗️ Arquitetura

### Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Express.js + TypeScript (ESM)
- **Database**: PostgreSQL (Drizzle ORM)
- **AI**: OpenAI GPT-4, Gemini, Deepgram
- **Vector DB**: Pinecone (RAG)
- **Auth**: Replit Auth (OAuth)

### Estrutura
```
├── client/          # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── features/
├── server/          # Express backend
│   ├── routes/
│   ├── services/
│   └── index.ts
├── shared/          # Tipos compartilhados
│   └── schema.ts
└── docs/            # Documentação técnica
```

## ✨ Funcionalidades Principais

### 1. Perfil de Estudante AI-Powered
- Análise de dificuldades de aprendizado (TDAH, dislexia, etc)
- Identificação de estilo de aprendizado
- Objetivos e prazos de estudo
- Atualização automática via conversas com IA

### 2. Professor IA (Realtime Voice)
- Conversação por voz com latência <500ms
- OpenAI Realtime API
- Acesso ao contexto do aluno em tempo real
- Pedagogia adaptativa

### 3. Sistema RAG (Retrieval-Augmented Generation)
- Busca híbrida (BM25 + Pinecone)
- Zero-hallucination (cita fontes ou diz "não sei")
- Reranking com GPT-4o-mini
- Processamento de PDF, DOCX, imagens (OCR)

### 4. Mapas Mentais Interativos
- Geração automática com IA
- Estilo SimpleMind Professional
- Exportação SVG/PNG
- Customização visual completa

### 5. Flashcards Adaptativos
- Geração automática de questões
- Cache determinístico (70-90% redução de API calls)
- Validação semântica pré-geração
- Categorização inteligente por matéria

## 🔧 Desenvolvimento

### Comandos Úteis
```bash
npm run dev          # Servidor dev (porta 5000)
npm run build        # Build para produção
npm run start        # Rodar produção
npm run db:push      # Sincronizar schema do banco
npm run check        # Type checking
```

### Variáveis de Ambiente
```env
DATABASE_URL=          # PostgreSQL connection string
GEMINI_API_KEY=        # Google Gemini API
OPENAI_API_KEY=        # OpenAI API
DEEPGRAM_API_KEY=      # Deepgram Voice API
PINECONE_API_KEY=      # Pinecone Vector DB
```

## 📖 Documentação

- [Arquitetura do Sistema](./docs/ARQUITETURA.md)
- [Integrações](./docs/INTEGRACOES_APLICACAO.md)
- [Diagramas Detalhados](./docs/DIAGRAMAS_DETALHADOS.md)
- [Sistema de Erros](./docs/README-ErrorSystem.md)

## 🎨 Design

- **UI Library**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts
- **Mind Maps**: React Flow
- **Tables**: AG Grid

## 🔐 Segurança

- Autenticação via Replit OAuth (OpenID Connect)
- Sessões seguras (HttpOnly cookies)
- Middleware de autorização por rota
- Sistema de admin com controle de acesso

## 📊 Performance

- Cache determinístico de gerações AI (SHA-256)
- Chunking inteligente de documentos
- Lazy loading de componentes
- Otimização de bundle com Vite

---

**Desenvolvido com ❤️ usando TypeScript, React e AI**