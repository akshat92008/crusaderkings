# Royal Cartographer UI v2 — first migration

This is an incremental implementation of the 29 November UI research, not acceptance of the entire roadmap. Existing simulation, save format, battle engine and workspace handlers are retained. The initial layer is enabled on the main page. Desktop uses a vertical domain dock; smaller screens keep the bottom dock. Existing seven destinations are preserved rather than losing independent diplomacy/economy workspaces. Crown Dispatch opens the existing realm dispatch deck; pending modal events can be reopened even after deferral. Event surfaces use existing vellum art and semantic tiers. Battle presentation retains actual deployment/live controls and uses morale/status-derived card conditions. Local system fonts avoid the original remote import; licensed bundled fonts are still outstanding.

## Verification

Run `npm test` and `npm run check`. Open `ui-gallery.html` to inspect primitive states. Browser acceptance remains required at 1280x720, 1366x768, 1920x1080, 2560x1440 and 3440x1440. Test campaign → province → dispatch → deferred event → decision → battle → result → Chronicle, keyboard focus, offline load, requests, and frame time. Do not label visual acceptance complete without screenshots and measured results.

## Outstanding

Complete asset curation (including generated button atlas inspection, dimensions/unused report), full dispatch persistence/severity ledger, contextual province/army/foreign-realm actions and causal map highlights, character/court/dynasty/economy/technology migrations, explicit five-state battle HUD, after-action and onboarding redesign, UI scaling, local licensed fonts, mobile layout and legacy CSS retirement. Existing CSS is intentionally retained until screen-level regression gates pass.
