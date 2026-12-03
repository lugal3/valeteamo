# Emy 2D — Final feel pass
Base: ea43297. Scope: only 2D Emy; preserve 3D, classic Corazones, save schema, mandatory story targets, galaxy and Firebase.
## Findings
- Real atlas passed Chromium/WebKit at 10ae270; extended farewell failed Chromium at ea43297. Do not mark new behavior approved until retested.
- Pet used short generic meow and UI chirp; the actual purr exists in user-sprite at .655125 for 5.3 s. Epilogue Sound had no recorded samples.
- Idle and running needed state hysteresis; alert/fear were registered but unused.
## Phases
1. Baseline, reaction and farewell: activate alert/fear on audible warning, extend only the couple's farewell beats, no added narrative event or gate; bounded pursuit.
2. Affection and audio: 2.4 s reaction, real truncated/faded purr, existing meow fallback, no duplicate generic UI chirp, recorded audio in epilogue, bounded repeats.
3. Natural autonomy and locomotion: tune speed, spacing, obstacle recovery, follow/stop transitions, sit/groom when stationary, precise visual comparison and no random forced movements. Implemented initial rest cycle and run hysteresis; visual tuning pending.
4. Interaction and close-up polish: native touch/keyboard/controller priority, real cat proximity for picnic, preserve photo/couple interactions, compare close-up art/mouth anchor before changing; improve Churu sound sync and cancel lifecycle. 
5. Birthday: real proximity, responsive calm/pet/celebration variants, group photo, revisited checkpoint, optional gentle ambient meows with cooldown only if useful.
6. Validation: Chromium/WebKit real atlas, complete prologue/epilogue, reduced motion, mute/pause, state reset, no dropped progress, physical iPhone/mando test by user; compare performance. No merge/deploy without explicit approval.
## Current
Phases 1–2 candidate implemented plus initial phase 3; tests added, CI and visual acceptance pending. Prior long browser runs may still be active; use latest SHA for final verdict.

## Safety and interaction pass
Explicit safe stage/map allowlist; Emy never follows into combat or kidnapping. In the afternoon she stops following at the safe garden boundary before the orchard; peaceful epilogue is separate. A hostile event defensively removes her actor and interaction. Pet requires actual distance, active visible actor and no busy state; keyboard E/square fallback only when no primary story action; birthday uses a proximity-specific button. Churu wrapper once at first actual consumption, subtle lick cue only during progress, short purr at completion; no replay of wrapper in the world. Close-up retains original art and mouth anchor pending visual validation. New tests cover allowlist, distance and hostile reveal; latest CI pending.

## Locomotion and ground contact pass
Prior safety validation passed quick and real atlas/birthday browser jobs. Emy-only acceleration/braking, bounded speed and a single reusable foot-anchor shadow with pose-dependent width and synchronized alpha. Other followers retain their default speed. Unit and browser regression assertions added; latest CI and visual approval pending.

## Affection and social polish
A reunion greeting requires genuine separation (700 ms beyond 2.8 tiles), closeness and settled motion (320 ms), with an 18-second cooldown; disabled during dialogue, feeding, departure, danger and active petting. Existing real meow at low volume, no synthetic ambient beep. Single reusable heart over the cat follows its position, honors reduced motion, disappears in photos or unsafe scenes. Fixed double shadow opacity and premature velocity reset at short frame deltas. Added unit assertions and birthday button anti-repeat test. Pending CI and visual acceptance.

## Close-up continuity and input polish
At 4a47955 the quick and browser QA workflows passed. Actual original close-up images inspected: front-facing 512px indexed pixel art had green irises, unlike the new golden atlas. Only PLTE colors of idle/lick changed (26 entries each), blink and love intentionally unchanged. All compressed pixel indices, alpha and mouth anchor are preserved; no art redesign or changes to feeding difficulty. Lick cycle follows consumption progress rather than wall time, no whole-body wobble at contact, softer curious/happy motion, pointer-ID isolation, gamepad release after interruption, hidden-tab safeguards. Browser tests now cancel and reopen real Churu before completion; palette and timing assertions added. Latest CI pending; visual acceptance of the revised close-up still needed.

## Final QA, first correction
2844aa5 passed the unit suite including palette and feeding timing assertions, but TypeScript caught the old numeric comparison on the new boolean reaction value. Corrected the expression. Browser workflow now also triggers on close-up assets, feeding, motion policy and audio edits. No gameplay changes in this correction.

## Real Emy audio and feeding feedback
Direct individual user meow/purr recordings are fallback while combined Ogg/MP3 sprite loads. Real cat samples have bounded level correction, stronger explicit pet/feed levels, and no synthesized beep standing in for cat vocalizations. Retained original Churu sound and timing. Browser QA measures decoded clip duration, RMS/peak and real playSample success in a running context for both vocalizations; physical device listening remains pending. Close-up adds live percentage, four milestones and context-specific mouth guidance; fixed mouth coordinate/feeding duration and 512px art retained. Removed artificial lick tones. No new asset downloads beyond ~17 KB of individual recordings, existing in the repository.
