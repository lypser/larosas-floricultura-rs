import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MessageCircle, Check } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatBRL, whatsappLink, DEFAULT_WHATSAPP_NUMBER } from "@/lib/catalog";
import { useSiteSettings } from "@/hooks/use-site-settings";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar pedido — La Rosa's Floricultura" },
      { name: "description", content: "Finalize seu pedido na La Rosa's. Confirmação rápida via WhatsApp." },
      { property: "og:title", content: "Finalizar pedido — La Rosa's" },
      { property: "og:description", content: "Finalize seu pedido via WhatsApp." },
      { property: "og:url", content: "/checkout" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "/checkout" }],
  }),
  component: Checkout,
});

function onlyDigits(s: string) {
  return (s || "").replace(/\D/g, "");
}

function Checkout() {
  const { detailed, total, clear } = useCart();
  const { data: settings } = useSiteSettings();
  const [submitted, setSubmitted] = useState(false);
  const [waUrl, setWaUrl] = useState("");
  const [form, setForm] = useState({
    nome: "", telefone: "", destinatario: "", telefoneDestinatario: "",
    cep: "", bairro: "", endereco: "", referencia: "",
    data: "", horario: "", mensagem: "",
    cienteTaxa: false,
  });

  if (detailed.length === 0 && !submitted) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-serif text-4xl">Seu carrinho está vazio</h1>
        <Link to="/produtos" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">Ver catálogo</Link>
      </div>
    );
  }

  function buildOrderMessage() {
    const itens = detailed
      .map((d) => `   • ${d.qty}x ${d.product.name}\n     ${formatBRL(d.product.price)} cada — Subtotal: ${formatBRL(d.subtotal)}`)
      .join("\n");

    const dataFmt = form.data
      ? new Date(form.data + "T00:00:00").toLocaleDateString("pt-BR")
      : "—";

    const linha = "━━━━━━━━━━━━━━━━━━━━━━━━";

    return (
      `🌹 *NOVO PEDIDO — LA ROSA'S* 🌹\n` +
      `${linha}\n\n` +
      `🛍️ *ITENS DO PEDIDO*\n${itens}\n\n` +
      `💰 *TOTAL: ${formatBRL(total)}*\n` +
      `${linha}\n\n` +
      `👤 *CLIENTE (quem está pedindo)*\n` +
      `   Nome: ${form.nome}\n` +
      `   Telefone: ${form.telefone}\n\n` +
      `🎁 *DESTINATÁRIO (quem vai receber)*\n` +
      `   Nome: ${form.destinatario}\n` +
      `   Telefone: ${form.telefoneDestinatario}\n\n` +
      `📍 *ENDEREÇO DE ENTREGA*\n` +
      `   ${form.endereco}\n` +
      `   Bairro: ${form.bairro}\n` +
      `   CEP: ${form.cep}\n` +
      `   Ponto de referência: ${form.referencia}\n\n` +
      `📅 *DATA E HORÁRIO*\n` +
      `   ${dataFmt} às ${form.horario}\n\n` +
      `💌 *MENSAGEM DO CARTÃO*\n` +
      `   "${form.mensagem}"\n\n` +
      `${linha}\n` +
      `✅ *CIENTE DA TAXA DE ENTREGA*\n` +
      `Aguardo retorno para combinar o valor final e forma de pagamento. 🙏`
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!form.cienteTaxa) {
      alert("Por favor, confirme que está ciente da taxa de entrega variável conforme a região.");
      return;
    }

    const msg = buildOrderMessage();
    const number =
      onlyDigits(settings?.orders?.whatsapp || "") ||
      onlyDigits(settings?.footer?.whatsapp || "") ||
      DEFAULT_WHATSAPP_NUMBER;
    const url = whatsappLink(msg, number);
    
    // Altera o estado para mostrar sucesso antes de abrir o link
    setSubmitted(true);
    clear();

    // Abre o WhatsApp usando window.open sem interceptação
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  if (submitted) {
    return (
      <div className="container-x py-24 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Check className="size-8" />
        </div>
        <h1 className="mt-6 font-serif text-4xl">Pedido enviado!</h1>
        <p className="mt-3 max-w-md mx-auto text-muted-foreground">
          Se o WhatsApp não abriu automaticamente, clique no botão abaixo para concluir o pedido.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row justify-center">
          <a href={waUrl} className="inline-flex rounded-full bg-[#25D366] px-8 py-3.5 text-sm font-semibold text-white shadow-lg hover:opacity-90">
            Abrir WhatsApp e finalizar
          </a>
          <Link to="/" className="inline-flex rounded-full bg-secondary px-8 py-3.5 text-sm font-medium hover:bg-secondary/80">Voltar ao início</Link>
        </div>
      </div>
    );
  }

  return (
    <section className="container-x py-14 md:py-20">
      <h1 className="font-serif text-5xl md:text-6xl">Finalizar pedido</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <div className="rounded-2xl bg-[#FDF8F5] px-6 py-10 text-center md:px-12 md:py-14">
            <h2 className="mx-auto max-w-lg font-serif text-2xl leading-tight text-foreground md:text-3xl">
              Você está prestes a tornar um momento ainda mais especial.
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-sm leading-relaxed text-muted-foreground md:text-base">
              Preencha os dados abaixo. Cuidarei pessoalmente de cada detalhe do seu pedido, com o carinho e a dedicação que fazem parte da história da La Rosa's.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Seu nome" value={form.nome} onChange={(v) => setForm({ ...form, nome: v })} required />
            <Field label="WhatsApp / telefone" value={form.telefone} onChange={(v) => setForm({ ...form, telefone: v })} required />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome de quem vai receber" value={form.destinatario} onChange={(v) => setForm({ ...form, destinatario: v })} required />
            <Field label="Telefone de quem recebe" value={form.telefoneDestinatario} onChange={(v) => setForm({ ...form, telefoneDestinatario: v })} required />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="CEP" value={form.cep} onChange={(v) => setForm({ ...form, cep: v })} required placeholder="00000-000" />
            <Field label="Bairro" value={form.bairro} onChange={(v) => setForm({ ...form, bairro: v })} required />
          </div>
          <Field label="Endereço completo de entrega" value={form.endereco} onChange={(v) => setForm({ ...form, endereco: v })} required placeholder="Rua, número, complemento" />
          <Field label="Ponto de referência" value={form.referencia} onChange={(v) => setForm({ ...form, referencia: v })} required placeholder="Ex.: Próximo à padaria..." />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field type="date" label="Data desejada da entrega" value={form.data} onChange={(v) => setForm({ ...form, data: v })} required />
            <Field type="time" label="Horário para entrega" value={form.horario} onChange={(v) => setForm({ ...form, horario: v })} required />
          </div>
          <Field label="Mensagem para o cartão" value={form.mensagem} onChange={(v) => setForm({ ...form, mensagem: v })} required placeholder="Ex.: Para o amor da minha vida..." />

          <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-secondary/20">
            <div className="flex h-5 items-center">
              <input
                id="cienteTaxa"
                type="checkbox"
                checked={form.cienteTaxa}
                onChange={(e) => setForm({ ...form, cienteTaxa: e.target.checked })}
                className="size-4 rounded border-input text-primary focus:ring-primary"
              />
            </div>
            <label htmlFor="cienteTaxa" className="cursor-pointer text-sm leading-relaxed text-muted-foreground">
              <span className="mr-1">🚚</span>
              Estou ciente de que o valor da entrega será calculado conforme a região informada.
              <span className="text-primary"> *</span>
            </label>
          </div>

          <button 
            type="submit" 
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-4 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
          >
            <MessageCircle className="size-4" /> Enviar pedido pelo WhatsApp
          </button>
          <p className="text-center text-xs text-muted-foreground">Você será redirecionado para confirmar com a nossa equipe.</p>
        </form>
      </div>

        <aside className="h-fit rounded-2xl border border-border bg-card p-6">
          <p className="font-serif text-2xl">Resumo</p>
          <ul className="mt-5 space-y-3 text-sm">
            {detailed.map((d) => (
              <li key={d.product.slug} className="flex justify-between gap-3">
                <span>{d.qty}× {d.product.name}</span>
                <span className="font-medium">{formatBRL(d.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm uppercase tracking-wider text-muted-foreground">Subtotal</span>
            <span className="font-serif text-2xl text-primary">{formatBRL(total)}</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Frete calculado conforme o bairro de entrega.</p>
        </aside>
      </div>
    </section>
  );
}

function Field({
  label, value, onChange, type = "text", required, placeholder,
}: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="text-sm font-medium">{label}{required && <span className="text-primary"> *</span>}</label>
      <input
        type={type} value={value} required={required} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}
