import { Star, Quote } from "lucide-react";

interface Review {
  name: string;
  rating: number;
  text: string;
  date: string;
}

const REVIEWS: Review[] = [
  {
    name: "Ana Paula Silva",
    rating: 5,
    text: "Atendimento impecável! O buquê estava maravilhoso e as flores super frescas. Chegou no horário combinado.",
    date: "1 mês atrás"
  },
  {
    name: "Carlos Eduardo",
    rating: 5,
    text: "Melhor floricultura de Canoas. Compro sempre e nunca decepcionam. As cestas de café da manhã são um diferencial.",
    date: "2 semanas atrás"
  },
  {
    name: "Mariana Rocha",
    rating: 5,
    text: "Surpreendi minha mãe com um arranjo lindo. O cartão escrito à mão deu um toque muito especial. Recomendo muito!",
    date: "3 dias atrás"
  }
];

export function GoogleReviews() {
  return (
    <section className="bg-secondary/20 py-16 md:py-24">
      <div className="container-x">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-accent">Nossos Clientes</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">O que dizem sobre nós</h2>
          
          <div className="mt-6 flex items-center gap-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="size-5 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
            <span className="font-medium">4.9/5 no Google</span>
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {REVIEWS.map((review, i) => (
            <div 
              key={i} 
              className="relative rounded-2xl bg-card p-8 shadow-sm transition-transform hover:-translate-y-1"
            >
              <Quote className="absolute right-8 top-8 size-8 text-primary/10" />
              <div className="flex gap-1 mb-4">
                {[...Array(review.rating)].map((_, i) => (
                  <Star key={i} className="size-4 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-foreground/80 leading-relaxed italic">
                "{review.text}"
              </p>
              <div className="mt-6">
                <p className="font-serif text-lg font-medium">{review.name}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">{review.date}</p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <a 
            href="https://www.google.com/search?q=La+Rosa%27s+Floricultura+Canoas#lrd=0x951978280f98369b:0x87053e1620c3260c,1" 
            target="_blank" 
            rel="noreferrer"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Ver todas as avaliações no Google
          </a>
        </div>
      </div>
    </section>
  );
}
