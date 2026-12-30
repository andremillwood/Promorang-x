# Main at e5083c7dddc58876a2bd180779d4cc559f375a39

Fetched main in an isolated worktree. Original checkout fca3430c0 on codex/scene-completion-ux has unrelated edits. No dependency upgrade. Vite and Tailwind build apps/web. Expo tabs use PEOPLE_EXPERIENCE_CHROME from packages/shared. The backend and Supabase migrations own record integrity. Review HTML and alternate public pages are outside App.tsx. The legacy design doctrine is historical.

ParticipantWorldLayout owns signed-in navigation. DashboardLayout owns workspace navigation. AppLayout selects guest chrome. ParticipantReference, ParticipationPresentation, the guide, entry and card styles have divergent warm surfaces. Shared legacy typography still names DM Sans and Fraunces while production loads local Poppins. Native uses separate constants. Retain older APIs until consumers migrate.

Auth roles in lib/auth-roles.ts cover participant, creator, host, merchant, brand, agency, promoter, marketing and admin. Preserve active database grants and full operator checks. Studio names do not grant permissions. ProtectedRoute checks alone do not establish ownership. Verify server authorization separately for every operation.

Baseline Chrome fixtures cover a member session, public browse, sign-in and event detail. Partial responses can show retry states. Baseline Vitest passed 104 checks across seven suites. Mobile and desktop both render the same route tree. See evidence/before-*.

## Literal App routes and wrappers

```tsx
/ <Index />} />
/welcome <Navigate to="/" replace />} />
/strategies <AMI_Index />} />
/strategies/:id <MechanicDetail />} />
/free/:funnel <LeadMagnetFunnels />} />
/presents <PromorangPresents />} />
/nightlife <PromorangPresents />} />
/nightlife/ilhh <PromorangPresents />} />
/nightlife/encore <PromorangPresents />} />
/this-week <PromorangPresents />} />
/access <PromorangAccess />} />
/crew <PromorangCrew />} />
/passport <PromorangCrew />} />
/campaigns/arla-whip-and-cook <ArlaCampaignHub />} />
/campaigns/arla <ArlaCampaignHub />} />
/arla <ArlaCampaignHub />} />
/proposals/arla-pro <ArlaCommercialProposal />} />
/proposals/arla <ArlaCommercialProposal />} />
/proposals/midas <MidasCommercialProposal />} />
/proposals/midas-entertainment <MidasCommercialProposal />} />
/midas <MidasCommercialProposal />} />
/sponsorships/midas <MidasBrandSponsorshipProposal />} />
/proposals/midas/sponsors <MidasBrandSponsorshipProposal />} />
/brands/midas-summer-2026 <MidasBrandSponsorshipProposal />} />
/campaigns/midas <MidasWeekendCampaign />} />
/campaigns/midas-summer-weekend <MidasWeekendCampaign />} />
/midas-summer-2026 <MidasWeekendCampaign />} />
/hosts/midas <MidasHostPortal />} />
/hosts/midas-entertainment <MidasHostPortal />} />
/dashboard/hosts/midas <MidasHostPortal />} />
/dashboard/host/midas <MidasHostPortal />} />
/campaigns/:campaign <CampaignLanding />} />
/auth <AuthPage />} />
/auth/callback <AuthCallback />} />
/onboarding <Onboarding />} />
/onboarding/brand <BrandOnboarding />} />
/post-login <PostLoginRouter />} />
/join <Join />} />
/for-communities <ForCommunities />} />
/for-brands <ForBrands />} />
/solutions <SolutionsHub />} />
/business/start <BusinessStart />} />
/journey <ProtectedRoute><FunnelJourney /></ProtectedRoute>} />
/solutions/:vertical <SolutionsHub />} />
/for-creators <ForCreators />} />
/for-merchants <ForMerchants />} />
/for-agencies <ForAgencies />} />
/for-enterprise <ForEnterprise />} />
/for-causes <ForCauses />} />
/developers <ForDevelopers />} />
/for-developers <ForDevelopers />} />
/developers/keys <DeveloperConsole />} />
/developers/console <DeveloperConsole />} />
/how-it-works <HowItWorks />} />
/value-studio <ValueStudioPage />} />
/simulator <ValueStudioPage />} />
/sandbox <ValueStudioPage />} />
/what-is-promorang <WhatIsPromorang />} />
/about <AboutPromorang />} />
/learn <Help />} />
/faq <Help />} />
/scenes <Communities />} />
/scene/:slug <CanonicalSceneRedirect />} />
/action/:slug <ActionDetail />} />
/steward/dashboard <ProtectedRoute><StewardDashboard /></ProtectedRoute>} />
/merchant/actions <ProtectedRoute><MerchantActionStudio /></ProtectedRoute>} />
/merchant/acquisition <ProtectedRoute><Acquisition /></ProtectedRoute>} />
/opportunities <Acquisition />} />
/my-distribution <ProtectedRoute><Acquisition /></ProtectedRoute>} />
/sponsor-opportunities <ProtectedRoute><Acquisition /></ProtectedRoute>} />
/participate/:offer <Acquisition />} />
/my-requests <ProtectedRoute><Acquisition /></ProtectedRoute>} />
/referrals/activated <ProtectedRoute><ActivatedReferralsDashboard /></ProtectedRoute>} />
/scenes/:slug <CommunityDetail />} />
/communities <Navigate to="/scenes" replace />} />
/communities/:slug <CanonicalSceneRedirect />} />
/creators <Creators />} />
/creators/:handle <CreatorDetail />} />
/economy <EconomyConcept />} />
/economy/:concept <EconomyConcept />} />
/venue-report/:id <VenueReportTeaser />} />
/business/billing <ProtectedRoute><CommercialBilling /></ProtectedRoute>} />
/pricing <Pricing />} />
/nodes <SaveAndWin />} />
/save-and-win <SaveAndWin />} />
/membership/checkout <ProtectedRoute><MembershipCheckout /></ProtectedRoute>} />
/claim-pages <ProtectedRoute><ClaimPages /></ProtectedRoute>} />
/billing/result <ProtectedRoute><BillingResult /></ProtectedRoute>} />
/help <Help />} />
/guides <Knowledge />} />
/academy <Knowledge />} />
/playbooks <Knowledge />} />
/guides/:slug <Knowledge />} />
/support <Help />} />
/terms <Terms />} />
/privacy <Privacy />} />
/account-deletion <AccountDeletion />} />
/contact <Contact />} />
/support/tickets <ProtectedRoute><SupportTickets /></ProtectedRoute>} />
/support/tickets/:id <ProtectedRoute><SupportTicketDetail /></ProtectedRoute>} />
/rsvp/:momentId <GuestRsvp />} />
/guest-pass/:token <GuestPass />} />
/host/moments/:momentId/guests <ProtectedRoute><HostGuestOperations /></ProtectedRoute>} />
/join/participant <Navigate to="/opportunities" replace />} />
/join/venue <Navigate to="/for-merchants" replace />} />
/hosting <Hosting />} />
/host <Navigate to="/hosting" replace />} />
/why-join <Navigate to="/join" replace />} />
/propose <ProposeLanding />} />
/create <ProtectedRoute><CreateSomething /></ProtectedRoute>} />
/demand <ProtectedRoute><DemandInbox /></ProtectedRoute>} />
/create/moment <ProtectedRoute><CreateMoment /></ProtectedRoute>} />
/people <ProtectedRoute><MyPeople /></ProtectedRoute>} />
/give <ProtectedRoute><GiveSomething /></ProtectedRoute>} />
/earn <ProtectedRoute><EarnOpportunities /></ProtectedRoute>} />
/happened <ProtectedRoute><WhatHappened /></ProtectedRoute>} />
/progress <ProtectedRoute><Progress /></ProtectedRoute>} />
/card <ProtectedRoute><MyPromoCard /></ProtectedRoute>} />
/community/:tab? <ProtectedRoute><CommunityPortal /></ProtectedRoute>} />
/crews <ProtectedRoute><Crews /></ProtectedRoute>} />
/guilds <ProtectedRoute><Guilds /></ProtectedRoute>} />
/start <ProtectedRoute><StartCommunity /></ProtectedRoute>} />
/stock <ProtectedRoute><PutInventoryUp /></ProtectedRoute>} />
/home <ProtectedRoute><PeopleHome /></ProtectedRoute>} />
/today <ProtectedRoute><PeopleHome /></ProtectedRoute>} />
/drop/:slug <DropClaim />} />
/app-preview <PeopleHome />} />
/app-preview/people <MyPeople />} />
/app-preview/give <GiveSomething />} />
/app-preview/create <CreateSomething />} />
/app-preview/demand <DemandInbox />} />
/app-preview/create/moment <CreateMoment />} />
/app-preview/earn <EarnOpportunities />} />
/app-preview/happened <WhatHappened />} />
/app-preview/progress <Progress />} />
/app-preview/card <MyPromoCard />} />
/app-preview/crews <Crews />} />
/app-preview/guilds <Guilds />} />
/app-preview/start <StartCommunity />} />
/app-preview/stock <PutInventoryUp />} />
/create/campaign <ProtectedRoute><CreateCampaign /></ProtectedRoute>} />
/create/bounty <ProtectedRoute><CreateBounty /></ProtectedRoute>} />
/create-moment <Navigate to="/create/moment" replace />} />
/for-you <ProtectedRoute><ForYou /></ProtectedRoute>} />
/live <Pulse />} />
/explore <Navigate to="/discover" replace />} />
/discover <Discover />} />
/d/:slug <DiscoveryAcquisitionPage />} />
/discoveries/:slug <DiscoveryDetail />} />
/discovery/:slug <CanonicalDiscoveryRedirect />} />
/discover/moments <ExploreMoments />} />
/discover/venues <ExploreVenues />} />
/discover/rewards <ExploreRewards />} />
/discover/content <ExploreContent />} />
/radar <Navigate to="/discover/moments" replace />} />
/opportunity-radar <Navigate to="/discover/moments" replace />} />
/explore/moments <Navigate to="/discover/moments" replace />} />
/explore/venues <Navigate to="/discover/venues" replace />} />
/explore/rewards <Navigate to="/discover/rewards" replace />} />
/rewards <Navigate to="/discover/rewards" replace />} />
/explore/content <Navigate to="/discover/content" replace />} />
/events <Navigate to="/discover/moments" replace />} />
/events/:slug <CanonicalEventRedirect />} />
/momentum <Momentum />} />
/pulse <Pulse />} />
/pulse-feed <Navigate to="/live" replace />} />
/missions <WatchUnlock />} />
/missions/:id <ContentMissionDetail />} />
/watch-unlock <Navigate to="/content-drops" replace />} />
/watch-unlock/:id <ContentMissionDetail />} />
/search <Search />} />
/notifications <Activity />} />
/brands <Brands />} />
/brands/:slug <BrandProfile />} />
/merchants <Merchants />} />
/hosts <Hosts />} />
/shop <Marketplace />} />
/shop/cart <ShoppingCart />} />
/shop/category/:category <Marketplace />} />
/shop/:listingId <CommerceDetail />} />
/r/:id <PublicValueReceipt />} />
/receipts/value/:id <PublicValueReceipt />} />
/receipts/:id <ProtectedRoute><CommerceReceiptDetail /></ProtectedRoute>} />
/storefront/:merchantId <MerchantStorefront />} />
/admin/merchants <ProtectedRoute><MerchantGrowth /></ProtectedRoute>} />
/business/pilot/:pilotId <ProtectedRoute><MerchantGrowth /></ProtectedRoute>} />
/offers/promocard <ProtectedRoute><PromoCardStudio /></ProtectedRoute>} />
/offers/:id <OfferDetail />} />
/activate <ActivatePage />} />
/sprint <ReferralSprintPage />} />
/seasons/showdown <SeasonShowdownPage />} />
/merchant/coupons <MerchantCouponHub />} />
/merchant/scan <StaffScanner />} />
/staff/scanner <StaffScanner />} />
/flash-sales import.meta.env.DEV ? <GemRushPage /> : <Navigate to="/shop" replace />} />
/categories/:categorySlug <CategoryArchive />} />
/locations/:countrySlug <LocationArchive />} />
/locations/:countrySlug/:citySlug <LocationArchive />} />
/city-stewards <CityStewards />} />
/venues/:slug <VenueProfile />} />
/scout/enrichment <ProtectedRoute><ScoutEnrichment /></ProtectedRoute>} />
/scout/events <ProtectedRoute><EventScout /></ProtectedRoute>} />
/aftrhrs <PastAftrHrs />} />
/aftrhrs/ticket/:code <AftrHrsGuestTicket />} />
/aftrhrs/pass <AftrHrsPass />} />
/campaigns/aftrhrs <Navigate to="/aftrhrs" replace />} />
/moments/aftrhrs <PastAftrHrs />} />
/moments/aftrhrs/pass <AftrHrsPass />} />
/moments/aftrhrs/ambassador <ProtectedRoute><AftrHrsAmbassador /></ProtectedRoute>} />
/moments/aftrhrs/door <ProtectedRoute><AftrHrsDoor /></ProtectedRoute>} />
/admin/aftrhrs <Navigate to="/admin?tab=aftrhrs" replace />} />
/moments/:id <MomentDetail />} />
/moments/:id/record <MomentRecord />} />
/moments/:id/edit <ProtectedRoute><EditMoment /></ProtectedRoute>} />
/moments/:id/checkin <ProtectedRoute><CheckIn /></ProtectedRoute>} />
/bounties <BountyBoard />} />
/momentsapp <MomentsApp />} />
/growth <GrowthHub />} />
/campaign-intelligence <ProtectedRoute><CampaignIntelligence /></ProtectedRoute>} />
/pioneers <Pioneers />} />
/growth/pioneer <ProtectedRoute><PioneerPoints /></ProtectedRoute>} />
/growth/content <Navigate to="/content-drops" replace />} />
/growth/promoshare <Navigate to="/promoshare" replace />} />
/growth/campaigns <Navigate to="/promopush" replace />} />
/growth/referrals <ProtectedRoute><Referrals /></ProtectedRoute>} />
/growth/pieces <Navigate to="/portfolio" replace />} />
/growth/analytics <Navigate to="/dashboard/analytics" replace />} />
/growth/earnings <Navigate to="/wallet" replace />} />
/organizer <OrganizerLanding />} />
/organizer/events <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/events/new <Navigate to="/create/moment" replace />} />
/organizer/events/:id <Navigate to="/dashboard?tab=moments" replace />} />
/organizer/events/:id/attendees <Navigate to="/dashboard/participants" replace />} />
/organizer/events/:id/check-in <Navigate to="/dashboard/activity" replace />} />
/organizer/events/:id/promote <Navigate to="/promopush" replace />} />
/organizer/events/:id/analytics <Navigate to="/dashboard/analytics" replace />} />
/organizer/communities <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/scenes <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/promoters <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/revenue <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/tickets <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/settings <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/check-ins <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/organizer/analytics <ProtectedRoute><OrganizerWorkspace /></ProtectedRoute>} />
/dashboard <Dashboard />} />
/dashboard/participant <Navigate to="/dashboard" replace />} />
/dashboard/creator <Navigate to="/dashboard" replace />} />
/dashboard/host <Navigate to="/dashboard" replace />} />
/dashboard/brand <Navigate to="/dashboard" replace />} />
/dashboard/merchant <Navigate to="/dashboard" replace />} />
/dashboard/agency <Navigate to="/dashboard" replace />} />
/dashboard/moments <Navigate to="/dashboard?tab=moments" replace />} />
/dashboard/participants <Participants />} />
/dashboard/campaigns <Navigate to="/dashboard?tab=overview" replace />} />
/dashboard/venues <Navigate to="/dashboard?tab=venues" replace />} />
/dashboard/activity <Activity />} />
/dashboard/following <Following />} />
/dashboard/saved <Saved />} />
/activity <ProtectedRoute><Activity /></ProtectedRoute>} />
/saved <ProtectedRoute><Saved /></ProtectedRoute>} />
/dashboard/settings <Settings />} />
/dashboard/rewards <Navigate to="/vault" replace />} />
/wallet <ProtectedRoute><Wallet /></ProtectedRoute>} />
/promoshare <PromoShare />} />
/claim-drop <CardDropClaim />} />
/music <Music />} />
/content-drops <ContentDrops />} />
/content-drops/:id <ContentDropDetail />} />
/offers <ProtectedRoute><OfferStudio /></ProtectedRoute>} />
/dashboard/offers <ProtectedRoute><OfferStudio /></ProtectedRoute>} />
/promopush <ProtectedRoute><PromoPush /></ProtectedRoute>} />
/promopush/creator <ProtectedRoute><PromoPushCreator /></ProtectedRoute>} />
/promopush/info <PromoPushLanding />} />
/promopush/promoter <ProtectedRoute><PromoPushPromoterPortal /></ProtectedRoute>} />
/careers/:role <PromoPushCareers />} />
/go/:code <PromoPushEntry />} />
/sponsor <Navigate to="/dashboard" replace />} />
/sponsor/analytics <Navigate to="/dashboard/analytics" replace />} />
/featured <FeaturedBooking />} />
/vault <ProtectedRoute><Vault /></ProtectedRoute>} />
/memories/:id <MemoryDetail />} />
/dashboard/analytics <Analytics />} />
/dashboard/campaigns/create <Navigate to="/create/campaign" replace />} />
/dashboard/campaigns/:id <CampaignDetail />} />
/dashboard/bounties/create <Navigate to="/create/bounty" replace />} />
/dashboard/moments/create <Navigate to="/create/moment" replace />} />
/dashboard/venues/add <ProtectedRoute><AddVenue /></ProtectedRoute>} />
/dashboard/proposals <ProtectedRoute><ProposalWorkspace /></ProtectedRoute>} />
/dashboard/proposals/:id <ProtectedRoute><ActivationDetail /></ProtectedRoute>} />
/dashboard/products/add <AddProduct />} />
/dashboard/catalog <ProtectedRoute><ServiceCatalog /></ProtectedRoute>} />
/dashboard/brand/campaigns/create <Navigate to="/create/campaign" replace />} />
/dashboard/brand/hosts <HostDiscovery />} />
/dashboard/gallery <Gallery />} />
/dashboard/ugc-review <UGCReview />} />
/profile/:userId <UserProfile />} />
/profile <UserProfile />} />
/admin <AdminDashboard />} />
/admin/promoshare <PromoShareAdmin />} />
/admin/featured <FeaturedPlacementsAdmin />} />
/admin/kyc <Navigate to="/admin?tab=verification-hub" replace />} />
/marketplace <ProtectedRoute><TradingMarketplace /></ProtectedRoute>} />
/portfolio <ProtectedRoute><PiecePortfolio /></ProtectedRoute>} />
/pieces/:pieceType/:assetId <ProtectedRoute><PieceProfile /></ProtectedRoute>} />
/pieces/:pieceType/:assetId/manage import.meta.env.DEV ? <ProtectedRoute><PieceOwnerManage /></ProtectedRoute> : <Navigate to="/portfolio" replace />} />
/kyc <ProtectedRoute><KYCPage /></ProtectedRoute>} />
/liquidity <ProtectedRoute><LiquidityDashboard /></ProtectedRoute>} />
* <NotFound />} />
```
