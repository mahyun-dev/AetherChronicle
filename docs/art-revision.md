# Art revision 3 / level-30 QA

Character identity is locked to the previously approved art: red cape and dark purple hair warrior, blonde green elf archer, purple witch-hat mage, purple hood rogue. The new PNG atlases have 8 columns × 16 rows, each cell 96×80 pixels; action order idle/walk/run/attack1, direction order down/left/right/up. Active frames per direction 4/8/8/6 (104 per class). Unused cells repeat valid frames for the fixed layout. Source art is AI-generated; connected-component alpha cleanup and feet alignment were applied, but some original source frame edges remain suspect and need visual playtesting before production approval.

The menu and loading screen use the approved illustration's upper area without baked interactive buttons or fake progress. Ten matching skill icons are replaced; six keep the existing icon rather than use mismatched artwork. The 16 existing VFX atlases are retained. The menu reports actually loaded icon/VFX counts. Runtime combat playback and motion quality must be verified in game.

New games default to level 30 with standard stat progression and 145 points. Test saves use aether_chronicle_save_test30. Restoring a test save below level 30 upgrades to the floor once. Normal mode uses the original save key and level 1. WASD walks, Shift runs. No hidden class expansion. Online presence remains off by default.
