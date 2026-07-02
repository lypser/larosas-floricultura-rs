import { MessageCircle } from "lucide-react";
import { DEFAULT_WHATSAPP_NUMBER, whatsappLink } from "@/lib/catalog";
import { useSiteSettings } from "@/hooks/use-site-settings";

export function WhatsAppFloat() {
  const { data: settings } = useSiteSettings();
  const whatsapp = settings?.footer?.whatsapp || DEFAULT_WHATSAPP_NUMBER;
  
  const href = whatsappLink(
    settings?.whatsapp_message || "Olá! Vim do site da La Rosa's e gostaria de tirar uma dúvida.",
    whatsapp
  );


  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-3 text-sm font-medium text-whatsapp-foreground shadow-lg transition-all duration-300 hover:scale-110 md:bottom-8 md:right-8"
    >
      <MessageCircle className="size-5" />
      <span className="hidden sm:inline">Falar no WhatsApp</span>
    </a>
  );
}
