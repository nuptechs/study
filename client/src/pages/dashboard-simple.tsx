/**
 * Dashboard - Clean, Professional, Functional
 * Redesigned for clarity and user flow
 */

import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { 
  BookOpen, 
  Target, 
  Clock, 
  Brain,
  Sparkles,
  ArrowRight,
  Trophy,
  Play,
  Library,
  CreditCard,
  MessageCircle,
  BarChart3,
  Zap,
  Network,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import UnifiedShell from "@/components/layout/unified-shell";
import ModernStatCard from "@/components/ui/modern-stat-card";
import ModernEmptyState from "@/components/ui/modern-empty-state";
import type { Subject, Goal } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, navigate] = useLocation();

  const { data: subjects } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
    enabled: isAuthenticated,
  });

  const { data: materials } = useQuery<any[]>({
    queryKey: ["/api/materials"],
    enabled: isAuthenticated,
  });

  const { data: goals } = useQuery<Goal[]>({
    queryKey: ["/api/goals"],
    enabled: isAuthenticated,
  });

  const { data: stats } = useQuery<{
    subjects: string;
    todayHours: number;
    questionsGenerated: string;
    goalProgress: string;
  }>({
    queryKey: ["/api/analytics/stats"],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Não autenticado",
        description: "Redirecionando para login...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const quickTools = [
    { 
      title: "Questões IA", 
      description: "Prática adaptativa",
      icon: Brain, 
      href: "/personalized-assistant?tab=questions", 
      variant: "primary" as const,
      testid: "tool-questions"
    },
    { 
      title: "Mapas Mentais", 
      description: "Visualização de conceitos",
      icon: Network, 
      href: "/mind-maps", 
      variant: "default" as const,
      testid: "tool-mindmaps"
    },
    { 
      title: "Flashcards", 
      description: "Memorização eficaz",
      icon: CreditCard, 
      href: "/flashcards", 
      variant: "default" as const,
      testid: "tool-flashcards"
    },
    { 
      title: "Chat IA", 
      description: "Assistente inteligente",
      icon: MessageCircle, 
      href: "/personalized-assistant?tab=chat", 
      variant: "default" as const,
      testid: "tool-chat"
    },
    { 
      title: "Quiz Rápido", 
      description: "Revisão rápida",
      icon: Zap, 
      href: "/quiz", 
      variant: "default" as const,
      testid: "tool-quiz"
    },
  ];

  const hasNoSubjects = !subjects || subjects.length === 0;
  const hasNoMaterials = !materials || materials.length === 0;
  const hasNoContent = hasNoSubjects && hasNoMaterials;

  return (
    <UnifiedShell title="Dashboard">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Welcome Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">
            Olá, {user?.firstName || "Estudante"}! 👋
          </h1>
          <p className="text-muted-foreground">
            Escolha como você quer estudar hoje
          </p>
        </div>

        {/* Alert when no content - but still show tools */}
        {hasNoContent && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-amber-600 dark:text-amber-500 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-amber-900 dark:text-amber-100 mb-1">
                    Adicione suas primeiras matérias
                  </h3>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Para aproveitar ao máximo as ferramentas de IA, comece adicionando suas matérias e materiais de estudo.
                  </p>
                </div>
                <Button 
                  size="sm" 
                  onClick={() => navigate('/library')}
                  className="bg-amber-600 hover:bg-amber-700"
                  data-testid="button-add-subjects"
                >
                  Ir para Biblioteca
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Info when has materials but no subjects */}
        {!hasNoMaterials && hasNoSubjects && (
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-500 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                    Organize seus {materials?.length || 0} materiais
                  </h3>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    Você tem materiais na biblioteca! Crie matérias para organizá-los melhor e desbloquear recursos avançados de IA.
                  </p>
                </div>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => navigate('/library')}
                  className="border-blue-300 hover:bg-blue-100 dark:border-blue-700 dark:hover:bg-blue-900"
                  data-testid="button-organize-materials"
                >
                  Organizar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Overview - 4 Cards Only */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ModernStatCard
            title="Matérias"
            value={stats?.subjects || "0"}
            icon={BookOpen}
            variant="primary"
            description="Cadastradas"
          />
          <ModernStatCard
            title="Hoje"
            value={`${stats?.todayHours || 0}h`}
            icon={Clock}
            variant="success"
            description="Estudadas"
          />
          <ModernStatCard
            title="Questões IA"
            value={stats?.questionsGenerated || "0"}
            icon={Brain}
            variant="default"
            description="Geradas"
          />
          <ModernStatCard
            title="Meta"
            value={`${stats?.goalProgress || 0}%`}
            icon={Trophy}
            variant="warning"
            description="Concluída"
          />
        </div>

        {/* Guided Study CTA - Simplified */}
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <Badge>RECOMENDADO</Badge>
                </div>
                <CardTitle className="text-2xl">
                  Estudo Guiado por IA
                </CardTitle>
                <CardDescription>
                  Deixe nossa IA criar um plano personalizado baseado no seu perfil e objetivos.
                </CardDescription>
              </div>
              <Button
                size="lg"
                className="hidden md:flex"
                onClick={() => navigate('/guided-study')}
                data-testid="button-guided-study"
              >
                <Play className="w-4 h-4 mr-2" />
                Começar
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="md:hidden">
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate('/guided-study')}
              data-testid="button-guided-study-mobile"
            >
              <Play className="w-4 h-4 mr-2" />
              Começar Estudo Guiado
            </Button>
          </CardContent>
        </Card>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-4 text-muted-foreground font-medium">
              Ferramentas de Estudo
            </span>
          </div>
        </div>

        {/* Quick Tools Grid - 4 Main Tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Card
                key={tool.href}
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50 group"
                onClick={() => navigate(tool.href)}
                data-testid={tool.testid}
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold mb-0.5 flex items-center gap-2">
                        {tool.title}
                        <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Secondary Navigation - Planejamento e Análise */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => navigate('/library')}
            data-testid="nav-library"
            className="flex items-center gap-2"
          >
            <Library className="w-4 h-4" />
            Biblioteca
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/goals')}
            data-testid="nav-goals"
            className="flex items-center gap-2"
          >
            <Target className="w-4 h-4" />
            Metas
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/analytics')}
            data-testid="nav-analytics"
            className="flex items-center gap-2"
          >
            <BarChart3 className="w-4 h-4" />
            Analytics
          </Button>
        </div>
      </div>
    </UnifiedShell>
  );
}
