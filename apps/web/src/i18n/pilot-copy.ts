import type { Locale } from "./translations";
const en = {
  business: "Your business", label: "Illustrative campaign", heading: "PromoCard · Concept",
  coffee: "A pastry with your afternoon coffee", lunch: "A complimentary drink with lunch",
  example: "Illustration only. Assume 2,500 people reached, 250 claims and J$1,200 spent per redeemed offer.",
  question: "How many customers redeem?", sales: "Estimated gross sales before costs", action: "Plan my first promotion",
};
export const pilotCopy: Record<Locale, typeof en> = {
  en,
  "es-419": {
    business: "Tu negocio", label: "Ejemplo de campaña", heading: "PromoCard · Propuesta",
    coffee: "Un pastelito con tu café de la tarde", lunch: "Una bebida gratis con el almuerzo",
    example: "Ejemplo hipotético. Se llega a 2500 personas, 250 solicitan la oferta y cada cliente que la usa gasta J$1200.",
    question: "¿Cuántos clientes usan la oferta?", sales: "Ventas brutas estimadas antes de costos", action: "Planificar mi primera promoción",
  },
  "pt-BR": {
    business: "Seu negócio", label: "Exemplo de campanha", heading: "PromoCard · Proposta",
    coffee: "Um doce com o café da tarde", lunch: "Uma bebida grátis com o almoço",
    example: "Exemplo hipotético. A campanha alcança 2.500 pessoas, 250 solicitam a oferta e cada cliente que a usa gasta J$ 1.200.",
    question: "Quantos clientes usam a oferta?", sales: "Vendas brutas estimadas antes dos custos", action: "Planejar minha primeira promoção",
  },
};
