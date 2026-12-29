const en={
 title:"Paid promotion",
 description:"Paid placement booking is temporarily unavailable while payment confirmation and reporting are being verified.",
 outcome:"No purchase or payment is being requested.",
 business:"Explore business opportunities",
 admin:"Paid placement reporting",
 adminDescription:"Paid placement revenue and activation are unavailable until cleared payment and published inventory are verified.",
 adminOutcome:"A booking record is not confirmed revenue.",
 back:"Back to admin"
};
const es:typeof en={
 title:"Promoción pagada",
 description:"Las reservas de espacios pagados no están disponibles temporalmente mientras se verifican la confirmación de pagos y los informes.",
 outcome:"No se solicita ninguna compra ni pago.",
 business:"Explorar oportunidades comerciales",
 admin:"Informes de promoción pagada",
 adminDescription:"Los ingresos y la activación de espacios pagados no están disponibles hasta verificar pagos liquidados e inventario publicado.",
 adminOutcome:"Una reserva no es un ingreso confirmado.",
 back:"Volver a administración"
};
const pt:typeof en={
 title:"Promoção paga",
 description:"As reservas de espaços pagos estão temporariamente indisponíveis enquanto a confirmação de pagamentos e os relatórios são verificados.",
 outcome:"Nenhuma compra ou pagamento está sendo solicitado.",
 business:"Explorar oportunidades comerciais",
 admin:"Relatórios de promoção paga",
 adminDescription:"Receita e ativação de espaços pagos estão indisponíveis até verificar pagamentos liquidados e inventário publicado.",
 adminOutcome:"Uma reserva não é receita confirmada.",
 back:"Voltar à administração"
};
export const featuredHoldCopy=(locale:string)=>locale==="es-419"?es:locale==="pt-BR"?pt:en;
