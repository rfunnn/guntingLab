export interface HairstyleOption {
  id: string;
  label: string;
  emoji: string;
  description: string;
  category: string;
}

export const HAIRSTYLE_CATEGORIES = [
  'Ultra Short',
  'Short Classic',
  'Fades',
  'Classic Styled',
  'Medium Length',
  'Undercut',
  'Long Hair',
  'Curly & Textured',
  'Braids & Locs',
  'Mohawk & Punk',
  'Spiky',
  'Cultural & Specialty',
] as const;

export const HAIRSTYLES: HairstyleOption[] = [
  // ── Ultra Short ───────────────────────────────────────────────────────────────
  { id: 'buzz_cut',        label: 'Buzz Cut',          emoji: '✂️', description: 'Evenly clipped all over, guard 1–3',         category: 'Ultra Short' },
  { id: 'induction_cut',   label: 'Induction Cut',     emoji: '🪖', description: 'Near-shaved, shortest possible buzz',        category: 'Ultra Short' },
  { id: 'high_and_tight',  label: 'High & Tight',      emoji: '💂', description: 'Shaved sides, short flat top',               category: 'Ultra Short' },
  { id: 'butch_cut',       label: 'Butch Cut',         emoji: '🔲', description: 'Slightly longer buzz, natural finish',        category: 'Ultra Short' },

  // ── Short Classic ─────────────────────────────────────────────────────────────
  { id: 'crew_cut',        label: 'Crew Cut',          emoji: '💈', description: 'Short neat sides, slightly longer top',       category: 'Short Classic' },
  { id: 'ivy_league',      label: 'Ivy League',        emoji: '🎓', description: 'Longer crew cut, can be parted to one side',  category: 'Short Classic' },
  { id: 'caesar_cut',      label: 'Caesar Cut',        emoji: '👑', description: 'Short hair with horizontal fringe',           category: 'Short Classic' },
  { id: 'regulation_cut',  label: 'Regulation Cut',    emoji: '🎖️', description: 'Military-style tapered sides, neat top',     category: 'Short Classic' },
  { id: 'french_crop',     label: 'French Crop',       emoji: '🗼', description: 'Textured top with fringe, tight sides',       category: 'Short Classic' },
  { id: 'classic_taper',   label: 'Classic Taper',     emoji: '💇', description: 'Gradual taper toward neck and ears',          category: 'Short Classic' },

  // ── Fades ─────────────────────────────────────────────────────────────────────
  { id: 'short_taper',     label: 'Short Taper Fade',  emoji: '🔱', description: 'Tapered sides fading to skin',                category: 'Fades' },
  { id: 'high_skin_fade',  label: 'High Skin Fade',    emoji: '⬆️', description: 'Skin-close shave starting high at temples',   category: 'Fades' },
  { id: 'mid_fade',        label: 'Mid Fade',          emoji: '〰️', description: 'Fade starting at mid-point of head',          category: 'Fades' },
  { id: 'low_fade',        label: 'Low Fade',          emoji: '⬇️', description: 'Subtle fade just above ears and neckline',    category: 'Fades' },
  { id: 'burst_fade',      label: 'Burst Fade',        emoji: '💥', description: 'Curved fade radiating around the ear',        category: 'Fades' },
  { id: 'temple_fade',     label: 'Temple Fade',       emoji: '🏛️', description: 'Fade focusing on temples and hairline',       category: 'Fades' },
  { id: 'drop_fade',       label: 'Drop Fade',         emoji: '💧', description: 'Fade that drops behind the ear',              category: 'Fades' },
  { id: 'shadow_fade',     label: 'Shadow Fade',       emoji: '🌑', description: 'Blended gradient shadow effect',              category: 'Fades' },
  { id: 'bald_fade',       label: 'Bald Fade',         emoji: '✨', description: 'Fades completely to bare skin',               category: 'Fades' },

  // ── Classic Styled ────────────────────────────────────────────────────────────
  { id: 'side_part',       label: 'Side Part',         emoji: '📐', description: 'Neatly parted to one side, combed flat',      category: 'Classic Styled' },
  { id: 'comb_over',       label: 'Comb Over',         emoji: '🧹', description: 'Hair grown on top, combed to one side',       category: 'Classic Styled' },
  { id: 'slick_back',      label: 'Slick Back',        emoji: '💼', description: 'Smooth combed-back polished look',            category: 'Classic Styled' },
  { id: 'pompadour',       label: 'Pompadour',         emoji: '🎸', description: 'Tall swept-back voluminous top',              category: 'Classic Styled' },
  { id: 'quiff',           label: 'Quiff',             emoji: '🌟', description: 'Voluminous front swept up and back',          category: 'Classic Styled' },
  { id: 'rockabilly',      label: 'Rockabilly',        emoji: '🎵', description: "1950s greased pompadour with ducktail",       category: 'Classic Styled' },
  { id: 'line_up',         label: 'Line Up / Edge Up', emoji: '📏', description: 'Sharp geometric carved hairline',             category: 'Classic Styled' },

  // ── Medium Length ─────────────────────────────────────────────────────────────
  { id: 'textured_crop',   label: 'Textured Crop',     emoji: '🌿', description: 'Choppy textured layers with slight fringe',   category: 'Medium Length' },
  { id: 'edgar_cut',       label: 'Edgar Cut',         emoji: '🔪', description: 'Blunt horizontal fringe, high fade sides',    category: 'Medium Length' },
  { id: 'mushroom_cut',    label: 'Mushroom Cut',      emoji: '🍄', description: 'Even length around head like a mushroom cap', category: 'Medium Length' },
  { id: 'curtains',        label: 'Curtains',          emoji: '🪟', description: 'Centre-parted, falls on either side of face', category: 'Medium Length' },
  { id: 'middle_part',     label: 'Middle Part',       emoji: '✌️', description: 'Parted exactly in the center',               category: 'Medium Length' },
  { id: 'shag_cut',        label: 'Shag Cut',          emoji: '🎸', description: 'Layered, textured with curtain bangs',        category: 'Medium Length' },
  { id: 'wolf_cut',        label: 'Wolf Cut',          emoji: '🐺', description: '70s layered mullet-shag hybrid',              category: 'Medium Length' },
  { id: 'bro_flow',        label: 'Bro Flow',          emoji: '🏄', description: 'Natural hair flowing past the ears',          category: 'Medium Length' },
  { id: 'surfer_hair',     label: 'Surfer Hair',       emoji: '🌊', description: 'Tousled wavy medium length, effortless',      category: 'Medium Length' },
  { id: 'wavy_medium',     label: 'Wavy Medium',       emoji: '〰️', description: 'Natural flowing waves at medium length',      category: 'Medium Length' },
  { id: 'messy_medium',    label: 'Messy Medium',      emoji: '💫', description: 'Undone textured style with movement',         category: 'Medium Length' },

  // ── Undercut ──────────────────────────────────────────────────────────────────
  { id: 'undercut',                label: 'Classic Undercut',       emoji: '⚡', description: 'Shaved sides, longer hair on top',           category: 'Undercut' },
  { id: 'disconnected_undercut',   label: 'Disconnected Undercut',  emoji: '✂️', description: 'Dramatic contrast, no blending at sides',    category: 'Undercut' },
  { id: 'textured_undercut',       label: 'Textured Undercut',      emoji: '🔀', description: 'Undercut with choppy textured layers on top', category: 'Undercut' },
  { id: 'faded_undercut',          label: 'Faded Undercut',         emoji: '🌈', description: 'Sides fade instead of hard disconnect',       category: 'Undercut' },

  // ── Long Hair ─────────────────────────────────────────────────────────────────
  { id: 'flow',            label: 'Flow / Hockey Hair', emoji: '🏒', description: 'Longer hair curling outward past the ears',   category: 'Long Hair' },
  { id: 'long_layers',     label: 'Long Layers',        emoji: '🌊', description: 'Shoulder-length or longer with layered cuts', category: 'Long Hair' },
  { id: 'man_bun',         label: 'Man Bun',            emoji: '🎀', description: 'Long hair tied into a bun at back/top',       category: 'Long Hair' },
  { id: 'topknot',         label: 'Top Knot',           emoji: '🔝', description: 'Small bun tied at the very top of the head',  category: 'Long Hair' },
  { id: 'half_up_bun',     label: 'Half Up Bun',        emoji: '🪢', description: 'Upper half in bun, lower half falls loose',   category: 'Long Hair' },
  { id: 'feathered',       label: 'Feathered Hair',     emoji: '🪶', description: "70s layered hair swept back with feathered wings", category: 'Long Hair' },

  // ── Curly & Textured ──────────────────────────────────────────────────────────
  { id: 'curly',           label: 'Curly Natural',      emoji: '🌀', description: 'Full bouncy defined curls',                   category: 'Curly & Textured' },
  { id: 'afro',            label: 'Afro',               emoji: '⭕', description: 'Large rounded cloud of tightly coiled hair',  category: 'Curly & Textured' },
  { id: 'defined_curls',   label: 'Defined Curls',      emoji: '💫', description: 'Moisturised curls with clear curl pattern',   category: 'Curly & Textured' },
  { id: 'wash_go',         label: 'Wash & Go',          emoji: '💧', description: 'Naturally dried curls, most natural state',   category: 'Curly & Textured' },
  { id: 'coil_out',        label: 'Coil Out',           emoji: '🔄', description: 'Tightly defined coils set with product',      category: 'Curly & Textured' },
  { id: 'twist_out',       label: 'Twist Out',          emoji: '🌀', description: 'Wavy pattern from unraveled two-strand twists', category: 'Curly & Textured' },
  { id: 'hi_top_fade',     label: 'Hi-Top Fade',        emoji: '🔝', description: 'Shaved sides, tall flat afro standing straight', category: 'Curly & Textured' },
  { id: 'flat_top',        label: 'Flat Top',           emoji: '▬',  description: 'Wide afro cropped to a geometrically flat surface', category: 'Curly & Textured' },
  { id: 'jheri_curl',      label: 'Jheri Curl',         emoji: '✨', description: "1980s glossy wet-look spiral curls",          category: 'Curly & Textured' },
  { id: 'perm',            label: 'Perm / Wavy Perm',   emoji: '〰️', description: 'Chemically waved loose to medium waves',      category: 'Curly & Textured' },

  // ── Braids & Locs ─────────────────────────────────────────────────────────────
  { id: 'cornrows',          label: 'Cornrows',           emoji: '〰️', description: 'Rows braided flat against scalp going back', category: 'Braids & Locs' },
  { id: 'box_braids',        label: 'Box Braids',         emoji: '🟦', description: 'Large individual braids in box partings',    category: 'Braids & Locs' },
  { id: 'viking_braids',     label: 'Viking Braids',      emoji: '⚔️', description: 'Two thick braids swept back from temples',   category: 'Braids & Locs' },
  { id: 'senegalese_twists', label: 'Senegalese Twists',  emoji: '🌿', description: 'Long rope-like two-strand twists hanging down', category: 'Braids & Locs' },
  { id: 'kinky_twist',       label: 'Kinky Twists',       emoji: '🔀', description: 'Chunky two-strand twists with coily texture', category: 'Braids & Locs' },
  { id: 'dreadlocks',        label: 'Dreadlocks',         emoji: '🦁', description: 'Mature matted rope-like loc strands',         category: 'Braids & Locs' },
  { id: 'locs',              label: 'Starter Locs',       emoji: '🌱', description: 'Early stage dreadlocks, shorter coiled locs', category: 'Braids & Locs' },
  { id: 'two_strand_twist',  label: 'Two-Strand Twist',   emoji: '🔁', description: 'Hair twisted in two-strand rope pattern',     category: 'Braids & Locs' },

  // ── Mohawk & Punk ─────────────────────────────────────────────────────────────
  { id: 'mohawk',          label: 'Mohawk',             emoji: '🎸', description: 'Shaved sides, strip of hair standing upright', category: 'Mohawk & Punk' },
  { id: 'faux_hawk',       label: 'Faux Hawk',          emoji: '🦅', description: 'Mohawk-inspired, faded sides not shaved',      category: 'Mohawk & Punk' },
  { id: 'faded_mohawk',    label: 'Faded Mohawk',       emoji: '⚡', description: 'Mohawk strip with high skin fade sides',       category: 'Mohawk & Punk' },
  { id: 'liberty_spikes',  label: 'Liberty Spikes',     emoji: '🗽', description: 'Multiple tall sharp spikes across the head',   category: 'Mohawk & Punk' },

  // ── Spiky ─────────────────────────────────────────────────────────────────────
  { id: 'spiky',           label: 'Spiky',              emoji: '🔺', description: 'Hair gelled into multiple sharp spikes up',    category: 'Spiky' },
  { id: 'textured_spiky',  label: 'Textured Spiky',     emoji: '⚡', description: 'Casual soft spikes, natural texture not gelled', category: 'Spiky' },

  // ── Cultural & Specialty ──────────────────────────────────────────────────────
  { id: 'two_block',       label: 'Two-Block Cut',      emoji: '🇰🇷', description: 'K-pop style long textured top, shaved sides', category: 'Cultural & Specialty' },
  { id: 'bowl_cut',        label: 'Bowl Cut',           emoji: '🥣', description: 'Even length around head like inverted bowl',   category: 'Cultural & Specialty' },
  { id: 'mullet',          label: 'Mullet',             emoji: '🤘', description: 'Short top and sides, long in the back',        category: 'Cultural & Specialty' },
  { id: 'rattail',         label: 'Rattail',            emoji: '🐭', description: 'Short all over, single long strand at nape',   category: 'Cultural & Specialty' },
  { id: 'chelsea',         label: 'Chelsea Cut',        emoji: '✂️', description: 'Shaved top/sides with fringe at front',       category: 'Cultural & Specialty' },
  { id: 'blunt_cut',       label: 'Blunt Cut',          emoji: '📐', description: 'Uniform length all around, no layers',         category: 'Cultural & Specialty' },
];

export const HAIR_COLORS = [
  { id: 'black',      label: 'Black',      hex: '#1A1008' },
  { id: 'dark_brown', label: 'Dark Brown', hex: '#3D1E0A' },
  { id: 'brown',      label: 'Brown',      hex: '#7B4A2D' },
  { id: 'blonde',     label: 'Blonde',     hex: '#C8A050' },
  { id: 'ginger',     label: 'Ginger',     hex: '#B84A18' },
  { id: 'gray',       label: 'Gray',       hex: '#888898' },
];
