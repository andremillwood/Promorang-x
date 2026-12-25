CREATE OR REPLACE FUNCTION public.organization_role_rank(p_organization_id uuid, p_user_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(max(case om.role::text
    when 'owner' then 40 when 'admin' then 30 when 'manager' then 20 when 'staff' then 10 else 0 end), 0)
  from public.organization_members om
  where om.organization_id = p_organization_id and om.user_id = p_user_id;
$function$;
CREATE OR REPLACE FUNCTION public.can_manage_organization(p_organization_id uuid, p_minimum_role text DEFAULT 'manager'::text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.organization_role_rank(p_organization_id, auth.uid()) >=
    case p_minimum_role when 'owner' then 40 when 'admin' then 30 when 'manager' then 20 else 10 end;
$function$;
CREATE OR REPLACE FUNCTION public.check_is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
        AND revoked_at IS NULL
        AND role::text IN ('admin', 'master_admin')
    );
END;
$function$;
CREATE OR REPLACE FUNCTION public.check_is_master_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
        AND revoked_at IS NULL
        AND role::text = 'master_admin'
    );
END;
$function$;
CREATE OR REPLACE FUNCTION public.check_is_org_member(p_org_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_id = p_org_id
        AND user_id = auth.uid()
    );
END;
$function$;
CREATE OR REPLACE FUNCTION public.is_campaign_buyer()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select auth.uid() is not null and exists (
    select 1 from public.user_roles where user_id = auth.uid()
    and role::text in ('merchant','brand','agency','admin')
  );
$function$;


CREATE POLICY "Activation draft visibility boundary" ON public."campaigns" AS RESTRICTIVE FOR SELECT TO "authenticated" USING ((is_active OR (brand_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND ((user_roles.role)::text = 'admin'::text)))) OR (EXISTS ( SELECT 1
   FROM organization_members m
  WHERE ((m.organization_id = campaigns.organization_id) AND (m.user_id = auth.uid()))))));
CREATE POLICY "Activation plan insertion boundary" ON public."campaigns" AS RESTRICTIVE FOR INSERT TO "authenticated" WITH CHECK ((is_campaign_buyer() AND (brand_id = auth.uid()) AND (NOT is_active) AND (activation_proposal_id IS NULL) AND ((organization_id IS NULL) OR can_manage_organization(organization_id, 'manager'::text))));
CREATE POLICY "Activation plan update boundary" ON public."campaigns" AS RESTRICTIVE FOR UPDATE TO "authenticated" USING ((is_campaign_buyer() AND ((brand_id = auth.uid()) OR can_manage_organization(organization_id, 'manager'::text)))) WITH CHECK ((is_campaign_buyer() AND ((brand_id = auth.uid()) OR can_manage_organization(organization_id, 'manager'::text))));
CREATE POLICY "Brands can manage own campaigns" ON public."campaigns" AS PERMISSIVE FOR ALL TO PUBLIC USING ((auth.uid() = brand_id));
CREATE POLICY "Brands can view own campaigns" ON public."campaigns" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = brand_id));
CREATE POLICY "Buyers create their activation plans" ON public."campaigns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((is_campaign_buyer() AND (brand_id = auth.uid()) AND (NOT is_active) AND (activation_proposal_id IS NULL) AND ((organization_id IS NULL) OR can_manage_organization(organization_id, 'manager'::text))));
CREATE POLICY "Organization admins delete campaigns" ON public."campaigns" AS PERMISSIVE FOR DELETE TO "authenticated" USING (((brand_id = auth.uid()) OR can_manage_organization(organization_id, 'admin'::text)));
CREATE POLICY "Organization managers create campaigns" ON public."campaigns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((brand_id = auth.uid()) AND ((organization_id IS NULL) OR can_manage_organization(organization_id, 'manager'::text))));
CREATE POLICY "Organization managers update campaigns" ON public."campaigns" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((brand_id = auth.uid()) OR can_manage_organization(organization_id, 'manager'::text))) WITH CHECK (((brand_id = auth.uid()) OR can_manage_organization(organization_id, 'manager'::text)));
CREATE POLICY "Organization members view campaigns" ON public."campaigns" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((brand_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = campaigns.organization_id) AND (om.user_id = auth.uid()))))));
CREATE POLICY "Members can view their team" ON public."organization_members" AS PERMISSIVE FOR SELECT TO PUBLIC USING (check_is_org_member(organization_id));
CREATE POLICY "Admins can manage piece asset approvals" ON public."piece_asset_approvals" AS PERMISSIVE FOR ALL TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[])))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
CREATE POLICY "Admins can read piece earning events" ON public."piece_earning_events" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
CREATE POLICY "Users can read own piece earning events" ON public."piece_earning_events" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));
CREATE POLICY "Admins can read piece pool audit logs" ON public."piece_pool_audit_logs" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
CREATE POLICY "Admins can manage PromoShare draw audits" ON public."promoshare_draw_audits" AS PERMISSIVE FOR ALL TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND ((user_roles.role)::text = 'admin'::text))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND ((user_roles.role)::text = 'admin'::text)))));
CREATE POLICY "Users can view draw audits for their wins" ON public."promoshare_draw_audits" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM promoshare_winners w
  WHERE ((w.cycle_id = promoshare_draw_audits.cycle_id) AND (w.user_id = auth.uid())))));
CREATE POLICY "promoshare_winners_public_read" ON public."promoshare_winners" AS PERMISSIVE FOR SELECT TO PUBLIC USING (true);
CREATE POLICY "Admins can manage support ticket events" ON public."support_ticket_events" AS PERMISSIVE FOR ALL TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[])))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.user_id = auth.uid()) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
CREATE POLICY "Users can view own support ticket events" ON public."support_ticket_events" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM support_tickets st
  WHERE ((st.id = support_ticket_events.ticket_id) AND (st.user_id = auth.uid())))));
CREATE POLICY "Users can create tickets" ON public."support_tickets" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own tickets" ON public."support_tickets" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));
CREATE POLICY "Users can view their own roles" ON public."user_roles" AS PERMISSIVE FOR SELECT TO PUBLIC USING (((auth.uid() = user_id) OR check_is_admin()));
CREATE POLICY "user_roles_final_manage" ON public."user_roles" AS PERMISSIVE FOR ALL TO PUBLIC USING (check_is_master_admin());
CREATE POLICY "user_roles_final_view" ON public."user_roles" AS PERMISSIVE FOR SELECT TO PUBLIC USING (((auth.uid() = user_id) OR check_is_admin()));
CREATE POLICY "user_roles_own_view" ON public."user_roles" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));
CREATE POLICY "Admins can update requests" ON public."withdrawal_requests" AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND ((user_roles.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying])::text[]))))));
CREATE POLICY "Admins can view all requests" ON public."withdrawal_requests" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND ((user_roles.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying])::text[]))))));
CREATE POLICY "Users can create requests" ON public."withdrawal_requests" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view their own requests" ON public."withdrawal_requests" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));
