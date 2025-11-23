/**
 * Quiz - Minimalist Professional Assessment
 * Theme-adaptive design (blue, green, purple, orange)
 */

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import UnifiedShell from "@/components/layout/unified-shell";
import ModernPageHeader from "@/components/ui/modern-page-header";
import ModernEmptyState from "@/components/ui/modern-empty-state";
import { EmptySelectState } from "@/components/ui/empty-select-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Brain,
  Check,
  X,
  Clock,
  Trophy,
  Play,
  RotateCcw,
  Target,
  Home
} from "lucide-react";
import type { Subject } from "@shared/schema";
import type { BreadcrumbItem } from "@/components/ui/page-header";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
}

interface QuizState {
  questions: QuizQuestion[];
  currentIndex: number;
  answers: (number | null)[];
  score: number;
  timeRemaining: number;
  isCompleted: boolean;
  startTime: Date;
}

export default function QuizPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [subjectId, setSubjectId] = useState("");
  const [difficulty, setDifficulty] = useState<"mixed" | "easy" | "medium" | "hard">("mixed");
  const [questionCount, setQuestionCount] = useState(10);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
  });

  const generateQuizMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, difficulty, questionCount }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate quiz");
      }
      return response.json();
    },
    onSuccess: (questions: QuizQuestion[]) => {
      setQuizState({
        questions,
        currentIndex: 0,
        answers: new Array(questions.length).fill(null),
        score: 0,
        timeRemaining: 900,
        isCompleted: false,
        startTime: new Date(),
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Erro ao gerar quiz", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const saveResultMutation = useMutation({
    mutationFn: async (result: any) => {
      const response = await fetch("/api/quiz/result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      if (!response.ok) throw new Error("Failed to save result");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({ title: "Quiz concluído e salvo!" });
    },
  });

  // Timer
  useEffect(() => {
    if (!quizState || quizState.isCompleted) return;

    const timer = setInterval(() => {
      setQuizState(prev => {
        if (!prev || prev.timeRemaining <= 1) {
          handleFinishQuiz();
          return prev;
        }
        return { ...prev, timeRemaining: prev.timeRemaining - 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizState?.isCompleted]);

  const startQuiz = () => {
    if (!subjectId) {
      toast({ title: "Selecione uma matéria", variant: "destructive" });
      return;
    }
    generateQuizMutation.mutate();
  };

  const submitAnswer = () => {
    if (!quizState || selectedAnswer === null) return;

    const currentQ = quizState.questions[quizState.currentIndex];
    const isCorrect = selectedAnswer === currentQ.correctAnswer;
    
    const newAnswers = [...quizState.answers];
    newAnswers[quizState.currentIndex] = selectedAnswer;
    
    setQuizState(prev => ({
      ...prev!,
      answers: newAnswers,
      score: isCorrect ? prev!.score + 10 : prev!.score,
    }));

    setShowExplanation(true);
  };

  const nextQuestion = () => {
    setSelectedAnswer(null);
    setShowExplanation(false);

    if (quizState!.currentIndex < quizState!.questions.length - 1) {
      setQuizState(prev => ({ ...prev!, currentIndex: prev!.currentIndex + 1 }));
    } else {
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = () => {
    if (!quizState) return;

    setQuizState(prev => ({ ...prev!, isCompleted: true }));

    const correctAnswers = quizState.answers.filter((answer, index) => 
      answer === quizState.questions[index].correctAnswer
    ).length;

    saveResultMutation.mutate({
      subjectId,
      totalQuestions: quizState.questions.length,
      correctAnswers,
      score: quizState.score,
      difficulty,
    });
  };

  const resetQuiz = () => {
    setQuizState(null);
    setSelectedAnswer(null);
    setShowExplanation(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQ = quizState?.questions[quizState.currentIndex];
  const progress = quizState ? ((quizState.currentIndex + 1) / quizState.questions.length) * 100 : 0;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Início", href: "/", icon: <Home className="h-4 w-4" /> },
    { label: "Quiz", icon: <Brain className="h-4 w-4" /> }
  ];

  return (
    <UnifiedShell breadcrumbs={breadcrumbs}>
      <div className="max-w-3xl mx-auto p-6 space-y-8">
        <ModernPageHeader
          title="Quiz Interativo"
          description="Teste seus conhecimentos com questões adaptativas"
          icon={Brain}
        />

        {!quizState ? (
          // Configuration Screen
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">Configurar Quiz</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="subject" className="text-sm font-medium">Matéria *</Label>
                <Select value={subjectId} onValueChange={setSubjectId} disabled={subjects.length === 0}>
                  <SelectTrigger data-testid="select-quiz-subject" className="h-11">
                    <SelectValue placeholder={subjects.length === 0 ? "Nenhuma matéria cadastrada" : "Escolha uma matéria..."} />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.length === 0 ? (
                      <EmptySelectState 
                        message="Nenhuma matéria encontrada"
                        helpText="Adicione matérias na Biblioteca primeiro"
                      />
                    ) : (
                      subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="difficulty" className="text-sm font-medium">Dificuldade</Label>
                  <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
                    <SelectTrigger data-testid="select-quiz-difficulty" className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">Mista</SelectItem>
                      <SelectItem value="easy">Fácil</SelectItem>
                      <SelectItem value="medium">Médio</SelectItem>
                      <SelectItem value="hard">Difícil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="count" className="text-sm font-medium">Questões</Label>
                  <Select value={questionCount.toString()} onValueChange={(v) => setQuestionCount(parseInt(v))}>
                    <SelectTrigger data-testid="select-quiz-count" className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 questões</SelectItem>
                      <SelectItem value="10">10 questões</SelectItem>
                      <SelectItem value="15">15 questões</SelectItem>
                      <SelectItem value="20">20 questões</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button 
                className="w-full h-11"
                onClick={startQuiz}
                disabled={!subjectId || generateQuizMutation.isPending}
                data-testid="button-start-quiz"
              >
                <Play className="h-4 w-4 mr-2" />
                {generateQuizMutation.isPending ? 'Gerando...' : 'Iniciar Quiz'}
              </Button>
            </CardContent>
          </Card>
        ) : quizState.isCompleted ? (
          // Results Screen - Minimalist
          <Card className="shadow-sm">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                <Trophy className="h-10 w-10 text-primary" />
              </div>
              <CardTitle className="text-2xl font-semibold">Quiz Concluído</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="grid grid-cols-3 gap-6 text-center">
                <div className="space-y-2">
                  <p className="text-4xl font-bold text-primary" data-testid="result-score">
                    {Math.round((quizState.answers.filter((a, i) => a === quizState.questions[i].correctAnswer).length / quizState.questions.length) * 100)}%
                  </p>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Acertos</p>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-bold" data-testid="result-questions">
                    {quizState.answers.filter((a, i) => a === quizState.questions[i].correctAnswer).length}/{quizState.questions.length}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Questões</p>
                </div>
                <div className="space-y-2">
                  <p className="text-4xl font-bold" data-testid="result-points">{quizState.score}</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Pontos</p>
                </div>
              </div>

              <Separator />

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 h-11" onClick={resetQuiz} data-testid="button-new-quiz">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Novo Quiz
                </Button>
                <Button className="flex-1 h-11" onClick={() => window.location.href = '/analytics'} data-testid="button-view-analytics">
                  <Target className="h-4 w-4 mr-2" />
                  Ver Analytics
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          // Quiz Screen - Minimalist
          <div className="space-y-6">
            {/* Minimal Progress Bar - Fixed top */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground font-medium">
                  Questão {quizState.currentIndex + 1} de {quizState.questions.length}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(quizState.timeRemaining)}
                  </span>
                  <span className="font-medium text-primary">
                    {quizState.score} pts
                  </span>
                </div>
              </div>
              <Progress value={progress} className="h-1" />
            </div>

            {/* Question Card - Clean & Spacious */}
            <Card className="shadow-sm border-muted/40">
              <CardHeader className="pb-6">
                <div className="flex items-start justify-between gap-6">
                  <CardTitle className="text-xl font-semibold leading-relaxed flex-1">
                    {currentQ?.question}
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-medium shrink-0">
                    {currentQ?.difficulty === 'easy' ? 'Fácil' :
                     currentQ?.difficulty === 'medium' ? 'Médio' : 'Difícil'}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Options - Minimal borders, subtle hover */}
                <RadioGroup 
                  value={selectedAnswer?.toString()} 
                  onValueChange={(v) => setSelectedAnswer(parseInt(v))}
                  className="space-y-3"
                >
                  {currentQ?.options.map((option, index) => {
                    const isCorrect = index === currentQ.correctAnswer;
                    const isSelected = selectedAnswer === index;
                    const showFeedback = showExplanation;
                    
                    return (
                      <div 
                        key={index} 
                        className={`
                          flex items-center gap-4 p-5 rounded-lg border transition-all
                          ${showFeedback && isCorrect ? 'border-primary/40 bg-primary/5' : ''}
                          ${showFeedback && isSelected && !isCorrect ? 'border-muted-foreground/30 bg-muted/20' : ''}
                          ${!showFeedback ? 'hover:bg-muted/30 hover:border-muted-foreground/30 cursor-pointer' : ''}
                        `}
                      >
                        <RadioGroupItem 
                          value={index.toString()} 
                          id={`option-${index}`} 
                          disabled={showExplanation}
                          className="shrink-0"
                        />
                        <Label 
                          htmlFor={`option-${index}`} 
                          className="flex-1 cursor-pointer text-base leading-relaxed"
                        >
                          {option}
                        </Label>
                        {showFeedback && isCorrect && (
                          <Check className="h-5 w-5 text-primary shrink-0" />
                        )}
                        {showFeedback && isSelected && !isCorrect && (
                          <X className="h-5 w-5 text-muted-foreground shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </RadioGroup>

                {/* Explanation - Minimal, left border accent */}
                {showExplanation && (
                  <div className="mt-6 p-5 rounded-lg bg-muted/30 border-l-2 border-primary">
                    <p className="text-sm font-medium mb-2">Explicação</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {currentQ?.explanation}
                    </p>
                  </div>
                )}

                {/* Action Button */}
                <div className="flex justify-end pt-4">
                  {!showExplanation ? (
                    <Button 
                      onClick={submitAnswer}
                      disabled={selectedAnswer === null}
                      data-testid="button-submit-answer"
                      className="h-11 px-8"
                    >
                      Confirmar Resposta
                    </Button>
                  ) : (
                    <Button 
                      onClick={nextQuestion} 
                      data-testid="button-next-question"
                      className="h-11 px-8"
                    >
                      {quizState.currentIndex < quizState.questions.length - 1 ? 'Próxima Questão' : 'Finalizar'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </UnifiedShell>
  );
}
