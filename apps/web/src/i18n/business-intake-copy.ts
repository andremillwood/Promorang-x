import type { Locale } from "./translations";
import type { BusinessOutcomeId, BusinessTypeId } from "@/lib/business-outcomes";

type IntakeCopy={outcomes:Record<BusinessOutcomeId,string>;types:Record<BusinessTypeId,string>;success:string;context:string;contextNote:string;recommendationNote:string};
export const businessIntakeCopy:Record<Locale,IntakeCopy>={
 en:{
 outcomes:{"bring-people-in":"Visits, bookings, attendance","try-it":"Trial, feedback, purchase","launch":"First measurable actions","move-this":"One product, service or offer","quiet-period":"Activity in slow hours","bring-back":"Repeat visits or purchases","learn-demand":"Test before investing","word-of-mouth":"Reviews, referrals, sharing"},
 types:{place:"Restaurant, shop, venue", "consumer-brand":"Branded product or service",online:"Digital product or store",event:"Attendance or access",service:"Bookings, leads, consultations",other:"Start with your goal"},
 success:"Choose one measurable action.",
 context:"Add a few details",
 contextNote:"Optional planning inputs, not promises. Adjust them anytime.",
 recommendationNote:"A suggested route, not a guarantee. Confirm scope before launch."
 },
 "es-419":{
 outcomes:{"bring-people-in":"Visitas, reservas, asistencia","try-it":"Prueba, opinión, compra","launch":"Primeras acciones medibles","move-this":"Un producto, servicio u oferta","quiet-period":"Actividad en horas tranquilas","bring-back":"Visitas o compras repetidas","learn-demand":"Prueba antes de invertir","word-of-mouth":"Reseñas, referidos, difusión"},
 types:{place:"Restaurante, tienda, local","consumer-brand":"Producto o servicio de marca",online:"Producto digital o tienda",event:"Asistencia o acceso",service:"Reservas, contactos, consultas",other:"Empieza por tu objetivo"},
 success:"Elige una acción medible.",context:"Agrega algunos detalles",contextNote:"Datos opcionales de planificación, no promesas. Ajústalos cuando quieras.",recommendationNote:"Ruta sugerida, no garantizada. Confirma el alcance antes de lanzar."
 },
 "pt-BR":{
 outcomes:{"bring-people-in":"Visitas, reservas, presença","try-it":"Teste, opinião, compra","launch":"Primeiras ações mensuráveis","move-this":"Um produto, serviço ou oferta","quiet-period":"Movimento em horários tranquilos","bring-back":"Visitas ou compras recorrentes","learn-demand":"Teste antes de investir","word-of-mouth":"Avaliações, indicações, compartilhamento"},
 types:{place:"Restaurante, loja, espaço","consumer-brand":"Produto ou serviço de marca",online:"Produto digital ou loja",event:"Presença ou acesso",service:"Reservas, leads, consultas",other:"Comece pelo seu objetivo"},
 success:"Escolha uma ação mensurável.",context:"Adicione alguns detalhes",contextNote:"Dados opcionais de planejamento, não promessas. Ajuste quando quiser.",recommendationNote:"Rota sugerida, sem garantia. Confirme o escopo antes de lançar."
 }
};
