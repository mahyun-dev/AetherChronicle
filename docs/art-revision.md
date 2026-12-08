# Art revision 3 / level-30 QA

Keep existing character identity: red-cape dark-haired warrior, blonde green elf archer, purple witch-hat mage, purple hood rogue. New atlas: 96×80 cells, 8 columns and 16 rows. Actions idle, walk, run, attack1; directions down/left/right/up; frames 4/8/8/6. Optional new art package must be extracted under the repository root and committed before assets/config/art-v3.json is enabled. Old art is kept active until binary assets are present. Menu uses separate interactive controls, never baked button labels or static progress.

New game defaults to level 30 with standard stat progression and 145 points. Test saves use aether_chronicle_save_test30. Main menu switches to normal mode (level 1, old save key). WASD walks, Shift runs. Title reports loaded VFX and skill icon counts. Online mode remains a separate, disabled presence preview.
