-- Canonical active-role boundary for existing administrative policies.
-- No new grants, role assignments or business-rule changes.
ALTER POLICY "Activation draft visibility boundary" ON public."campaigns"
  USING ((is_active OR (brand_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.user_roles
  WHERE (((user_roles.user_id = auth.uid() AND user_roles.revoked_at IS NULL)) AND ((user_roles.role)::text = 'admin'::text)))) OR (EXISTS ( SELECT 1
   FROM public.organization_members m
  WHERE ((m.organization_id = campaigns.organization_id) AND (m.user_id = auth.uid()))))));
ALTER POLICY "Admins can manage piece asset approvals" ON public."piece_asset_approvals"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
ALTER POLICY "Admins can read piece earning events" ON public."piece_earning_events"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
ALTER POLICY "Admins can read piece pool audit logs" ON public."piece_pool_audit_logs"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
ALTER POLICY "Admins can manage PromoShare draw audits" ON public."promoshare_draw_audits"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles
  WHERE (((user_roles.user_id = auth.uid() AND user_roles.revoked_at IS NULL)) AND ((user_roles.role)::text = 'admin'::text)))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.user_roles
  WHERE (((user_roles.user_id = auth.uid() AND user_roles.revoked_at IS NULL)) AND ((user_roles.role)::text = 'admin'::text)))));
ALTER POLICY "Admins can manage support ticket events" ON public."support_ticket_events"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.user_roles ur
  WHERE (((ur.user_id = auth.uid() AND ur.revoked_at IS NULL)) AND ((ur.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying, 'moderator'::character varying])::text[]))))));
ALTER POLICY "Admins can update requests" ON public."withdrawal_requests"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles
  WHERE (((user_roles.user_id = auth.uid() AND user_roles.revoked_at IS NULL)) AND ((user_roles.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying])::text[]))))));
ALTER POLICY "Admins can view all requests" ON public."withdrawal_requests"
  USING ((EXISTS ( SELECT 1
   FROM public.user_roles
  WHERE (((user_roles.user_id = auth.uid() AND user_roles.revoked_at IS NULL)) AND ((user_roles.role)::text = ANY ((ARRAY['admin'::character varying, 'master_admin'::character varying])::text[]))))));
