# Accessibility assessment

The WCAG 2.2 AA target remains open. Computed sRGB contrast for solid pairs, rounded to two decimals, follows.

| Pair | Ratio |
|---|---:|
| #0B0B0C on #FF5500 | 6.14 |
| #FFFFFF on #FF5500 | 3.21 |
| #FF7A33 on #181819 | 6.83 |
| #A13600 on #F7F5F2 | 6.34 |
| #B9B9C1 on #202022 | 8.34 |
| #5D5D65 on #F7F5F2 | 5.99 |

Use dark text on signal orange. The ratios cover tokens, not text over photos or every inherited control. The first light pass exposed a dark lifecycle label against a dark scrim. The corrected state has explicit white text. Screen reader names and current state on the collapsed navigation have a regression test. The shortcut icons are decorative, with visible localized labels. Search reset and query history have focused tests.

Before release, check the full tab order, visibility of focus over images, menu focus restoration, zoom to 200%, VoiceOver and TalkBack, motion and transparency preferences, contrast in error and disabled states, tablet navigation reachability and keyboard occlusion. Document width alone cannot detect every clipped child.
