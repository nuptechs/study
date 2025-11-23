import { BookOpen, LucideIcon } from "lucide-react";

interface EmptySelectStateProps {
  message?: string;
  helpText?: string;
  icon?: LucideIcon;
}

export function EmptySelectState({ 
  message = "Nenhum item encontrado", 
  helpText,
  icon: Icon = BookOpen 
}: EmptySelectStateProps) {
  return (
    <div className="px-2 py-6 text-center text-sm text-muted-foreground">
      <Icon className="mx-auto h-8 w-8 mb-2 opacity-50" />
      <p className="font-medium">{message}</p>
      {helpText && <p className="text-xs mt-1">{helpText}</p>}
    </div>
  );
}
