# Skill cast VFX atlases
16 separate transparent sprite sheets, 4 columns, row-major frame order. Dash and shield use dedicated source sheets at 128px per frame. The other 14 sheets are extracted from the approved concept family (64px per frame, visibly overlapping cells omitted; short fade tails added). They are initial integration assets, not native 512px production art. Each PNG's Git blob hash is recorded in VFXAtlases.js.

The pooled image renderer uses additive blending, existing cast durations, direction on directional sprites and a lightweight procedural ground ring. Missing atlases fall back to the prior procedural renderer. Existing individual skill hit/projectile effects remain unchanged; these are supplementary cast animations. Build and in-game visual checks are still needed.
