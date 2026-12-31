import type { Locale } from "./translations";

export const saveAndWinHoldCopy = {
  en:{
    status:"Availability not verified",
    description:"Current public pot availability, funding, eligibility, draw dates and settlement terms could not be verified. No pool is displayed and no participation or entry is offered here.",
    boundaryTitle:"What this means",
    boundary:"No safety, principal retention, no-loss, return, instant withdrawal or prize is guaranteed. Principal, entries, selected results and settlement require their own verified records. This information page does not accept deposits, issue entries or change any account value.",
    recordsTitle:"Existing records",
    records:"If you already have account records, review their current status. An interface balance or selected result is not proof of settlement.",
    wallet:"Review Wallet records",
    promoshare:"Review PromoShare records",
  },
  "es-419":{
    status:"Disponibilidad sin verificar",
    description:"No se pudo verificar la disponibilidad pública de fondos, la financiación, elegibilidad, fechas de sorteo ni condiciones de liquidación. No se muestran fondos ni se ofrece participación o entrada aquí.",
    boundaryTitle:"Qué significa esto",
    boundary:"No se garantiza seguridad, conservación de capital, ausencia de pérdidas, retorno, retiro inmediato ni premio. Capital, entradas, resultados seleccionados y liquidación requieren registros verificados propios. Esta página informativa no acepta depósitos, emite entradas ni cambia el valor de una cuenta.",
    recordsTitle:"Registros existentes",
    records:"Si ya tienes registros en tu cuenta, consulta su estado actual. Un saldo o resultado seleccionado no prueba liquidación.",
    wallet:"Revisa registros de Wallet",
    promoshare:"Revisa registros de PromoShare",
  },
  "pt-BR":{
    status:"Disponibilidade não verificada",
    description:"Não foi possível verificar a disponibilidade pública de fundos, financiamento, elegibilidade, datas de sorteio ou termos de liquidação. Nenhum fundo é exibido e nenhuma participação ou entrada é oferecida aqui.",
    boundaryTitle:"O que isso significa",
    boundary:"Não há garantia de segurança, retenção do principal, ausência de perdas, retorno, saque imediato ou prêmio. Principal, entradas, resultados selecionados e liquidação exigem seus próprios registros verificados. Esta página informativa não aceita depósitos, emite entradas ou altera valor na conta.",
    recordsTitle:"Registros existentes",
    records:"Se já possui registros na conta, consulte seu estado atual. Saldo exibido ou resultado selecionado não comprova liquidação.",
    wallet:"Revise registros do Wallet",
    promoshare:"Revise registros PromoShare",
  },
} satisfies Record<Locale,Record<string,string>>;
