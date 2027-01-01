// Gear care workshop: one guide per topic. Each says when to do it, how, what you need,
// and when it's a job for a ski shop instead. Written for skiers anywhere.

export type ArtKey =
  | 'calendar' | 'wax' | 'edge' | 'base' | 'binding' | 'boot' | 'skins' | 'beacon' | 'helmet'
  | 'layering' | 'clothes' | 'tools'

export type Level = 'Easy' | 'Some practice' | 'Shop job'

export type CareTopic = {
  id: string
  title: string
  art: ArtKey
  blurb: string
  level: Level
  time: string
  /** Rendered by its own component instead of the generic sections. */
  custom?: 'season' | 'wax' | 'layering'
  when?: string[]
  sections?: { title: string; items: string[]; numbered?: boolean }[]
  tools?: { name: string; note?: string; essential?: boolean }[]
  shop?: string[]
}

export const CARE_TOPICS: CareTopic[] = [
  {
    id: 'season', title: 'Season plan', art: 'calendar', level: 'Easy', time: '10 min checklists',
    blurb: 'What to check before, during and after the season, for every piece of kit.', custom: 'season',
  },
  {
    id: 'wax', title: 'Waxing', art: 'wax', level: 'Easy', time: '30 min + cooling',
    blurb: 'Hot wax at home: what to buy, the steps, and how often.', custom: 'wax',
    when: [
      'Before the season, 2–3 rounds if the skis were stored without wax.',
      'Every 3–5 ski days, or as soon as the base looks white and dry at the edges.',
      'After spring skiing on dirty snow, and once more as storage wax at the end of the season.',
    ],
    sections: [
      {
        title: 'Which wax',
        items: [
          'Go by the snow temperature printed on the packet, not the colour; every brand uses its own colours.',
          'Cold wax (about −8 °C and colder): harder, lasts on cold, abrasive snow. Warm wax (about −4 °C and warmer): softer, for spring and wet snow. An all-temperature or universal wax is a good single choice.',
          'Choose fluor-free: fluor waxes are banned in racing and being phased out for environmental reasons.',
          'A soft, cheap universal wax is ideal for cleaning (hot scraping) and for storage wax.',
        ],
      },
      {
        title: 'Signs it needs wax',
        items: [
          'The base looks white, grey or hairy, especially along the edges.',
          'The skis feel slow or sticky on flats and traverses.',
          'Water doesn’t bead on the base in spring.',
        ],
      },
    ],
  },
  {
    id: 'edges', title: 'Edges', art: 'edge', level: 'Some practice', time: '10–20 min',
    blurb: 'Keep edges sharp, smooth and rust-free; when to stone, when to file, and park detuning.',
    when: [
      'When the skis skid on hard snow or ice instead of gripping.',
      'After hitting rocks: feel for burrs (rough, raised bits of steel).',
      'A quick touch-up every few ski days keeps them sharp for much longer than rare big sharpenings.',
    ],
    sections: [
      {
        title: 'Angles, simply',
        items: [
          'Each edge has two sides: the base edge (underneath) and the side edge (along the sidewall). The angles are called base bevel and side bevel.',
          'Most skis come from the factory with a small base bevel (around 0.5–1°) and a side bevel of around 2–3°. Keep whatever your skis have; a shop can tell you.',
          'At home, only touch the side edge. Leave the base edge to a shop: it is easy to ruin and rarely needs work.',
        ],
      },
      {
        title: 'Touch-up with a stone',
        numbered: true,
        items: [
          'Lay the ski on its side (base facing you), held firmly.',
          'Wet a diamond stone and hold it flat against the side edge, in a guide if you have one set to your side angle.',
          'Make 5–10 light, even strokes from tip to tail along the whole edge.',
          'Polish with a finer (ceramic) stone or the finer side of a 2-in-1 stone.',
          'Remove burrs from rocks first with a coarse stone (gummi stone), then sharpen.',
          'Wipe the edges dry. Do both edges on both skis.',
        ],
      },
      {
        title: 'Filing',
        items: [
          'A file removes a lot of steel quickly. Only use one when edges are badly dull or damaged, always in a guide at the right angle.',
          'Every file pass shortens the edge’s life; stone often, file rarely.',
        ],
      },
      {
        title: 'Park skis',
        items: [
          'Dull the edges on the first 10–15 cm of the tip and tail with a coarse stone so they don’t catch on rails, boxes and landings.',
          'Keep them sharp underfoot so you can still hold an edge on the way to the jumps.',
        ],
      },
      {
        title: 'Rust',
        items: [
          'Surface rust comes off with a coarse stone or a gummi stone.',
          'Prevent it: wipe edges dry after skiing, and store skis with storage wax over the edges.',
        ],
      },
    ],
    tools: [
      { name: 'Diamond stone (medium/fine) or 2-in-1 diamond and ceramic', essential: true, note: 'For regular touch-ups.' },
      { name: 'Coarse or gummi stone', essential: true, note: 'Burrs, rust, detuning park edges.' },
      { name: 'Side edge guide', note: 'Holds the stone at a fixed angle; makes it much easier.' },
      { name: 'Edge file', note: 'Only for dull or damaged edges.' },
    ],
    shop: ['Base edge work, a new edge angle, or edges that are cracked or badly damaged.', 'A full tune (machine grind + edges) once a season, or after a lot of rocks.'],
  },
  {
    id: 'base', title: 'Base repair', art: 'base', level: 'Some practice', time: '15–30 min',
    blurb: 'Fill scratches and gouges; what you can fix yourself and what needs a shop.',
    when: [
      'After hitting rocks: look for scratches and gouges in the base.',
      'Fix deep ones soon: water gets into the core through a core shot (a gouge down to the wood or fibre).',
    ],
    sections: [
      {
        title: 'Filling a gouge with P-tex',
        numbered: true,
        items: [
          'Clean the gouge: remove wax and dirt with base cleaner, and trim loose, hairy base material with a sharp blade.',
          'Light a P-tex candle (outdoors or in a ventilated room) and hold it close to the base, blade or metal scraper underneath, until it drips clear instead of black and sooty.',
          'Drip it into the gouge, slightly overfilling it.',
          'Let it cool completely (10–15 minutes).',
          'Scrape it flat with a sharp metal scraper, held at an angle, in several light passes until level with the base.',
          'Wax the ski afterwards.',
        ],
      },
      {
        title: 'Better than a candle',
        items: [
          'A repair gun or repair iron with P-tex sticks melts the material cleanly and sticks much better than a candle. Worth it if you ski rocky early-season snow often.',
        ],
      },
    ],
    tools: [
      { name: 'P-tex candles or sticks', essential: true },
      { name: 'Metal scraper', essential: true, note: 'Only for scraping P-tex flat; never for wax.' },
      { name: 'Sharp knife or base trimming blade' },
      { name: 'Repair gun or repair iron', note: 'Cleaner, stronger repairs.' },
    ],
    shop: ['Core shots larger than a fingernail, damage at the edges, or long scrapes across the base.', 'A stone grind if the base is full of scratches or has gone dry and white all over.'],
  },
  {
    id: 'bindings', title: 'Bindings', art: 'binding', level: 'Shop job', time: '5 min checks',
    blurb: 'Release values, boot compatibility, and the checks you can do yourself.',
    when: [
      'Before every season, and whenever you get new boots, change weight, or ski differently.',
      'If a binding releases too easily, not at all, or feels loose.',
    ],
    sections: [
      {
        title: 'What a shop does',
        items: [
          'Sets the release value (often called DIN) from your weight, height, age, level and boot sole length.',
          'Adjusts the binding to your boot’s sole length (printed on the heel). It changes with every new pair of boots.',
          'Tests that toe and heel release correctly.',
          'Checks your boot soles match the binding: alpine, GripWalk or touring soles need a compatible binding.',
          'Only adjusts bindings still on the maker’s approved list, usually about 10 years.',
        ],
      },
      {
        title: 'Checks you can do',
        items: [
          'Screws tight; no cracks in the plastic.',
          'Brakes spring back down on both sides.',
          'Boot clicks in cleanly and the heel piece closes firmly.',
          'Clean out snow and ice before stepping in.',
          'Hybrid and touring bindings: check the walk mode switches and locks properly, and keep the toe pins free of ice.',
        ],
      },
      {
        title: 'Never',
        items: [
          'Change the release value yourself without knowing the right setting.',
          'Use boots with soles the binding isn’t made for.',
        ],
      },
    ],
    shop: ['Release settings, mounting and remounting, and any binding that doesn’t release properly.'],
  },
  {
    id: 'boots', title: 'Boots', art: 'boot', level: 'Easy', time: '5 min a day',
    blurb: 'Breaking in new boots, fixing pressure points, drying and storing.',
    when: ['Every ski day: drying. New boots: the first 3–5 days. Pressure points that don’t improve: a boot fitter.'],
    sections: [
      {
        title: 'New boots',
        items: [
          'Liners pack down over the first 3–5 days, so some tightness is normal at first.',
          'Don’t crank everything tight: loosen the lower buckles or BOA and get heel hold from the top buckles and power strap.',
          'Open the boots on every lift ride and warm up inside before your toes go numb.',
          'Wear one pair of thin ski socks, merino or synthetic, with no wrinkles. Not cotton.',
        ],
      },
      {
        title: 'Go to a boot fitter if',
        items: [
          'Toes go numb while skiing or on landings.',
          'The same spot is sore or red day after day, or pain doesn’t ease after a few days.',
          'Your heel lifts when you flex forward.',
          'A fitter can heat-mould shell and liner, punch or stretch the shell at a pressure point, add a supportive footbed, or pad the heel.',
        ],
      },
      {
        title: 'Drying',
        numbered: true,
        items: [
          'Every evening, open all buckles or the BOA and pull the tongue forward.',
          'Take the insoles out; that’s where most of the sweat sits.',
          'Dry in a warm room or on a boot dryer on low heat, never on a radiator or by a fire.',
          'Take the liners out when they’re damp, or every few days on a long trip. Tip: put the liner on your foot and step into the shell to get it back in.',
        ],
      },
      {
        title: 'Soles, buckles and storage',
        items: [
          'Replaceable toe and heel pads wear down from walking; worn soles can stop bindings releasing properly.',
          'Check buckles and straps for cracks and loose screws.',
          'Walk mode: always back in ski mode before you ski.',
          'Storage: dry, buckles closed lightly so the shell keeps its shape, at room temperature.',
        ],
      },
    ],
    tools: [{ name: 'Boot dryer', note: 'Warm air on low heat; great on trips.' }, { name: 'Thin ski socks', essential: true }],
    shop: ['Boot fitting: heat moulding, punching, footbeds, heel pads.'],
  },
  {
    id: 'skins', title: 'Skins', art: 'skins', level: 'Easy', time: '5 min',
    blurb: 'Keep the glue sticky: drying, storing and reviving climbing skins.',
    when: ['After every tour: dry them. Before the season: check the glue. When they stop sticking: clean or renew the glue.'],
    sections: [
      {
        title: 'After a tour',
        items: [
          'Fold them glue to glue, or onto the cheat sheets (the plastic liners).',
          'Dry them at room temperature, away from heat, before packing them again.',
          'Brush off ice and snow from the hair side; never dry them on a radiator.',
        ],
      },
      {
        title: 'Glue',
        items: [
          'Glue full of fluff, needles or dirt won’t hold. Clean it with a glue renewer, or have the glue replaced.',
          'In very cold weather, keep skins warm inside your jacket before putting them on.',
        ],
      },
      {
        title: 'Storage',
        items: ['With the cheat sheets on, in their bag, somewhere cool and dry over summer.'],
      },
    ],
    tools: [{ name: 'Cheat sheets', essential: true }, { name: 'Skin wax', note: 'Rub on the hairs to stop snow sticking (balling).' }, { name: 'Glue renewer or transfer sheets' }],
    shop: ['Trimming new skins to fit, or replacing the glue completely.'],
  },
  {
    id: 'avalanche', title: 'Avalanche kit', art: 'beacon', level: 'Easy', time: '10 min',
    blurb: 'Transceiver, probe, shovel and airbag: checks that make them work when it matters.',
    when: ['Before the season: test and practise. Every off-piste day: group check. After the season: batteries out.'],
    sections: [
      {
        title: 'Transceiver (beacon)',
        items: [
          'Fresh alkaline batteries at the start of the season (lithium only if the maker allows it).',
          'Update its software.',
          'Group check every day: everyone’s beacon sends and receives.',
          'Carry it close to your body, under a layer. Keep phones and radios about 20 cm away while sending, 50 cm while searching.',
          'Take the batteries out for summer.',
        ],
      },
      {
        title: 'Probe and shovel',
        items: ['Assemble both at home: no cracks, the probe cable tight, the shovel blade locks onto the handle.', 'Practise: assembling under pressure takes longer than you think.'],
      },
      {
        title: 'Airbag pack',
        items: ['Check the cartridge pressure or battery as the maker says; do a test deployment before the season if the system allows it.'],
      },
      {
        title: 'Skills',
        items: ['An avalanche course and regular search practice matter more than any gear.'],
      },
    ],
    tools: [{ name: 'Transceiver, probe, shovel', essential: true }, { name: 'Spare batteries' }],
    shop: ['A transceiver that fails its self-test or a group check.'],
  },
  {
    id: 'helmet', title: 'Helmet and goggles', art: 'helmet', level: 'Easy', time: '2 min',
    blurb: 'When to replace a helmet, and how not to ruin a goggle lens.',
    sections: [
      {
        title: 'Helmet',
        items: [
          'Replace it after any hard impact, even if it looks fine, or roughly every 5 years.',
          'Check the fit: snug, no gap between goggles and helmet on your forehead.',
          'Dry the liner after skiing; most liners come out and can be washed.',
        ],
      },
      {
        title: 'Goggles',
        items: [
          'Never wipe the inside of a wet lens: it ruins the anti-fog coating. Let it dry, then dab.',
          'Wipe the outside only with the goggle bag or a microfibre cloth.',
          'Dry them open, not in the bag.',
          'Carry a low-light lens for flat light, or use a photochromic lens.',
        ],
      },
    ],
  },
  {
    id: 'layering', title: 'Dress for the conditions', art: 'layering', level: 'Easy', time: 'Every morning',
    blurb: 'What to wear from the skin out for cold, storm, spring and touring days.', custom: 'layering',
  },
  {
    id: 'clothing', title: 'Clothing care', art: 'clothes', level: 'Easy', time: 'A few times a season',
    blurb: 'Washing and reproofing shells, down and merino so they keep working.',
    sections: [
      {
        title: 'Shell jackets and pants',
        items: [
          'Wash a few times a season with a technical wash, never fabric softener.',
          'Tumble dry on low afterwards: heat brings back the water repellency.',
          'Reproof with a spray or wash-in proofer when water stops beading and the fabric darkens.',
        ],
      },
      {
        title: 'Down and synthetic insulation',
        items: ['Wash rarely, with a down wash. Dry on low with two tennis balls until completely dry.', 'Store loose, not compressed.'],
      },
      {
        title: 'Merino',
        items: ['Air it out between days; it resists smells, so you can wear it several days.', 'Wash cool on a wool cycle and dry flat, no dryer.'],
      },
      {
        title: 'Gloves',
        items: ['Dry inside out at room temperature, never on a radiator.', 'Treat leather gloves with glove wax now and then.'],
      },
    ],
    tools: [{ name: 'Technical wash', essential: true }, { name: 'Wash-in or spray proofer' }, { name: 'Down wash' }, { name: 'Glove wax' }],
  },
  {
    id: 'tools', title: 'Your workshop', art: 'tools', level: 'Easy', time: 'Once',
    blurb: 'Everything you need to look after your kit, what to buy first, and where.',
    sections: [
      {
        title: 'Where to buy',
        items: [
          'Ski shops: the best advice, they can check your setup, and they do the shop jobs (grinds, bindings, boot fitting).',
          'Sports chains: waxes, scrapers, brushes, stones and waxing kits in winter.',
          'Online ski and outdoor stores: the widest range of waxes, irons, vises and tuning tools.',
          'Hardware stores: trestles, extension cords, towels, cardboard.',
          'Tip: a waxing kit often bundles wax, scraper and brush in one box.',
        ],
      },
      {
        title: 'Do it yourself vs. a ski shop',
        items: [
          'Yourself: waxing, edge touch-ups, small base repairs, drying and storing, skin and clothing care, daily checks.',
          'Ski shop: release settings and mounting, stone grinds and full tunes, core shots, base edge work, boot fitting.',
        ],
      },
    ],
    tools: [
      { name: 'Glide wax (fluor-free)', essential: true },
      { name: 'Waxing iron', essential: true, note: 'Or an old clothes iron with no steam holes.' },
      { name: 'Plastic scraper', essential: true },
      { name: 'Nylon brush', essential: true },
      { name: 'Two trestles or a ski vise', essential: true },
      { name: 'Rubber band for the brakes', essential: true },
      { name: '2-in-1 diamond and ceramic stone', essential: true },
      { name: 'Coarse or gummi stone' },
      { name: 'Side edge guide' },
      { name: 'Brass brush', note: 'Opens the base structure before nylon.' },
      { name: 'Scraper sharpener', note: 'Or fine sandpaper on a flat table.' },
      { name: 'P-tex candles or repair gun' },
      { name: 'Metal scraper', note: 'For P-tex only.' },
      { name: 'Boot dryer' },
      { name: 'Technical wash and proofer' },
    ],
  },
]

export const topicById = (id: string | null) => CARE_TOPICS.find((t) => t.id === id)
