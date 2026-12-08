# Equipment appearance v1

The four current class sprites have clothing and weapons baked into each frame. V1 supplies separate, frame-synchronized material overlays for 14 existing helmets, armors, gloves, boots and belts. It preserves the base silhouette and is not yet a fully detachable paper-doll body. Weapons and jewelry retain their existing appearance until dedicated base-body and geometry atlases are authored.

## Add a dedicated atlas

Add a transparent PNG with 8 columns and 12 rows of 96×80 frames (768×960 total), aligned to the class atlas. Row order: idle/down,left,right,up; run/down,left,right,up; attack1/down,left,right,up. Register the relative PNG path under `appearanceAtlases` in the corresponding equipment data entry, e.g. `{"warrior":"assets/images/equipment/warrior/armor_leather.png"}`. The authored overlay takes precedence over the material fallback. The five supported slots are composited in armor, boots, gloves, belt, helmet order.

Textures are created only for equipped layers and released on equip changes, class changes and scene shutdown. No pixel processing occurs during steady-state animation. Save files need no migration; restoration reads equipped IDs directly.

Run `npm test` for material and regeneration unit tests. Browser rendering, visual quality and production build still require a runtime smoke test.
