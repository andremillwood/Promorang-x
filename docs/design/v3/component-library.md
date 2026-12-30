# Component consolidation

| Need | Reuse | Decision |
|---|---|---|
| Layout | AppLayout, ExperienceShell, ParticipantWorldLayout | Extend existing rail and tabs. Keep guest and workspace wrappers separate. |
| Local search | FindOrAskEntry, DiscoveryPath, PublicDiscoverExperience | Preserve demand creation and URL filters. Guest search stays independent. |
| Category links | DiscoveryShortcuts | Home and single-result guest discovery share four translated routes. |
| Media | ParticipationLinkRow, BrandImage | Feed and directory share artwork, title, metadata and arrow. Separate sharing and saving from the destination link. |
| Event | PublicMomentDetail, MomentDetail | Share entry geometry. Keep source attribution and host actions in their own branches. |
| Access | PromoCardFace, OfferIssuancePass | The identity cover is decorative. The existing credential controls handle presentation. |
| Feedback | ExperienceLoading, QuietEmpty, native details | Keep status, recovery and expansion accessible without motion. |

Older ParticipantReference and page CSS still coexist with ParticipationPresentation. Migrate their remaining selectors when the affected route has visual coverage. Keep the existing UI button, sheet and dialog primitives. Avoid adding a second component kit.
