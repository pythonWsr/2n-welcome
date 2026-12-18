// New ground exhibits from saved/florr-full-petal-3d-catalog (65bb2d9).
// Spans follow the site camera. Ground positions are composed for both camera aspect ratios.
export const BIOME_CATALOG = {
  garden: [
    // Bees, rocks, ants, hornets and spiders around Garden.
    { span: [116, 167], petals: [
      ['006-stinger',-18],
      ['014-pollen',18],
      ['021-honey',-30],
      ['096-wax',39],
      ['015-dandelion',-12],
      ['018-heavy',33],
      ['077-moon',9],
      ['002-light',36],
      ['024-rice',27],
      ['025-corn',21],
      ['041-soil',15],
      ['073-shovel',24],
      ['051-ant-egg',12],
      ['049-basil',21],
      ['017-antennae',15],
      ['050-orange',24],
      ['084-magic-stinger',18],
      ['012-faster',12],
      ['020-web',6],
    ] },
    // Garden’s Sewers connection: Fly, Roach and Silverfish drops.
    { span: [170, 214], petals: [
      ['052-poo',12],
      ['054-lotus',9],
      ['068-talisman-of-evasion',-3],
      ['110-clay',18],
    ] },
    // Garden’s Factory entrance: Mecha drops, Assembler and Mjölnir.
    { span: [217, 287], petals: [
      ['093-mimic',-3],
      ['094-fragment',12],
      ['098-cogwheel',-9],
      ['107-electric-web',9],
      ['095-mecha-missile',0],
      ['100-mecha-antennae',9],
      ['101-laser',3],
      ['109-sawblade',3],
      ['094-unique-mjolnir',-15],
    ] },
    // Soul Splitter models are Factory-side exhibits. Normal acquisition remains unconfirmed.
    { span: [253, 277], petals: [
      ['115-soul-splitter',-9],
      ['115_8-soul-splitter-eternal',-27],
    ] },
  ],
  desert: [
    // Beetles, Desert Centipedes, Cacti and Sandstorms, plus the Trader.
    { span: [321, 367], petals: [
      ['016-beetle-egg',-18],
      ['078-privet',-12],
      ['117-bean',-30],
      ['092-nazar',-18],
      ['023-salt',-12],
      ['047-powder',-9],
      ['086-magic-cactus',-18],
      ['089-magic-stick',-12],
      ['030-yggdrasil',-30],
      ['074-coin',-18],
    ] },
    // Fire Ant approach and its Digger spawns.
    { span: [363, 412], petals: [
      ['028-yucca',-12],
      ['037-cutter',-12],
      ['039-uranium',-21],
      ['072-disc',-12],
      ['106-triangle',-12],
      ['112-broccoli',-9],
    ] },
    // Pyramid rewards from Mummy Beetles, Tombs and Scarabs.
    { span: [414, 482], petals: [
      ['066-ankh',-24],
      ['113-lentil',-18],
      ['105-totem',-33],
      ['111-dust',0],
      ['119-fossil',-12],
      ['120-crystal-shard',0],
    ] },
  ],
  ocean: [
    // Bubbles, Shells and diving ants in the shallows.
    { span: [535, 645], petals: [
      ['013-bubble',-9],
      ['048-air',9],
      ['091-magic-bubble',-18],
      ['029-magnet',6],
      ['114-dead-leaf',-12],
    ] },
    // Crab, Jellyfish, Leech and Sponge groups along the seabed.
    { span: [649, 828], petals: [
      ['035-claw',-6],
      ['033-lightning',9],
      ['034-jelly',-15],
      ['042-fang',21],
      ['040-sponge',-9],
      ['090-coral',6],
    ] },
  ],
  jungle: [
    // Evil Centipede, Leafbug, Bush and Dark Ladybug drops.
    { span: [911, 1010], petals: [
      ['010-grapes',-18],
      ['082-blueberries',12],
      ['065-root',-27],
      ['085-magic-leaf',12],
      ['056-cotton',-12],
      ['083-magic-cotton',9],
      ['099-monstera',-21],
      ['019-yin-yang',9],
      ['038-dahlia',-12],
    ] },
    // Termite Mound and adjacent Termite Hell drops.
    { span: [1010, 1115], petals: [
      ['053-relic',-12],
      ['057-carrot',12],
      ['059-plank',-12],
      ['058-bone',21],
      ['062-rubber',-12],
      ['070-amulet',9],
    ] },
    // Wasp, Firefly and Magic Firefly drops.
    { span: [1115, 1228], petals: [
      ['063-blood-stinger',-12],
      ['009-missile',18],
      ['088-magic-missile',-6],
      ['008-wing',33],
      ['055-light-bulb',-3],
      ['069-battery',9],
      ['081-orb',-3],
    ] },
  ],
  hel: [
    // Hel players, Square and Hel Spider drops.
    { span: [1312, 1440], petals: [
      ['001-basic',-3],
      ['004-square',18],
      ['043-third-eye',0],
      ['087-magic-eye',21],
    ] },
    // Gambler and Hel variants, followed by the rare Blood Sacrifice spawn.
    { span: [1450, 1651], petals: [
      ['067-dice',-18],
      ['075-chip',12],
      ['076-card',-24],
      ['102-domino',-18],
      ['108-blood-sacrifice',-42],
    ] },
  ],
};

export function catalogPlacements() {
  return Object.entries(BIOME_CATALOG).flatMap(([region, clusters]) =>
    clusters.flatMap(({ span: [start, end], petals }) =>
      petals.map(([slug, z, axes = ['+Z', '+Y']], index) => {
        const step = (end - start) / petals.length;
        const width = 5.1 + (index % 4) * 0.42;
        const offset = region === 'garden' ? 0 : Math.sin(parseInt(slug, 10) * 2.39 + z * 0.13);
        return {
          slug, axes, region,
          x: start + (index + 0.5 + offset * 0.31) * step,
          z: z + offset * 2,
          width: width * (1 + offset * 0.055),
          tilt: offset * 0.21,
        };
      })
    )
  );
}
