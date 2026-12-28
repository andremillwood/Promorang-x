import type { Locale } from "./translations";

const en = {
  chunkTitle: "Couldn't load this screen",
  chunkDetail: "Reload to try again. Unsaved changes may be lost.",
  offlineDetail: "Reconnect before trying again. Your connection may still need a moment.",
  genericTitle: "Something went wrong",
  genericDetail: "Try reopening this screen. Reload only if the problem continues.",
  reload: "Reload app",
  retry: "Try again",
  home: "Go to Home",
  loading: "Loading screen",
};

export const recoveryCopy: Record<Locale, typeof en> = {
  en,
  "es-419": {
    chunkTitle: "No se pudo cargar esta pantalla",
    chunkDetail: "Recarga para intentarlo de nuevo. Los cambios sin guardar podrían perderse.",
    offlineDetail: "Vuelve a conectarte antes de intentarlo de nuevo. La conexión puede tardar un momento.",
    genericTitle: "Algo salió mal",
    genericDetail: "Intenta abrir esta pantalla de nuevo. Recarga solo si el problema continúa.",
    reload: "Recargar aplicación",
    retry: "Intentar de nuevo",
    home: "Ir a inicio",
    loading: "Cargando pantalla",
  },
  "pt-BR": {
    chunkTitle: "Não foi possível carregar esta tela",
    chunkDetail: "Recarregue para tentar novamente. Alterações não salvas podem ser perdidas.",
    offlineDetail: "Reconecte-se antes de tentar novamente. A conexão pode levar um momento.",
    genericTitle: "Algo deu errado",
    genericDetail: "Tente abrir esta tela novamente. Recarregue apenas se o problema continuar.",
    reload: "Recarregar aplicativo",
    retry: "Tentar novamente",
    home: "Ir para o início",
    loading: "Carregando tela",
  },
};
