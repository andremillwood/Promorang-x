import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import React, { useState } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Building2, Globe, Mail } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { consumePostAuthNext, sanitizePostAuthNext } from '@/lib/post-auth-next';
import { useCreateUserPreferences, useUserPreferences } from '@/hooks/useUserPreferences';


export default function BrandOnboarding() {
  const { t: webT } = useWebI18n();
    const { user, activeRole, loading: authLoading, refreshWorkspaceContext, setActiveRole } = useAuth();
 const [params]=useSearchParams();
 const preferences=useUserPreferences();
 const requestedType=params.get("type");
 const [workspaceCreated,setWorkspaceCreated]=useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const createPreferences = useCreateUserPreferences();
    const [formData, setFormData] = useState({
        name: '',
        type: requestedType === 'merchant' || requestedType === 'agency' ? requestedType : 'brand',
        industry: '',
        website: '',
        contact_email: user?.email || ''
    });

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if(!workspaceCreated){
 const { error } = await supabase.rpc("create_organization_workspace", {
                p_name: formData.name,
                p_type: formData.type,
                p_industry: formData.industry || null,
                p_website: formData.website || null,
                p_contact_email: formData.contact_email || null,
            });
            if (error) throw error;
 setWorkspaceCreated(true);
 }

            // The preferences row is the durable onboarding receipt used by
            // post-login routing. Business setup must create it as well.
            if(preferences.isError) throw new Error(webT("activation.setupFailed"));
 if(!preferences.data) await createPreferences.mutateAsync({
                preferred_categories: [],
                lifestyle_tags: [],
                preferred_times: [],
                notification_enabled: false,
            });

            toast({
                title: "Brand account ready",
                description: `${formData.name} is ready to continue the programme you were shaping.`,
            });

            await refreshWorkspaceContext();
            setActiveRole(activeRole==='host' && formData.type==='merchant' ? 'host' : formData.type as 'brand'|'merchant'|'agency');

            // Resume the exact commercial job when onboarding interrupted an outcome brief.
            navigate(sanitizePostAuthNext(params.get('next')) || consumePostAuthNext() || '/business/start?resume=1');

        } catch (error: unknown) {
            toast({
                title: webT("kyc.error"),
                description: error instanceof Error ? error.message : "We couldn't create this workspace. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    if(authLoading || preferences.isLoading) return <main role="status">{webT("onboarding.loading")}</main>;
 if(!user)return <Navigate replace to={`/auth?next=${encodeURIComponent("/onboarding/brand?"+params.toString())}`}/>;
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <div className="max-w-md w-full space-y-8">
                <div className="text-center space-y-2">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                        <Sparkles className="w-6 h-6 text-primary" />
                    </div>
                    <h1 className="text-3xl font-bold font-serif">Set up your business workspace</h1>
                    <p className="text-muted-foreground">
                        Give PROMORANG the minimum business details needed to continue the outcome you already chose.
                    </p>
                </div>

                <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
                    <form onSubmit={handleSubmit}>
                        <CardHeader>
                            <CardTitle>Brand Details</CardTitle>
                            <CardDescription>This setup should not make you repeat the business problem or programme choices you already made.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Organization Name</Label>
                                <div className="relative">
                                    <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="name"
                                        placeholder="Blue Mountain Coffee Co."
                                        className="pl-9"
                                        value={formData.name}
                                        onChange={(e) => handleChange('name', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="type">Account Type</Label>
                                <Select
                                    value={formData.type}
                                    onValueChange={(val) => handleChange('type', val)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={webT("web.selectType")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="brand">Brand (I want to run activations)</SelectItem>
                                        <SelectItem value="merchant">Venue or merchant (I host participation)</SelectItem>
                                        <SelectItem value="agency">Agency (I manage brand campaigns)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="industry">Industry</Label>
                                <Input
                                    id="industry"
                                    placeholder="e.g. Food & beverage, music, retail, hospitality"
                                    value={formData.industry}
                                    onChange={(e) => handleChange('industry', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="website">{webT("brandProfilePage.website")}</Label>
                                <div className="relative">
                                    <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="website"
                                        placeholder="https://example.com"
                                        className="pl-9"
                                        value={formData.website}
                                        onChange={(e) => handleChange('website', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Business Email</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="contact@example.com"
                                        className="pl-9"
                                        value={formData.contact_email}
                                        onChange={(e) => handleChange('contact_email', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" className="w-full" variant="hero" disabled={loading}>
                                {loading ? webT("promoPush.generatingButton") : "Continue to my workspace"}
                            </Button>
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </div>
    );
}
