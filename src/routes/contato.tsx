import { createFileRoute } from "@tanstack/react-router";
import { Phone, MapPin, Clock, MessageCircle } from "lucide-react";
import { DEFAULT_WHATSAPP_NUMBER, whatsappLink } from "@/lib/catalog";
import { useSiteSettings } from "@/hooks/use-site-settings";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato — La Rosa's Floricultura" },
      { name: "description", content: "Fale com a La Rosa's pelo WhatsApp, telefone ou venha nos visitar em Canoas." },
      { property: "og:title", content: "Contato — La Rosa's" },
      { property: "og:description", content: "Atendimento de segunda a sábado, das 8h às 19h." },
      { property: "og:url", content: "/contato" },
    ],
    links: [{ rel: "canonical", href: "/contato" }],
  }),
  component: Contato,
});

function Contato() {
  const { data: settings } = useSiteSettings();
  const whatsapp = settings?.footer?.whatsapp || DEFAULT_WHATSAPP_NUMBER;
  const phoneDisplay = settings?.footer?.phone || "(51) 99157-9017";

  return (
    <section className="container-x py-16 md:py-24">
      <p className="text-xs uppercase tracking-[0.3em] text-accent">Contato</p>
      <h1 className="mt-3 font-serif text-5xl md:text-6xl">Vamos conversar sobre flores?</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Tire dúvidas, peça orçamento para eventos ou personalize o seu presente.
      </p>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        <a 
          href={whatsappLink(settings?.whatsapp_message || "Olá! Gostaria de mais informações sobre os produtos da La Rosa's.", whatsapp)} 
          target="_blank" 
          rel="noopener noreferrer"
          className="group rounded-2xl border border-border bg-card p-7 transition hover:border-primary"
          onClick={(e) => e.stopPropagation()}
        >
          <MessageCircle className="size-6 text-accent" />
          <p className="mt-4 font-serif text-2xl">WhatsApp</p>
          <p className="mt-1 text-muted-foreground">Resposta em até 10 minutos no horário comercial.</p>
          <p className="mt-3 font-medium text-primary">{phoneDisplay}</p>
        </a>

        <div className="rounded-2xl border border-border bg-card p-7">
          <MapPin className="size-6 text-accent" />
          <p className="mt-4 font-serif text-2xl">Endereço</p>
          <p className="mt-1 text-muted-foreground text-sm">Rua Julio de Castilhs nº 777<br />Niterói - Canoas</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-7">
          <Clock className="size-6 text-accent" />
          <p className="mt-4 font-serif text-2xl">Horário</p>
          <p className="mt-1 text-muted-foreground">Seg–Sáb · 8h às 19h<br />Dom · sob demanda</p>
        </div>
      </div>

      <form onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget as HTMLFormElement;
        const data = new FormData(f);
        const msg = `Olá! Meu nome é ${data.get("nome")}.\n${data.get("mensagem")}`;
        window.open(whatsappLink(msg), '_blank');
      }} className="mt-14 grid gap-4 rounded-2xl border border-border bg-card p-7 md:max-w-2xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <input name="nome" required placeholder="Seu nome" className="h-11 rounded-lg border border-input bg-background px-3 text-sm" />
          <input name="telefone" required placeholder="WhatsApp" className="h-11 rounded-lg border border-input bg-background px-3 text-sm" />
        </div>
        <textarea name="mensagem" required placeholder="Sua mensagem" rows={4} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
        <button className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90">
          <Phone className="size-4" /> Enviar mensagem
        </button>
      </form>
    </section>
  );
}
