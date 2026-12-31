import type { Locale } from "./translations";
const en = {
    link: "The Link", publicProfile: "Your public profile", myProfile: "My profile", manual: "Select the link to copy it manually.", inviteManual: "Select the invite code to copy it manually.",
    share: "Share", vault: "My Vault", copied: "Profile link copied.", copyLink: "Copy profile link",
    hosted: "Hosted", checkedIn: "Checked in", sections: "Profile activity",
    reviews: "({count})", unavailable: "Profile unavailable", countsUnavailable: "Profile counts unavailable.",
    retry: "Try again", sectionUnavailable: "Could not load this activity.",
    noHosted: "No public Moments yet.", noAttended: "No checked-in Moments yet.", noSaved: "No saved Moments yet.",
};
export const profileWorkspaceCopy: Record<Locale, typeof en> = {
    en,
    "es-419": {
        link: "The Link", publicProfile: "Tu perfil público", myProfile: "Mi perfil", manual: "Selecciona el enlace para copiarlo manualmente.", inviteManual: "Selecciona el código para copiarlo manualmente.",
    share: "Compartir", vault: "Mi Vault", copied: "Enlace del perfil copiado.", copyLink: "Copiar enlace del perfil",
        hosted: "Organizados", checkedIn: "Asistencias", sections: "Actividad del perfil",
        reviews: "({count})", unavailable: "Perfil no disponible", countsUnavailable: "Recuentos no disponibles.",
        retry: "Reintentar", sectionUnavailable: "No se pudo cargar la actividad.",
        noHosted: "Aún no hay Momentos públicos.", noAttended: "Aún no hay asistencias registradas.", noSaved: "Aún no hay Momentos guardados.",
    },
    "pt-BR": {
        link: "The Link", publicProfile: "Seu perfil público", myProfile: "Meu perfil", manual: "Selecione o link para copiá-lo manualmente.", inviteManual: "Selecione o código para copiá-lo manualmente.",
    share: "Compartilhar", vault: "Meu Vault", copied: "Link do perfil copiado.", copyLink: "Copiar link do perfil",
        hosted: "Realizados", checkedIn: "Presenças", sections: "Atividade do perfil",
        reviews: "({count})", unavailable: "Perfil indisponível", countsUnavailable: "Contagens indisponíveis.",
        retry: "Tentar novamente", sectionUnavailable: "Não foi possível carregar a atividade.",
        noHosted: "Nenhum Momento público ainda.", noAttended: "Nenhuma presença registrada.", noSaved: "Nenhum Momento salvo ainda.",
    },
};
