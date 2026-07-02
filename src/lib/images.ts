import heroBouquet from "@/assets/hero-bouquet.jpg";
import catBuques from "@/assets/cat-buques.jpg";
import catArranjos from "@/assets/cat-arranjos.jpg";
import catCestas from "@/assets/cat-cestas.jpg";

export const productImages: Record<string, string> = {
  "buque-tradicional-6-rosas": heroBouquet,
  "buque-tradicional-12-rosas": heroBouquet,
  "buque-tradicional-24-rosas": heroBouquet,
  "buque-3-rosas-ferrero": heroBouquet,
  "buque-3-rosas": heroBouquet,
  "buque-rosas-coloridas": catBuques,
  "arranjo-girassois": catArranjos,
  "arranjo-flores-mistas": catArranjos,
  "cesta-cafe-da-manha-classica": catCestas,
  "cesta-chocolates-premium": catCestas,
};

export const categoryImages: Record<string, string> = {
  buques: catBuques,
  arranjos: catArranjos,
  cestas: catCestas,
  ocasioes: heroBouquet,
};

export { heroBouquet };
