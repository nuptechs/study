import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Share2,
  Copy,
  Check,
  Loader2,
  Users,
  MessageCircle,
} from "lucide-react";
import { SiWhatsapp } from "react-icons/si";

interface ShareQuizModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questionIds: string[];
  quizTitle: string;
  totalQuestions: number;
}

export function ShareQuizModal({
  open,
  onOpenChange,
  questionIds,
  quizTitle,
  totalQuestions,
}: ShareQuizModalProps) {
  const { toast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [sessionCode, setSessionCode] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/quiz-sessions", {
        method: "POST",
        body: JSON.stringify({
          title: quizTitle,
          questionIds: questionIds,
          status: "active",
        }),
      });
    },
    onSuccess: (data: any) => {
      const code = data.sessionCode;
      const url = `${window.location.origin}/quiz/shared/${code}`;
      setSessionCode(code);
      setShareUrl(url);
      toast({
        title: "Quiz compartilhável criado!",
        description: "Compartilhe o link ou código com seus amigos.",
      });
    },
    onError: () => {
      toast({
        title: "Erro ao criar quiz compartilhável",
        description: "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    toast({ title: "Link copiado!" });
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = async () => {
    if (!sessionCode) return;
    await navigator.clipboard.writeText(sessionCode);
    setCopiedCode(true);
    toast({ title: "Código copiado!" });
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleWhatsAppShare = () => {
    if (!shareUrl) return;
    const message = encodeURIComponent(
      `🎯 Vamos fazer um quiz juntos!\n\n📝 ${quizTitle}\n📊 ${totalQuestions} questões\n\n🔗 Entre aqui: ${shareUrl}`
    );
    window.open(`https://wa.me/?text=${message}`, "_blank");
  };

  const handleOpen = () => {
    if (!sessionCode) {
      createSessionMutation.mutate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onOpenAutoFocus={handleOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Compartilhar Quiz
          </DialogTitle>
          <DialogDescription>
            Crie um link compartilhável para seus amigos participarem do quiz em tempo real.
          </DialogDescription>
        </DialogHeader>

        {createSessionMutation.isPending ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Criando quiz compartilhável...</p>
          </div>
        ) : sessionCode ? (
          <div className="space-y-6">
            {/* Quiz Info */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <h3 className="font-semibold">{quizTitle}</h3>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>0 participantes</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4" />
                  <span>{totalQuestions} questões</span>
                </div>
              </div>
            </div>

            {/* Share Code */}
            <div className="space-y-2">
              <Label htmlFor="code" className="text-sm font-medium">
                Código do Quiz
              </Label>
              <div className="flex gap-2">
                <Input
                  id="code"
                  value={sessionCode || ""}
                  readOnly
                  className="font-mono text-lg text-center tracking-wider"
                  data-testid="input-session-code"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleCopyCode}
                  data-testid="button-copy-code"
                >
                  {copiedCode ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Compartilhe este código para que outros possam entrar
              </p>
            </div>

            {/* Share Link */}
            <div className="space-y-2">
              <Label htmlFor="link" className="text-sm font-medium">
                Link Direto
              </Label>
              <div className="flex gap-2">
                <Input
                  id="link"
                  value={shareUrl || ""}
                  readOnly
                  className="text-sm"
                  data-testid="input-share-link"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleCopyLink}
                  data-testid="button-copy-link"
                >
                  {copiedLink ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Share Actions */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Compartilhar via</Label>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={handleWhatsAppShare}
                  data-testid="button-share-whatsapp"
                >
                  <SiWhatsapp className="h-4 w-4 text-green-600" />
                  Compartilhar no WhatsApp
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
