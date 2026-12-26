import { useI18n } from "@/i18n/I18nContext";
import { momentWallCopy } from "@/i18n/moment-wall-copy";
import { useState, useRef, type FormEvent } from "react";
import { Send, Reply, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ReactionBar } from "@/components/ReactionBar";
import { PioneerBadge } from "@/components/badges/PioneerBadge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export interface Comment {
    id: string;
    user_id: string;
    content: string;
    created_at: string;
    user?: { full_name: string; avatar_url: string | null; pioneer?: boolean };
    replies?: Comment[];
    reactions?: Record<string, number>;
    userReaction?: string | null;
}
interface CommentSectionProps {
    momentId: string;
    comments: Comment[];
    currentUserId?: string;
    onAddComment?: (content: string, parentId?: string) => Promise<void>;
    onDeleteComment?: (commentId: string) => Promise<void>;
    onRetry?: () => void;
    isLoading?: boolean;
    isUnavailable?: boolean;
    errorMessage?: string;
    canInteract?: boolean;
    disabledReason?: string;
    className?: string;
}
export function CommentSection({
    comments, currentUserId, onAddComment, onDeleteComment, onRetry,
    isLoading = false, isUnavailable = false, errorMessage, canInteract = true,
    disabledReason, className,
}: CommentSectionProps) {
    const { locale } = useI18n();
    const copy = momentWallCopy[locale] || momentWallCopy.en;
    const { toast } = useToast();
    const [newComment, setNewComment] = useState("");
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [replyContent, setReplyContent] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitting = useRef(false);
    const unavailable = isUnavailable || Boolean(errorMessage);
    const wallReady = !isLoading && !unavailable;
    const canPost = Boolean(wallReady && currentUserId && canInteract && onAddComment);
    const readOnlyReason = !currentUserId ? copy.signIn : !canInteract ? (disabledReason || copy.join) : copy.readOnly;
    const reactionAllowed = Boolean(wallReady && currentUserId && canInteract);

    async function submit(event: FormEvent, parentId?: string) {
        event.preventDefault();
        const content = (parentId ? replyContent : newComment).trim();
        if (!canPost || !onAddComment || !content || submitting.current) return;
        submitting.current = true;
        setIsSubmitting(true);
        try {
            await onAddComment(content, parentId);
            if (parentId) { setReplyContent(""); setReplyingTo(null); }
            else setNewComment("");
            toast({ title: parentId ? copy.replied : copy.sent });
        } catch {
            toast({ title: parentId ? copy.replyNotSaved : copy.notSaved, description: copy.retry, variant: "destructive" });
        } finally { submitting.current = false; setIsSubmitting(false); }
    }

    async function remove(comment: Comment) {
        if (!wallReady || !currentUserId || comment.user_id !== currentUserId || !onDeleteComment || submitting.current) return;
        submitting.current = true;
        setIsSubmitting(true);
        try { await onDeleteComment(comment.id); toast({ title: copy.removed }); }
        catch { toast({ title: copy.notRemoved, description: copy.retry, variant: "destructive" }); }
        finally { submitting.current = false; setIsSubmitting(false); }
    }

    function time(value: string) {
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) return <span>{copy.unknownTime}</span>;
        const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
        return <time dateTime={date.toISOString()} title={formatter.format(date)}>{formatter.format(date)}</time>;
    }

    function thread(comment: Comment, depth = 0) {
        const name = comment.user?.full_name?.trim() || copy.member;
        const canDelete = Boolean(currentUserId && comment.user_id === currentUserId && onDeleteComment && wallReady);
        return (
            <article key={comment.id} className={cn("min-w-0 py-3", depth === 0 ? "border-b border-border" : depth <= 2 ? "ml-2 border-l border-border pl-3 sm:ml-5" : "")}>
                {/* Cap physical nesting at two levels; deeper replies share the capped lane. */}
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-sm font-medium text-foreground" aria-hidden="true">
                        {comment.user?.avatar_url ? <img src={comment.user.avatar_url} alt="" className="h-full w-full object-cover" /> : name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="break-words font-semibold text-foreground">{name}</span>
                            {comment.user?.pioneer && <PioneerBadge showText={false} className="scale-75 origin-left" />}
                            <span className="text-xs text-muted-foreground">{time(comment.created_at)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{comment.content}</p>
                        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                            <ReactionBar entityType="comment" entityId={comment.id} initialReactions={comment.reactions} userReaction={comment.userReaction} canInteract={reactionAllowed} disabledReason={readOnlyReason} size="sm" className="[&_button]:min-h-12 [&_button]:min-w-12" />
                            {canPost && <button type="button" onClick={() => { setReplyingTo(replyingTo === comment.id ? null : comment.id); setReplyContent(""); }} disabled={isSubmitting} aria-label={copy.replyLabel} className="inline-flex min-h-12 min-w-12 items-center gap-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><Reply className="h-4 w-4" aria-hidden="true"/>{copy.reply}</button>}
                            {canDelete && <button type="button" disabled={isSubmitting} onClick={() => void remove(comment)} aria-label={copy.remove} className="inline-flex min-h-12 min-w-12 items-center justify-center text-muted-foreground hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><Trash2 className="h-4 w-4" aria-hidden="true"/></button>}
                        </div>
                        {replyingTo === comment.id && canPost && <form onSubmit={(e) => void submit(e, comment.id)} className="mt-2 flex min-w-0 flex-wrap gap-2">
                            <Input aria-label={copy.writeReply} value={replyContent} onChange={(e) => setReplyContent(e.target.value)} placeholder={copy.writeReply} maxLength={1000} className="min-h-12 min-w-0 flex-1 basis-40" />
                            <Button type="submit" disabled={!replyContent.trim() || isSubmitting || !canPost} className="min-h-12">{copy.reply}</Button>
                            <Button type="button" variant="ghost" onClick={() => { setReplyingTo(null); setReplyContent(""); }} className="min-h-12">{copy.cancel}</Button>
                        </form>}
                    </div>
                </div>
                {comment.replies?.map(child => thread(child, depth + 1))}
            </article>
        );
    }

    return (
        <section className={cn("min-w-0 space-y-3", className)}>
            {canPost ? <form onSubmit={(e) => void submit(e)} className="flex min-w-0 flex-wrap items-center gap-2 border-b border-border pb-3">
                <Input aria-label={copy.write} value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={copy.write} maxLength={1000} disabled={isSubmitting} className="min-h-12 min-w-0 flex-1 basis-40"/>
                <Button type="submit" disabled={!newComment.trim() || isSubmitting || !canPost} className="min-h-12"><Send className="mr-2 h-4 w-4" aria-hidden="true"/>{copy.post}</Button>
            </form> : wallReady && <p className="text-sm text-muted-foreground">{readOnlyReason}</p>}
            {isLoading ? <p role="status" className="py-4 text-sm text-muted-foreground">{copy.loading}</p>
                : unavailable ? <div role="alert" className="border-y border-border py-4"><p className="text-sm text-muted-foreground">{copy.unavailable}</p>{onRetry && <Button type="button" variant="outline" onClick={onRetry} className="mt-3 min-h-12">{copy.retry}</Button>}</div>
                : comments.length === 0 ? <p className="py-4 text-sm text-muted-foreground">{copy.empty}</p>
                : <div>{comments.map(comment => thread(comment))}</div>}
        </section>
    );
}
export default CommentSection;
