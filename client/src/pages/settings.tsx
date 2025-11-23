import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Settings, Mic, MessageSquare, Bell, Volume2, Gauge } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { UserSettings } from "@shared/schema";

const settingsSchema = z.object({
  // Professor IA
  realtimeVoice: z.enum(["alloy", "echo", "fable", "onyx", "nova", "shimmer"]),
  realtimeVadThreshold: z.number().min(0).max(1),
  realtimeVadSilenceDuration: z.number().min(100).max(2000),
  realtimeTemperature: z.number().min(0).max(1),
  realtimeEnableTranscription: z.boolean(),
  
  // Chat Conversacional
  conversationalSttProvider: z.enum(["deepgram-nova-2", "deepgram-nova-3", "whisper", "native"]),
  conversationalTtsProvider: z.enum(["deepgram", "openai", "native"]),
  conversationalTtsVoice: z.string(),
  
  // Sistema
  autoRefreshInterval: z.number().min(10000).max(300000),
  enableSoundEffects: z.boolean(),
  enableNotifications: z.boolean(),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

// Descrições de vozes do Professor IA
const VOICE_DESCRIPTIONS: Record<string, string> = {
  alloy: "Voz neutra e equilibrada",
  echo: "Voz masculina clara e profissional",
  fable: "Voz britânica expressiva",
  onyx: "Voz masculina profunda e autoritária",
  nova: "Voz feminina jovem e energética",
  shimmer: "Voz feminina suave e calorosa",
};

export default function SettingsPage() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const { data: settings, isLoading } = useQuery<UserSettings>({
    queryKey: ['/api/settings'],
  });

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      realtimeVoice: "alloy",
      realtimeVadThreshold: 0.5,
      realtimeVadSilenceDuration: 500,
      realtimeTemperature: 0.7,
      realtimeEnableTranscription: true,
      conversationalSttProvider: "deepgram-nova-3",
      conversationalTtsProvider: "deepgram",
      conversationalTtsVoice: "aura-asteria-en",
      autoRefreshInterval: 60000,
      enableSoundEffects: true,
      enableNotifications: true,
    },
  });

  // Update form when settings are loaded
  useEffect(() => {
    if (settings) {
      // Convert decimal strings to numbers if needed
      const parseDecimal = (value: any, defaultValue: number): number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') return parseFloat(value);
        return defaultValue;
      };
      
      form.reset({
        realtimeVoice: settings.realtimeVoice || "alloy",
        realtimeVadThreshold: parseDecimal(settings.realtimeVadThreshold, 0.5),
        realtimeVadSilenceDuration: settings.realtimeVadSilenceDuration || 500,
        realtimeTemperature: parseDecimal(settings.realtimeTemperature, 0.7),
        realtimeEnableTranscription: settings.realtimeEnableTranscription ?? true,
        conversationalSttProvider: settings.conversationalSttProvider || "deepgram-nova-3",
        conversationalTtsProvider: settings.conversationalTtsProvider || "deepgram",
        conversationalTtsVoice: settings.conversationalTtsVoice || "aura-asteria-en",
        autoRefreshInterval: settings.autoRefreshInterval || 60000,
        enableSoundEffects: settings.enableSoundEffects ?? true,
        enableNotifications: settings.enableNotifications ?? true,
      });
    }
  }, [settings, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: SettingsFormData) => {
      return await apiRequest<UserSettings>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
      toast({
        title: "Configurações salvas",
        description: "Suas preferências foram atualizadas com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao salvar",
        description: error.message || "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: SettingsFormData) => {
    setIsSaving(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Settings className="h-8 w-8" />
            Configurações
          </h1>
          <p className="text-muted-foreground mt-2">
            Personalize sua experiência de estudo com o Professor IA e outros recursos da plataforma.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Professor IA Section */}
            <Card data-testid="card-professor-ia-settings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Professor IA (Voz em Tempo Real)
                </CardTitle>
                <CardDescription>
                  Configure a voz e o comportamento do seu tutor de IA pessoal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Voice Selection */}
                <FormField
                  control={form.control}
                  name="realtimeVoice"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-voice">
                      <FormLabel>Voz do Professor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-voice">
                            <SelectValue placeholder="Selecione uma voz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="alloy" data-testid="voice-alloy">
                            <div className="flex flex-col">
                              <span className="font-medium">Alloy</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.alloy}</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="echo" data-testid="voice-echo">
                            <div className="flex flex-col">
                              <span className="font-medium">Echo</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.echo}</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="fable" data-testid="voice-fable">
                            <div className="flex flex-col">
                              <span className="font-medium">Fable</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.fable}</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="onyx" data-testid="voice-onyx">
                            <div className="flex flex-col">
                              <span className="font-medium">Onyx</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.onyx}</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="nova" data-testid="voice-nova">
                            <div className="flex flex-col">
                              <span className="font-medium">Nova</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.nova}</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="shimmer" data-testid="voice-shimmer">
                            <div className="flex flex-col">
                              <span className="font-medium">Shimmer</span>
                              <span className="text-xs text-muted-foreground">{VOICE_DESCRIPTIONS.shimmer}</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Escolha a voz que melhor se adapta ao seu estilo de aprendizado
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator />

                {/* VAD Threshold */}
                <FormField
                  control={form.control}
                  name="realtimeVadThreshold"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-vad-threshold">
                      <FormLabel>Sensibilidade de Detecção de Voz</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <Slider
                            min={0}
                            max={1}
                            step={0.05}
                            value={[field.value]}
                            onValueChange={(values) => field.onChange(values[0])}
                            className="py-4"
                            data-testid="slider-vad-threshold"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Menos sensível</span>
                            <span className="font-medium">{field.value}</span>
                            <span>Mais sensível</span>
                          </div>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Ajuste a sensibilidade para detectar quando você começa a falar
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Silence Duration */}
                <FormField
                  control={form.control}
                  name="realtimeVadSilenceDuration"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-silence-duration">
                      <FormLabel>Duração do Silêncio (ms)</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <Slider
                            min={100}
                            max={2000}
                            step={100}
                            value={[field.value]}
                            onValueChange={(values) => field.onChange(values[0])}
                            className="py-4"
                            data-testid="slider-silence-duration"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Rápido (100ms)</span>
                            <span className="font-medium">{field.value}ms</span>
                            <span>Lento (2000ms)</span>
                          </div>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Tempo de silêncio antes do Professor IA detectar que você terminou de falar
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Temperature */}
                <FormField
                  control={form.control}
                  name="realtimeTemperature"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-temperature">
                      <FormLabel>Criatividade das Respostas</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <Slider
                            min={0}
                            max={1}
                            step={0.1}
                            value={[field.value]}
                            onValueChange={(values) => field.onChange(values[0])}
                            className="py-4"
                            data-testid="slider-temperature"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Preciso</span>
                            <span className="font-medium">{field.value}</span>
                            <span>Criativo</span>
                          </div>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Valores mais baixos são mais precisos, valores mais altos são mais criativos
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Enable Transcription */}
                <FormField
                  control={form.control}
                  name="realtimeEnableTranscription"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4" data-testid="form-item-transcription">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Transcrição em Tempo Real
                        </FormLabel>
                        <FormDescription>
                          Mostrar o texto das suas falas e do Professor durante a conversa
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-transcription"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Chat Conversacional Section */}
            <Card data-testid="card-chat-settings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Chat Conversacional
                </CardTitle>
                <CardDescription>
                  Configure os serviços de reconhecimento e síntese de voz para o chat
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* STT Provider */}
                <FormField
                  control={form.control}
                  name="conversationalSttProvider"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-stt-provider">
                      <FormLabel>Sistema de Reconhecimento de Voz (STT)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-stt-provider">
                            <SelectValue placeholder="Selecione um sistema" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="deepgram-nova-3" data-testid="stt-nova-3">
                            <div className="flex flex-col">
                              <span className="font-medium">Deepgram Nova-3</span>
                              <span className="text-xs text-muted-foreground">Última geração - Mais preciso e rápido</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="deepgram-nova-2" data-testid="stt-nova-2">
                            <div className="flex flex-col">
                              <span className="font-medium">Deepgram Nova-2</span>
                              <span className="text-xs text-muted-foreground">Geração anterior - Balanceado</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="whisper" data-testid="stt-whisper">
                            <div className="flex flex-col">
                              <span className="font-medium">OpenAI Whisper</span>
                              <span className="text-xs text-muted-foreground">Alternativa com boa precisão</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="native" data-testid="stt-native">
                            <div className="flex flex-col">
                              <span className="font-medium">Navegador Nativo</span>
                              <span className="text-xs text-muted-foreground">Gratuito - Funciona offline</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Sistema usado para converter sua voz em texto no chat
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* TTS Provider */}
                <FormField
                  control={form.control}
                  name="conversationalTtsProvider"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-tts-provider">
                      <FormLabel>Sistema de Síntese de Voz (TTS)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-tts-provider">
                            <SelectValue placeholder="Selecione um sistema" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="deepgram" data-testid="tts-deepgram">
                            <div className="flex flex-col">
                              <span className="font-medium">Deepgram Aura</span>
                              <span className="text-xs text-muted-foreground">Vozes naturais e expressivas</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="openai" data-testid="tts-openai">
                            <div className="flex flex-col">
                              <span className="font-medium">OpenAI TTS</span>
                              <span className="text-xs text-muted-foreground">Alta qualidade</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="native" data-testid="tts-native">
                            <div className="flex flex-col">
                              <span className="font-medium">Navegador Nativo</span>
                              <span className="text-xs text-muted-foreground">Gratuito - Funciona offline</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Sistema usado para converter texto em voz no chat
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* System Section */}
            <Card data-testid="card-system-settings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gauge className="h-5 w-5" />
                  Sistema
                </CardTitle>
                <CardDescription>
                  Preferências gerais e notificações da plataforma
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Auto Refresh Interval */}
                <FormField
                  control={form.control}
                  name="autoRefreshInterval"
                  render={({ field }) => (
                    <FormItem data-testid="form-item-refresh-interval">
                      <FormLabel>Intervalo de Atualização Automática</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <Slider
                            min={10000}
                            max={300000}
                            step={10000}
                            value={[field.value]}
                            onValueChange={(values) => field.onChange(values[0])}
                            className="py-4"
                            data-testid="slider-refresh-interval"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>10s</span>
                            <span className="font-medium">{(field.value / 1000).toFixed(0)}s</span>
                            <span>5min</span>
                          </div>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Frequência com que os dados são atualizados automaticamente
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Sound Effects */}
                <FormField
                  control={form.control}
                  name="enableSoundEffects"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4" data-testid="form-item-sound-effects">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base flex items-center gap-2">
                          <Volume2 className="h-4 w-4" />
                          Efeitos Sonoros
                        </FormLabel>
                        <FormDescription>
                          Reproduzir sons ao completar tarefas, acertar questões, etc.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-sound-effects"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Notifications */}
                <FormField
                  control={form.control}
                  name="enableNotifications"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4" data-testid="form-item-notifications">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base flex items-center gap-2">
                          <Bell className="h-4 w-4" />
                          Notificações
                        </FormLabel>
                        <FormDescription>
                          Receber lembretes e notificações sobre metas e sessões de estudo
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-notifications"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
                disabled={isSaving || !form.formState.isDirty}
                data-testid="button-reset"
              >
                Resetar
              </Button>
              <Button
                type="submit"
                disabled={isSaving || !form.formState.isDirty}
                data-testid="button-save"
              >
                {isSaving ? "Salvando..." : "Salvar Configurações"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
