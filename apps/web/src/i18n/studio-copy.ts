const translations: Record<string, string[]> = {
  "← Offers": ["← Ofertas", "← Ofertas"],
  "PromoCard Studio": ["Estudio PromoCard", "Estúdio PromoCard"],
  "Your return perk": ["Beneficio al volver", "Benefício de retorno"],
  Ended: ["Finalizada", "Encerrada"],
  PREVIEW: ["VISTA PREVIA", "PRÉVIA"],
  "One claim per customer. You check eligibility in person and validate the code within 30 days of the claim. Pausing stops new claims only.":
    [
      "Una por cliente. Comprueba los requisitos en persona y valida el código dentro de los 30 días posteriores a la solicitud. La pausa solo impide nuevas solicitudes.",
      "Uma por cliente. Confira os requisitos pessoalmente e valide o código em até 30 dias após a solicitação. A pausa bloqueia apenas novas solicitações.",
    ],
  "Validate a customer code": [
    "Validar código de cliente",
    "Validar código do cliente",
  ],
  "Use a merchant, brand or host account to save and activate offers.": [
    "Usa una cuenta de comercio, marca o anfitrión para guardar y activar ofertas.",
    "Use uma conta de loja, marca ou anfitrião para salvar e ativar ofertas.",
  ],
  "Merchant setup": ["Configurar comercio", "Configurar loja"],
  "Claims close": ["Solicitudes hasta", "Solicitações até"],
  "available at launch ·": ["al inicio ·", "no lançamento ·"],
  "reserved ·": ["reservadas ·", "reservadas ·"],
  redeemed: ["canjeadas", "resgatadas"],
  "Pause claims": ["Pausar solicitudes", "Pausar solicitações"],
  "I can honour this quantity and approve these terms for public release.": [
    "Puedo entregar esta cantidad y apruebo la publicación de estas condiciones.",
    "Posso atender essa quantidade e aprovo a publicação dessas condições.",
  ],
  "Resume claims": ["Reanudar solicitudes", "Retomar solicitações"],
  "Activate offer": ["Activar oferta", "Ativar oferta"],
  "Edit draft": ["Editar borrador", "Editar rascunho"],
  "Business profile": ["Perfil comercial", "Perfil comercial"],
  "My trading name": ["Mi nombre comercial", "Meu nome comercial"],
  "Trading name": ["Nombre comercial", "Nome comercial"],
  "Return perk": ["Beneficio al volver", "Benefício de retorno"],
  Terms: ["Condiciones", "Condições"],
  Finish: ["Acabado", "Acabamento"],
  "Claim limit": ["Límite de solicitudes", "Limite de solicitações"],
  "Close claims at (your local time)": [
    "Cierre de solicitudes (hora local)",
    "Fim das solicitações (hora local)",
  ],
  "Market ·": ["Mercado ·", "Mercado ·"],
  "Save draft": ["Guardar borrador", "Salvar rascunho"],
  "Saving…": ["Guardando…", "Salvando…"],
  "Your PromoCard offers": ["Tus ofertas PromoCard", "Suas ofertas PromoCard"],
  "New offer": ["Nueva oferta", "Nova oferta"],
  "Reload offers": ["Recargar ofertas", "Recarregar ofertas"],
  "Your business": ["Tu negocio", "Seu negócio"],
  "Offer terms": ["Condiciones", "Condições"],
  "Offer activated. Share the link below.": [
    "Oferta activa. Comparte el enlace.",
    "Oferta ativa. Compartilhe o link.",
  ],
  "Draft saved. Check the terms before activation.": [
    "Borrador guardado. Revisa las condiciones antes de activar.",
    "Rascunho salvo. Confira as condições antes de ativar.",
  ],
  "New claims paused.": ["Solicitudes pausadas.", "Solicitações pausadas."],
  "Could not save. Check your connection.": [
    "No se pudo guardar. Revisa tu conexión.",
    "Não foi possível salvar. Verifique sua conexão.",
  ],
  "Complete all fields and choose a future closing time.": [
    "Completa todos los campos y elige una fecha futura.",
    "Preencha os campos e escolha uma data futura.",
  ],
  ". Show your PromoCard code to the issuer within 30 days of claiming.": [
    ". Presenta tu código al comercio en un plazo de 30 días.",
    ". Apresente seu código à loja em até 30 dias.",
  ],
  active: ["activa", "ativa"],
  draft: ["borrador", "rascunho"],
  paused: ["en pausa", "em pausa"],
};
export const studioCopy = (locale: string) => (key: string) =>
  locale === "en"
    ? key
    : (translations[key]?.[locale === "es-419" ? 0 : 1] ?? key);
