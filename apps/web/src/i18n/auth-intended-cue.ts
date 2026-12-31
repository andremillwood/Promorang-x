import type { Locale } from "./translations";
type Role = "participant"|"creator"|"host"|"brand"|"merchant"|"agency"|"promoter";
export const authIntendedCue: Record<Locale,Record<Role,string>> = {
 en:{participant:"Discover and join Moments.",creator:"Create and share culture.",host:"Host Moments and welcome guests.",brand:"Plan campaigns and measure participation.",merchant:"Connect offers with customers.",agency:"Manage client activations.",promoter:"Help people discover Moments."},
 "es-419":{participant:"Descubre y participa en Moments.",creator:"Crea y comparte cultura.",host:"Organiza Moments y recibe invitados.",brand:"Planifica campañas y mide participación.",merchant:"Conecta ofertas con clientes.",agency:"Gestiona activaciones de clientes.",promoter:"Ayuda a descubrir Moments."},
 "pt-BR":{participant:"Descubra e participe de Moments.",creator:"Crie e compartilhe cultura.",host:"Organize Moments e receba convidados.",brand:"Planeje campanhas e meça participação.",merchant:"Conecte ofertas aos clientes.",agency:"Gerencie ativações de clientes.",promoter:"Ajude a descobrir Moments."}
};
