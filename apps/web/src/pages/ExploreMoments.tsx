import {useAuth} from "@/contexts/AuthContext";
import {PublicMomentsExperience} from "@/components/discovery/PublicMomentsExperience";
import {Skeleton} from "@/components/ui/skeleton";

export default function ExploreMoments(){
 const {user,loading}=useAuth();
 if(loading)return <main className="participation-surface moments-directory min-h-screen" aria-busy="true"><div className="moments-directory-inner"><Skeleton className="h-8 w-36"/><Skeleton className="mt-4 h-12 w-full"/><Skeleton className="mt-5 aspect-[1.72] w-full rounded-xl"/></div></main>;
 return <PublicMomentsExperience signedIn={Boolean(user)}/>;
}
