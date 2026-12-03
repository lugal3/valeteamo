# Emy 2D atlas handoff
Status: runtime integration candidate. Actual 57-frame PNG must be placed at src/demo/assets/emy-2d/emy-atlas.png.
Expected exact SHA-256: 168bd5b662edcaa4b05d991c707847eed99e33ecd2edeb57b46953a98b3e46aa (305232 bytes). 512×512 RGBA, 64×64 cells, 8 columns. Vite bundles it only when present. Without the file, the prior procedural sprites remain available; no missing-image network request. The external Churu overlay is not modified.
The 5 existing world poses use atlas timing when available. Extra run/sit/groom/alert/fear are registered for future use, not attached to unapproved story or AI changes. Existing proximity and wildlife interaction code remains untouched. Photo keys remain distinct. Verify actual art at game scale, feeding/despedida, picnic, orientation, reduced motion, WebKit and physical phone before merge.

## Follow-up: extended appearance
The real uploaded atlas is now present (10ae270). Emy follows Kitty after Churu, survives the existing portal, accompanies her to Luis/Vale, and follows Vale during the existing farewell. No extra narrative gate or save field. The birthday already included Emy; she now reacts to candles, rests/grooms while stationary and pauses to accept pets. Real atlas required in browser QA; no synthetic substitute. New tests pending CI and visual inspection.
