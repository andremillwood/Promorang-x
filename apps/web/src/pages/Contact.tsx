import { contactInquiryMessage, contactSubject } from "../lib/commercial";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, ArrowRight, Send, CheckCircle2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import SEO from "@/components/SEO";
import { trackMetaEvent } from "@/components/MetaPixel";
import { useI18n } from "@/i18n/I18nContext";
import { publicConversionCopy } from "@/i18n/public-conversion-copy";
import "@/components/marketing/PublicProductIntro.css";
import "@/components/marketing/PublicConversion.css";
import "./PublicServiceEditorial.css";

const ContactPage = () => {
    const { t, locale } = useI18n();
    const c = publicConversionCopy[locale] || publicConversionCopy.en;
    const [submitted, setSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const {search,state:routeState} = useLocation();
    const inquiry = contactSubject(search, locale);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        topic: inquiry ? "partnership" : "general",
        subject: inquiry,
        message: contactInquiryMessage(search, locale, routeState?.venueReviewName),
    });

    const handleChange = (field: keyof typeof formData, value: string) => {
        setFormData((current) => ({ ...current, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const apiBase = import.meta.env.VITE_API_URL || "https://api.promorang.co";
            const response = await fetch(`${apiBase}/api/email/contact`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    first_name: formData.firstName,
                    last_name: formData.lastName,
                    email: formData.email,
                    topic: formData.topic,
                    subject: formData.subject,
                    message: formData.message,
                }),
            });

            const payload = await response.json().catch(() => ({}));
            const acceptedId = payload?.result?.messageId;
            if (!response.ok || payload.success !== true || payload?.result?.success !== true || typeof acceptedId !== "string" || !acceptedId.trim() || /^mock-email-id-/i.test(acceptedId)) {
                throw new Error(payload.error || t("contact.failed"));
            }

            trackMetaEvent("Lead", {
                content_name: "Contact form",
                lead_type: formData.topic,
            });
            setSubmitted(true);
        } catch (sendError) {
            setError(sendError instanceof Error ? sendError.message : t("contact.failed"));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="public-product-v3 public-conversion-v3 participation-surface editorial-contact">
            <SEO title={t("contact.title")} description={t("contact.copy")} />
            <div className="public-product-wrap">
                <header className="conversion-contact-header">
                    <h1>{t("contact.title")}</h1>
                    <Link className="public-product-secondary" to="/support/tickets">{c.supportLink}<ArrowRight size={16} aria-hidden/></Link>
                </header>
                <div className="conversion-contact-grid">
                    <section id="contact-form" aria-labelledby="contact-form-title" className="conversion-contact-card">
                        <h2 id="contact-form-title" className="sr-only">{c.messageTitle}</h2>
                            {submitted ? (
                                <div className="text-center py-8" role="status">
                                    <div className="h-16 w-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <CheckCircle2 className="w-10 h-10" />
                                    </div>
                                    <h3 className="text-2xl font-bold mb-2">{t("contact.sent")}</h3>
                                    <p className="text-muted-foreground mb-8">
                                        {t("contact.sentCopy")}
                                    </p>
                                    <Button variant="outline" onClick={() => setSubmitted(false)}>
                                        {t("contact.another")}
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    {error && (
                                        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                                            {error}
                                        </div>
                                    )}
                                    <div className="conversion-name-grid grid sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label htmlFor="first-name" className="text-sm font-semibold">{t("contact.firstName")}</label>
                                            <Input
                                                id="first-name" autoComplete="given-name"
                                                value={formData.firstName}
                                                onChange={(event) => handleChange("firstName", event.target.value)}

                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="last-name" className="text-sm font-semibold">{t("contact.lastName")}</label>
                                            <Input
                                                id="last-name" autoComplete="family-name"
                                                value={formData.lastName}
                                                onChange={(event) => handleChange("lastName", event.target.value)}

                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="contact-email" className="text-sm font-semibold">{t("contact.email")}</label>
                                        <Input
                                            id="contact-email" autoComplete="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(event) => handleChange("email", event.target.value)}

                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="topic" className="text-sm font-semibold">{t("contact.topic")}</label>
                                        <select
                                            id="topic"
                                            value={formData.topic}
                                            onChange={(event) => handleChange("topic", event.target.value)}
                                            className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        >
                                            <option value="general">{c.general}</option>
                                            <option value="support">{c.support}</option>
                                            <option value="partnership">{c.partnership}</option>
                                            <option value="billing">{c.billing}</option>
                                            <option value="safety">{c.safety}</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="subject" className="text-sm font-semibold">{t("contact.subject")}</label>
                                        <Input
                                            id="subject"
                                            value={formData.subject}
                                            onChange={(event) => handleChange("subject", event.target.value)}

                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="message" className="text-sm font-semibold">{t("contact.message")}</label>
                                        <Textarea
                                            id="message"
                                            value={formData.message}
                                            onChange={(event) => handleChange("message", event.target.value)}

                                            className="contact-message-input"
                                            required
                                        />
                                    </div>
                                    <Button type="submit" className="conversion-submit w-full h-12" disabled={isSubmitting}>
                                        <Send className="w-4 h-4 mr-2" />
                                        {isSubmitting ? t("contact.sending") : t("contact.send")}
                                    </Button>
                                </form>
                            )}
                    </section>
                    <aside className="conversion-contact-aside">
                        <div><Mail size={23} aria-hidden/><h2>{t("contact.emailUs")}</h2><a href="mailto:support@promorang.co">support@promorang.co</a></div>
                    </aside>
                </div>
            </div>
        </main>
    );
};

export default ContactPage;
