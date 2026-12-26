import type { Locale } from "./translations";
const en = {
  write: "Add to the Moment Wall…", reply: "Reply", writeReply: "Write a reply…", post: "Post", remove: "Delete post",
  sent: "Posted to the Moment Wall", replied: "Reply posted", removed: "Post removed",
  notSaved: "Post not saved", replyNotSaved: "Reply not saved", notRemoved: "Post not removed",
  unavailable: "The Moment Wall could not be loaded.", retry: "Try again", loading: "Loading the Moment Wall…",
  empty: "No posts yet.", member: "Promorang member", unknownTime: "Time unavailable",
  signIn: "Sign in to post.", join: "Join this Moment to post on its Wall.", readOnly: "Posting is unavailable.", cancel: "Cancel reply", replyLabel: "Reply to post",
};
type Copy = typeof en;
const es: Copy = {
  write: "Escribe en el muro del Moment…", reply: "Responder", writeReply: "Escribe una respuesta…", post: "Publicar", remove: "Eliminar publicación",
  sent: "Publicado en el muro del Moment", replied: "Respuesta publicada", removed: "Publicación eliminada",
  notSaved: "Publicación no guardada", replyNotSaved: "Respuesta no guardada", notRemoved: "Publicación no eliminada",
  unavailable: "No se pudo cargar el muro del Moment.", retry: "Intentar de nuevo", loading: "Cargando el muro del Moment…",
  empty: "Aún no hay publicaciones.", member: "Miembro de Promorang", unknownTime: "Hora no disponible",
  signIn: "Inicia sesión para publicar.", join: "Únete a este Moment para publicar en su muro.", readOnly: "No se puede publicar.", cancel: "Cancelar respuesta", replyLabel: "Responder a la publicación",
};
const pt: Copy = {
  write: "Escreva no mural do Moment…", reply: "Responder", writeReply: "Escreva uma resposta…", post: "Publicar", remove: "Excluir publicação",
  sent: "Publicado no mural do Moment", replied: "Resposta publicada", removed: "Publicação removida",
  notSaved: "Publicação não salva", replyNotSaved: "Resposta não salva", notRemoved: "Publicação não removida",
  unavailable: "Não foi possível carregar o mural do Moment.", retry: "Tentar novamente", loading: "Carregando o mural do Moment…",
  empty: "Ainda não há publicações.", member: "Membro do Promorang", unknownTime: "Horário indisponível",
  signIn: "Entre para publicar.", join: "Participe deste Moment para publicar no mural.", readOnly: "Não é possível publicar.", cancel: "Cancelar resposta", replyLabel: "Responder à publicação",
};
export const momentWallCopy: Record<Locale,Copy> = { en, "es-419": es, "pt-BR": pt };
