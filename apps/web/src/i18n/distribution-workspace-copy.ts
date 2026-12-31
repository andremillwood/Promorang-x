const en = {
  promoterTitle: "Street activations", promoterDetail: "Prepare the assets assigned to you and review recorded participation.",
  assignments: "Your assignments", noAssignments: "No assignments yet", noAssignmentsDetail: "Approved assignments will appear here.", opportunities: "Find opportunities",
  assignmentsUnavailable: "Assignments are unavailable", retry: "Try again", loading: "Checking records…",
  campaignFallback: "Assigned campaign", zoneUnknown: "Zone not supplied", statusUnknown: "Status unavailable", assigned: "Assigned", active: "Active", completed: "Completed", removed: "Removed", paused: "Paused", draft: "Draft",
  qr: "Download QR", flyer: "Download flyer", qrUnavailable: "No QR asset available", archivedAssets: "Distribution assets are unavailable for closed assignments.",
  activity: "Recorded activity", clicks: "Recorded clicks", joins: "Joins", verified: "Verified actions", partial: "Some records are unavailable.", asset: "Campaign QR code",
  creatorTitle: "Creator links", creatorDetail: "Find eligible campaigns, create tracked links, then share them.", existingLinks: "Your links", available: "Available campaigns",
  linksUnavailable: "Creator links are unavailable", campaignsUnavailable: "Available campaigns are unavailable", noLinks: "No creator links yet", noLinksDetail: "Choose an available campaign to create your first tracked link.",
  noCampaigns: "No unclaimed campaigns are currently available.", linkUnavailable: "Link unavailable", claim: "Create link", creating: "Creating link…", copy: "Copy link", copied: "Link copied", copyFailed: "Couldn't copy the link. Select it manually.",
  earnings: "Earnings", earningsUnavailable: "Amounts are unavailable until currency-separated records can be verified.", terms: "Check campaign terms before sharing. Recorded actions do not guarantee earnings.",
  historicLink: "Campaign is not currently marked active.", marketingTitle: "Marketing campaigns", marketingDetail: "Plan distribution and check recorded outcomes.",
};
type Copy = typeof en;
const es: Copy = {
  promoterTitle:"Activaciones en la calle", promoterDetail:"Prepara los materiales asignados y revisa la participación registrada.",
  assignments:"Tus asignaciones", noAssignments:"Sin asignaciones todavía", noAssignmentsDetail:"Las asignaciones aprobadas aparecerán aquí.", opportunities:"Buscar oportunidades",
  assignmentsUnavailable:"Las asignaciones no están disponibles",retry:"Reintentar",loading:"Consultando registros…",
  campaignFallback:"Campaña asignada",zoneUnknown:"Zona no indicada",statusUnknown:"Estado no disponible",assigned:"Asignada",active:"Activa",completed:"Completada",removed:"Retirada",paused:"Pausada",draft:"Borrador",
  qr:"Descargar QR",flyer:"Descargar volante",qrUnavailable:"No hay un código QR disponible",archivedAssets:"Los materiales no están disponibles para asignaciones cerradas.",
  activity:"Actividad registrada",clicks:"Clics registrados",joins:"Uniones",verified:"Acciones verificadas",partial:"Algunos registros no están disponibles.",asset:"Código QR de la campaña",
  creatorTitle:"Enlaces de creador",creatorDetail:"Encuentra campañas elegibles, crea enlaces de seguimiento y compártelos.",existingLinks:"Tus enlaces",available:"Campañas disponibles",
  linksUnavailable:"Los enlaces no están disponibles",campaignsUnavailable:"Las campañas disponibles no se pudieron cargar",noLinks:"Sin enlaces de creador todavía",noLinksDetail:"Elige una campaña disponible para crear tu primer enlace.",
  noCampaigns:"No hay campañas sin reclamar disponibles.",linkUnavailable:"Enlace no disponible",claim:"Crear enlace",creating:"Creando enlace…",copy:"Copiar enlace",copied:"Enlace copiado",copyFailed:"No se pudo copiar. Selecciona el enlace manualmente.",
  earnings:"Ganancias",earningsUnavailable:"Los importes no están disponibles hasta verificar los registros por moneda.",terms:"Revisa las condiciones antes de compartir. Las acciones registradas no garantizan ganancias.",
  historicLink:"La campaña no figura como activa.",marketingTitle:"Campañas de marketing",marketingDetail:"Planifica la distribución y revisa los resultados registrados.",
};
const pt: Copy = {
  promoterTitle:"Ativações de rua",promoterDetail:"Prepare os materiais atribuídos e confira a participação registrada.",
  assignments:"Suas atribuições",noAssignments:"Ainda sem atribuições",noAssignmentsDetail:"As atribuições aprovadas aparecerão aqui.",opportunities:"Encontrar oportunidades",
  assignmentsUnavailable:"As atribuições estão indisponíveis",retry:"Tentar novamente",loading:"Consultando registros…",
  campaignFallback:"Campanha atribuída",zoneUnknown:"Zona não informada",statusUnknown:"Status indisponível",assigned:"Atribuída",active:"Ativa",completed:"Concluída",removed:"Removida",paused:"Pausada",draft:"Rascunho",
  qr:"Baixar QR",flyer:"Baixar panfleto",qrUnavailable:"Nenhum código QR disponível",archivedAssets:"Os materiais estão indisponíveis para atribuições encerradas.",
  activity:"Atividade registrada",clicks:"Cliques registrados",joins:"Adesões",verified:"Ações verificadas",partial:"Alguns registros estão indisponíveis.",asset:"Código QR da campanha",
  creatorTitle:"Links de criador",creatorDetail:"Encontre campanhas elegíveis, crie links rastreados e compartilhe.",existingLinks:"Seus links",available:"Campanhas disponíveis",
  linksUnavailable:"Links de criador indisponíveis",campaignsUnavailable:"Campanhas disponíveis indisponíveis",noLinks:"Ainda sem links de criador",noLinksDetail:"Escolha uma campanha disponível para criar seu primeiro link.",
  noCampaigns:"Não há campanhas disponíveis para reivindicar.",linkUnavailable:"Link indisponível",claim:"Criar link",creating:"Criando link…",copy:"Copiar link",copied:"Link copiado",copyFailed:"Não foi possível copiar. Selecione o link manualmente.",
  earnings:"Ganhos",earningsUnavailable:"Valores indisponíveis até verificar os registros separados por moeda.",terms:"Confira as condições antes de compartilhar. Ações registradas não garantem ganhos.",
  historicLink:"A campanha não está marcada como ativa.",marketingTitle:"Campanhas de marketing",marketingDetail:"Planeje a distribuição e confira os resultados registrados.",
};
export const distributionWorkspaceCopy = {en, "es-419":es, "pt-BR":pt};
export type DistributionWorkspaceCopy = Copy;
