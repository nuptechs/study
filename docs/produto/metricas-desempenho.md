# Mapeamento de Métricas de Desempenho — NuP-Study

> Camada única de indicadores que o aluno vê em **todos** os modos de prática — Questões de banca · Quiz · Quiz colaborativo · Flashcards — para entender onde está e decidir o que praticar.
>
> **Escopo:** desenho de produto da experiência de desempenho (a "Onda 9 — Experiência" do Pilar D). Ancorado no que já existe no `nup-study` (verificado em código); aponta o que reaproveitar, unificar e construir. Não cria 2ª fonte de verdade.

---

## 0. Veredito

A inteligência de desempenho **já existe no motor**, mas está **espalhada em telas desconexas**, sem rosto único — e com **lacunas de captura** que precisam ser fechadas antes de o número ser confiável. O pedido do PO é a camada que falta: ver, entender e agir sobre os índices, de forma sutil dentro de cada modo e consolidada num lugar só.

| Dimensão | O que já existe | O que falta |
|---|---|---|
| Captura de acerto/erro | Resolver Questões, banca compartilhada, colaborativo e flashcards gravam | **Quiz solo não persiste**; tela "Banco de Questões" grava só no aparelho |
| Evento unificado | `learning_events` já carrega aluno+acerto+assunto+conceito+data juntos | Passar a ler tudo por ele, de forma consistente |
| Índice de domínio | `userConceptMastery` (fonte única; BKT já existe atrás de flag) | Agregar para **matéria/assunto** e mostrar com confiança honesta |
| Por matéria/assunto | 2 taxonomias (banca canônica + conceitos do aluno) | **Ponte** entre elas para um índice único por assunto |
| Por data | Timestamps em todas as tentativas e eventos | Linha do tempo elegante e comparável entre modos |
| Escolher o que praticar | `StudyBrainService`, weakness-map, SRS de erradas | Entrada única "praticar por índice" com presets de 1 toque |
| Visualização | `/analytics`, `/my-errors`, `/review`, `/weakness-map`, `/journey`, `/goals` | Indicador **in-context** por modo + painel consolidado |

**Resumo:** ~70% é reaproveitar/unificar; ~30% é construir (fechar as lacunas de captura, o indicador sutil, o painel único e o filtro por índice).

---

## 1. Princípios

| Princípio | Na prática |
|---|---|
| Um número por vez | Cada tela tem 1 indicador principal; o resto a um toque. |
| Sutil, não intrusivo | A métrica acompanha o estudo (anel discreto no topo), nunca disputa com a questão. |
| Número honesto | Domínio por BKT + sinal de chute — "1 de 1" nunca vira verde. |
| Da métrica para a ação | Todo indicador leva a "praticar isto agora". |
| Mesma linguagem em todo lugar | Cores, nomes e ícones idênticos nos 4 modos. |
| Uma fonte de verdade | Domínio sempre de `userConceptMastery`; o resto são vistas derivadas. |

---

## 2. O evento único — de onde vêm "resolvidas / certas / erradas"

Cada resposta deveria gerar registro. Hoje a captura é desigual por modo. O `learning_events` é — por verificação de código — o **único** evento cru que já carrega aluno + acerto + assunto + conceito + data juntos: é a base natural da leitura unificada.

```
 Banca        Quiz solo     Quiz colab.    Flashcards
(Resolver)      (web)                         
   │             ╎ ⚠️          │               │
   ▼             ╎            ▼               ▼
question_     (efêmero —    quiz_          flashcard_
attempts      não grava)    responses      reviews
   │                           │               │
   └──────────────┬──── learning_events ───────┘   ← ler tudo por aqui
                  ▼
        userConceptMastery (domínio)  +  por matéria / assunto / data
```

| Modo | Onde grava o resultado hoje | Sinal rico disponível |
|---|---|---|
| Banca — Resolver Questões | `question_attempts` + evento (persiste) | gabarito oficial; tempo; justificativa |
| Banca — tela "Banco de Questões" | ⚠️ só no aparelho (`localStorage`) | não entra no índice |
| Quiz solo (web) | ⚠️ **não persiste** (só atualiza o perfil) | contagem efêmera |
| Quiz mobile / colaborativo | `question_attempts` + `quiz_responses` + evento | acerto/erro; conceito; tipo de erro |
| Flashcards | `flashcard_reviews` (SM-2 / FSRS) | qualidade 0–5; intervalo; lapsos |

> **Lacunas a fechar antes de confiar nos números:**
> 1. **Quiz solo não é gravado** — rodadas não contam no histórico. É um dos 4 modos do pedido; precisa persistir.
> 2. **"Banco de Questões" guarda respostas só no aparelho** — não entra no índice.
> 3. **`question_attempts` não tem assunto direto** — o assunto vem por JOIN (questão→conceito); por isso a leitura unificada deve se apoiar em `learning_events`.
> 4. O colaborativo **detecta o tipo de erro conceitual** mas não o leva ao domínio (silo) — ligar enriquece o índice, não só a contagem.

---

## 3. As duas taxonomias e a ponte (o coração do "por matéria/assunto")

Existem **dois mundos de assunto**. Um índice por matéria/assunto fiel precisa reconciliá-los.

```
┌─────────────────────────────┐        ponte         ┌─────────────────────────────┐
│  Taxonomia CANÔNICA (banca)  │  editalConceptId →   │  Conceitos do ALUNO (edital) │
│  matéria→assunto→subassunto  │ ◀───(link solto)───▶ │  concept (atômico→matéria)   │
│  + apelidos por banca        │                      │  + userConceptMastery        │
│  usada por: Questões de banca│                      │  usada por: quiz, flashcards,│
│                              │                      │  trilha adaptativa           │
└─────────────────────────────┘                      └─────────────────────────────┘
```

| | Taxonomia canônica (ADR-025) | Conceitos do aluno (Pilar D) |
|---|---|---|
| Escopo | Global (banco de questões) | Por aluno (meta/edital) |
| Nó | `taxonomy_concepts` | `concepts` |
| Índice | contagem/acerto por assunto da banca | `userConceptMastery` (domínio) |
| Estado | em implantação (flag, hoje ~fisco) | vivo |

**Regra de agregação por matéria/assunto:**
- Banca → sobe pela árvore canônica (assunto → matéria), via `question_concepts`.
- Quiz/flashcards/adaptativo → sobe pelo grafo de conceitos (`concept.hierarchyLevel` → `subject`).
- Visão unificada → usa a ponte `editalConceptId` (+ `conceptTaxonomyLinks`/`subjectTaxonomyLinks`); onde a ponte não existir, mostra separado e sinaliza (nunca inventa correspondência).

> Nota de dado: `subjectKnowledge` e `assessmentResults` referenciam a matéria por **nome** (sem FK). A visão unificada deve chavear por `subjects.id`/`concept`, não por string.

---

## 4. Os índices — o que medimos e de onde vem

| Índice | O que é | Fonte / estado |
|---|---|---|
| Resolvidas | Volume respondido | contagem de tentativas (todos os modos capturados) |
| Acertos / Erros / Em branco | Base de tudo | resultado da tentativa |
| Taxa de acerto | `acertos ÷ (resolvidas − em branco)` | derivável — exibição principal |
| **Domínio (0–100)** | `P(domina)` por **BKT**, não média | `userConceptMastery.masteryScore`; BKT já existe atrás da flag `MASTERY_ALGORITHM=bkt` (padrão ainda = média ingênua) |
| Confiança do índice | Quão calibrado está (volume/convergência) | `userConceptMastery.confidenceScore` |
| Sinal de chute | `correct_guess` não vira verde | `conceptQuestionAttempts.result` (3 estados; hoje subusado) |
| Retenção | Acerto quando o item **volta** | `flashcard_reviews` + SM-2/FSRS |
| Esquecimento (decaimento) | Era alto, parado, lapsos subindo | `userConceptMastery.decayFactor` + `nextReviewAt` |
| Cobertura | % de assuntos do edital tocados | `coverage_analysis` / progresso objetivo |
| Tendência | Está subindo ou caindo | série temporal de `learning_events` |
| Hábito / consistência | Dias ativos, streak | `/analytics` (já calcula streak) |
| Prontidão por matéria | Σ (domínio × peso do assunto) | derivável de `userConceptMastery` — **a construir na UI** |

**Número honesto (regra de exibição):** abaixo de ~10 respostas no recorte, o índice aparece como "ainda calibrando" (confiança baixa). Chute e erro de alta convicção ajustam o domínio — não só a contagem. Os **6 sinais metacognitivos** já calculados (excesso/falta de confiança, pressa, raciocínio falho, erro difícil, acerto custoso) refinam essa leitura.

---

## 5. Estado de cada assunto — da métrica para a decisão

Todo assunto recebe **um** estado. É o que transforma número em ação, reusando os limiares que o motor e a UI já definem.

| Estado | Como chega aqui | Cor | Sugestão ao aluno |
|---|---|---|---|
| 🟢 Dominado | domínio alto + convergente (pK ≥ 0,95) | Verde | Manter com revisão espaçada |
| 🔵 Pronto / em evolução | pré-requisitos verdes (pK ≥ 0,6), subindo | Azul | Avançar — está funcionando |
| 🟡 Atenção | oscila ou confiança média | Âmbar | Reforçar |
| 🔴 Frágil | domínio baixo / erro de convicção | Vermelho | **Prioridade** |
| ⚪ Não explorado | sem volume suficiente | Cinza | Diagnóstico inicial |
| 🟣 Esquecendo | decaimento + lapsos; venceu revisão | Roxo | Revisar **agora** |

> Reusa o padrão de cor já existente (`domainColor`: ≥70 verde · ≥50 amarelo · < 50 vermelho) e os limiares do motor (pK ≥ 0,6 libera; ≥ 0,95 domina). Verde/amarelo/vermelho continuam iguais; azul/cinza/roxo cobrem evolução, vazio e esquecimento.

```
            domínio / confiança  →  alto
          ┌───────────────────────────────┐
  recente │  Atenção 🟡   │   Dominado 🟢  │
          ├───────────────────────────────┤
  antigo  │  Frágil 🔴    │  Esquecendo 🟣 │
          └───────────────────────────────┘
        baixo ← desempenho →  alto
   (⚪ Não explorado = sem dados, fora do mapa)
```

---

## 6. Onde e como aparece em cada modo (sutil — a parte a construir)

Mesma gramática visual, adaptada ao contexto. Este é o principal **gap de experiência**.

| Modo | Indicador inline (durante) | Ao final |
|---|---|---|
| Banca | Anel discreto no topo: % do assunto + tendência | Acertos/erros, índice por banca e por assunto tocado |
| Quiz | Contador leve da rodada + micro-barra do assunto | Evolução do índice + o que destravou/caiu |
| Quiz colaborativo | Seu índice ao lado da **média do grupo** (sem ranking agressivo) | Onde está acima/abaixo do grupo, por assunto |
| Flashcards | Cartões no prazo + mini taxa de retenção | Retenção da sessão + próximos vencimentos |

### Anatomia do indicador inline

```
┌─────────────────────────────┐
│  ◠ 78%  ▲        Controle    │   ◠ anel de domínio (preenche = confiança)
│  de Constitucionalidade      │   78% taxa de acerto · ▲ tendência
│  ·········                   │   ·· pontos de confiança (volume)
└─────────────────────────────┘   toque → painel detalhado
```

Divulgação progressiva: glance → toque abre o painel → painel leva ao filtro de prática.

---

## 7. "Meu Desempenho" — o painel consolidado

Uma tela única que **soma o que hoje está espalhado** em `/analytics` (progresso, evolução, horas, streak), `/weakness-map` (árvore de fraquezas), `/my-errors` (banco de erros), `/review` (maestria + curva de esquecimento) e `/goals` (progresso real), do geral ao específico — sem recalcular, reusando os serviços.

```
┌───────────────────────────────────────────────┐
│  Índice geral      72%   ▲ +4 na semana        │  ← 1 número herói
│  312 resolvidas · 224 ✓ · 76 ✗ · 12 em branco  │
├───────────────────────────────────────────────┤
│  Evolução (30 dias)        ╭─╮  ╭──╮            │  ← tendência
│                        ╭──╯ ╰──╯               │
├───────────────────────────────────────────────┤
│  Por matéria            índice   estado         │  ← ordenável; toque abre assuntos
│  Direito Constitucional   81%     🟢            │
│  Direito Administrativo   58%     🔴            │
│  Português                —       ⚪            │
├───────────────────────────────────────────────┤
│  Precisam de você                               │  ← atalhos de ação
│  🔴 3 frágeis   🟣 2 esquecendo   ⚪ 5 novos    │
└───────────────────────────────────────────────┘
```

Recortes no topo: **Matéria · Assunto · Banca · Modo · Período**.

---

## 8. Filtro inteligente — "Praticar por índice"

Destino de toda métrica. Reusa o cérebro (`StudyBrainService`), o mapa de fraquezas e o SRS de erradas, embrulhados em presets de 1 toque.

| Preset | O que monta | Reusa |
|---|---|---|
| 🔴 Atacar pontos fracos | Assuntos frágeis, do pior índice confiável | `WeaknessMapService` |
| 🟣 Revisar antes de esquecer | "Esquecendo" + itens vencidos | `WrongQuestionSRSService` / decaimento |
| ⚪ Explorar o que falta | Assuntos não explorados (fecha cobertura) | cobertura / `coverage_analysis` |
| 🎯 Simular a banca X | Só da banca-alvo, equilibrando fracos | taxonomia canônica + predictive-exam |
| ⚖️ Prática equilibrada | Mix: 50% frágil, 30% atenção, 20% manutenção | `StudyBrainService` |

```
Preset ─▶ app monta a lista ─▶ abre direto no modo (banca/quiz/flash)
          (a métrica vira a sessão de estudo)
```

Filtros manuais combináveis: matéria · assunto · banca · estado · dificuldade · período · modo.

---

## 9. Mapa de ação — reaproveitar / unificar / construir

| Item | Veredito | Observação |
|---|---|---|
| `userConceptMastery` como índice | **MANTER** | Fonte única de domínio |
| BKT (`MASTERY_ALGORITHM=bkt`) | **LIGAR** por estrato | Mata o falso-verde por chute |
| Captura do **quiz solo** e da tela "Banco de Questões" | **CONSTRUIR** | Sem isso, 2 dos 4 modos não entram no índice |
| Leitura unificada via `learning_events` | **UNIFICAR** | Não mexer na escrita de cada modo |
| Sensor de erro conceitual (colaborativo) | **LIGAR** ao mastery | Hoje silo; enriquece o índice do assunto |
| Ponte banca ↔ conceito do aluno (`editalConceptId`) | **CONSUMIR** | Índice único por matéria/assunto |
| Telas de analytics/erros/revisão/fraquezas | **CONSOLIDAR** em "Meu Desempenho" | Reusar `WeaknessMapService`, `ErrorBankService`, `KnowledgeMapService`, `UnifiedStudentStateService` |
| Indicador inline por modo | **CONSTRUIR** | Principal gap de experiência |
| Filtro "praticar por índice" | **CONSTRUIR** sobre `StudyBrainService` | Presets de 1 toque |

---

## 10. Decisões em aberto (para o PO)

| # | Decisão | Impacto |
|---|---|---|
| 1 | Granularidade: parar em **assunto** ou descer a **tópico/subassunto**? | Profundidade do índice e esforço de UI |
| 2 | Comparação com o grupo no colaborativo: **sempre visível** ou opcional? | Pressão vs. motivação |
| 3 | Flashcards: usar os níveis de recall (SM-2/FSRS) ou certo/errado no índice? | Riqueza da retenção |
| 4 | "Meu Desempenho" é **tela nova** ou evolução de `/analytics`? | Caminho de implementação |
| 5 | Índice unificado espera a taxonomia canônica fechar por matéria, ou já mostramos banca e conceito **lado a lado**? | Antecipar valor vs. esperar rigor |
| 6 | Persistir o **quiz solo** reusando `question_attempts` (recomendado) ou tabela própria? | Esforço vs. consistência do histórico |
