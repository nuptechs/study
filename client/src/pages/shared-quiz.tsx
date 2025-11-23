import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Trophy, Users, MessageCircle, Clock, CheckCircle, XCircle, Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import type { QuizSession, SessionParticipant, SharedQuizResponse, QuizComment } from "@shared/schema";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  difficulty: string;
}

interface QuizSessionWithQuestions extends QuizSession {
  questions: QuizQuestion[];
}

export default function SharedQuizPage() {
  const [, params] = useRoute("/quiz/:code");
  const code = params?.code?.toUpperCase() || "";
  
  // State
  const [participantName, setParticipantName] = useState("");
  const [participant, setParticipant] = useState<SessionParticipant | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [showResult, setShowResult] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [newComment, setNewComment] = useState("");
  const [showComments, setShowComments] = useState(false);
  
  // Fetch quiz session
  const { data: session, isLoading: sessionLoading } = useQuery<QuizSessionWithQuestions>({
    queryKey: [`/api/quiz-sessions/code/${code}`],
    enabled: !!code,
  });
  
  // Fetch leaderboard
  const { data: leaderboard = [] } = useQuery<SessionParticipant[]>({
    queryKey: [`/api/quiz-sessions/${session?.id}/leaderboard`],
    enabled: !!session?.id,
    refetchInterval: 5000, // Auto-refresh every 5s
  });
  
  // Fetch comments for current question
  const currentQuestion = session?.questions?.[currentQuestionIndex];
  const { data: comments = [] } = useQuery<QuizComment[]>({
    queryKey: [`/api/quiz-sessions/${session?.id}/comments?questionId=${currentQuestion?.id}`],
    enabled: !!session?.id && !!currentQuestion?.id && showComments,
  });
  
  // Join quiz mutation
  const joinMutation = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest(`/api/quiz-sessions/${session?.id}/join`, {
        method: 'POST',
        body: JSON.stringify({
          participantName: name,
          participantSource: 'web',
        }),
      });
    },
    onSuccess: (data) => {
      setParticipant(data);
      queryClient.invalidateQueries({ queryKey: [`/api/quiz-sessions/${session?.id}/leaderboard`] });
    },
  });
  
  // Submit answer mutation
  const answerMutation = useMutation({
    mutationFn: async (answer: string) => {
      const timeSpent = Math.floor((Date.now() - questionStartTime) / 1000);
      
      return await apiRequest(`/api/quiz-sessions/${session?.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          participantId: participant?.id,
          questionId: currentQuestion?.id,
          userAnswer: answer,
          timeSpent,
        }),
      });
    },
    onSuccess: (result) => {
      setLastResult(result);
      setShowResult(true);
      queryClient.invalidateQueries({ queryKey: [`/api/quiz-sessions/${session?.id}/leaderboard`] });
      
      // Auto-advance after showing result
      setTimeout(() => {
        setShowResult(false);
        if (currentQuestionIndex < (session?.questions.length || 0) - 1) {
          setCurrentQuestionIndex(currentQuestionIndex + 1);
          setSelectedAnswer("");
          setQuestionStartTime(Date.now());
        }
      }, 3000);
    },
  });
  
  // Post comment mutation
  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      return await apiRequest(`/api/quiz-sessions/${session?.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          participantId: participant?.id,
          questionId: currentQuestion?.id,
          content,
        }),
      });
    },
    onSuccess: () => {
      setNewComment("");
      const currentQ = session?.questions?.[currentQuestionIndex];
      if (currentQ) {
        queryClient.invalidateQueries({ queryKey: [`/api/quiz-sessions/${session?.id}/comments?questionId=${currentQ.id}`] });
      }
    },
  });
  
  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (participantName.trim()) {
      joinMutation.mutate(participantName.trim());
    }
  };
  
  const handleSubmitAnswer = () => {
    if (selectedAnswer) {
      answerMutation.mutate(selectedAnswer);
    }
  };
  
  const handlePostComment = () => {
    if (newComment.trim()) {
      commentMutation.mutate(newComment.trim());
    }
  };
  
  if (sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando quiz...</p>
        </div>
      </div>
    );
  }
  
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Quiz não encontrado</CardTitle>
            <CardDescription>
              O código "{code}" não existe ou este quiz já foi encerrado.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }
  
  // Join screen
  if (!participant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>{session.title}</CardTitle>
            {session.description && (
              <CardDescription>{session.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Seu nome</Label>
                <Input
                  id="name"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Digite seu nome..."
                  required
                  data-testid="input-participant-name"
                />
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{session.totalParticipants} participantes</span>
                </div>
                <div className="flex items-center gap-1">
                  <Trophy className="w-4 h-4" />
                  <span>{session.totalQuestions} questões</span>
                </div>
              </div>
              
              <Button 
                type="submit" 
                className="w-full" 
                disabled={joinMutation.isPending}
                data-testid="button-join-quiz"
              >
                {joinMutation.isPending ? "Entrando..." : "Começar Quiz"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const isLastQuestion = currentQuestionIndex === session.questions.length - 1;
  const participantData = leaderboard.find(p => p.id === participant.id);
  
  // Quiz completed
  if (currentQuestionIndex >= session.questions.length && !showResult) {
    const rank = leaderboard.findIndex(p => p.id === participant.id) + 1;
    
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-center text-2xl">Quiz Concluído! 🎉</CardTitle>
              <CardDescription className="text-center">
                Parabéns por completar o quiz!
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-3xl font-bold text-primary">{participantData?.score || 0}</div>
                  <div className="text-sm text-muted-foreground">Pontos</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-green-600">{participantData?.correctAnswers || 0}</div>
                  <div className="text-sm text-muted-foreground">Acertos</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-orange-600">#{rank}</div>
                  <div className="text-sm text-muted-foreground">Posição</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-blue-600">{Math.floor((participantData?.totalTimeSpent || 0) / 60)}m</div>
                  <div className="text-sm text-muted-foreground">Tempo</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                Ranking Final
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {leaderboard.map((p, index) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      p.id === participant.id ? 'bg-primary/10 border border-primary' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        index === 0 ? 'bg-yellow-500 text-white' :
                        index === 1 ? 'bg-gray-400 text-white' :
                        index === 2 ? 'bg-orange-600 text-white' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{p.participantName}</div>
                        <div className="text-sm text-muted-foreground">
                          {p.correctAnswers}/{p.totalAnswered} corretas
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">{p.score} pts</div>
                      <div className="text-xs text-muted-foreground">
                        {Math.floor(p.totalTimeSpent / 60)}m{p.totalTimeSpent % 60}s
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  // Quiz in progress
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header with progress */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{session.title}</h1>
            <p className="text-sm text-muted-foreground">
              Questão {currentQuestionIndex + 1} de {session.questions.length}
            </p>
          </div>
          <Badge variant="outline" className="text-lg px-4 py-2">
            {participantData?.score || 0} pontos
          </Badge>
        </div>
        
        {/* Progress bar */}
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / session.questions.length) * 100}%` }}
          />
        </div>
        
        {/* Question card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge>{currentQuestion.difficulty}</Badge>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{Math.floor((Date.now() - questionStartTime) / 1000)}s</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4">{currentQuestion.question}</h2>
              
              {showResult ? (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg border-2 ${
                    lastResult?.isCorrect
                      ? 'bg-green-50 dark:bg-green-950 border-green-500'
                      : 'bg-red-50 dark:bg-red-950 border-red-500'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {lastResult?.isCorrect ? (
                        <>
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <span className="font-semibold text-green-600">Correto!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-5 h-5 text-red-600" />
                          <span className="font-semibold text-red-600">Incorreto</span>
                        </>
                      )}
                    </div>
                    {lastResult?.explanation && (
                      <p className="text-sm text-muted-foreground">{lastResult.explanation}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {Array.isArray(currentQuestion.options) && currentQuestion.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedAnswer(option)}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        selectedAnswer === option
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50 hover:bg-muted'
                      }`}
                      data-testid={`option-${index}`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {!showResult && (
              <Button
                onClick={handleSubmitAnswer}
                disabled={!selectedAnswer || answerMutation.isPending}
                className="w-full"
                data-testid="button-submit-answer"
              >
                {answerMutation.isPending ? "Enviando..." : isLastQuestion ? "Finalizar Quiz" : "Próxima Questão"}
              </Button>
            )}
          </CardContent>
        </Card>
        
        {/* Comments section */}
        {session.allowComments && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MessageCircle className="w-5 h-5" />
                  Comentários
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowComments(!showComments)}
                  data-testid="button-toggle-comments"
                >
                  {showComments ? 'Ocultar' : 'Mostrar'}
                </Button>
              </div>
            </CardHeader>
            {showComments && (
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Adicione um comentário..."
                    rows={2}
                    data-testid="input-comment"
                  />
                  <Button
                    onClick={handlePostComment}
                    disabled={!newComment.trim() || commentMutation.isPending}
                    size="icon"
                    data-testid="button-post-comment"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                
                <Separator />
                
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-center text-muted-foreground text-sm">
                      Nenhum comentário ainda. Seja o primeiro!
                    </p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">
                            {leaderboard.find(p => p.id === comment.participantId)?.participantName || 'Anônimo'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt!).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm">{comment.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        )}
        
        {/* Leaderboard sidebar */}
        {session.showLeaderboard && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Trophy className="w-5 h-5" />
                Ranking Atual
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {leaderboard.slice(0, 5).map((p, index) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-2 rounded ${
                      p.id === participant.id ? 'bg-primary/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">#{index + 1}</span>
                      <span className="text-sm">{p.participantName}</span>
                    </div>
                    <span className="font-bold text-sm text-primary">{p.score} pts</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
