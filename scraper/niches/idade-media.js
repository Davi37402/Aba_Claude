// Nicho: Idade Média (história medieval)
const KEYWORDS = [
  // termos gerais (fortes)
  'medieval', 'mediev', 'idade média', 'idade media', 'edad media', 'moyen âge', 'moyen-âge', 'moyen age', 'mittelalter',
  'middle ages', 'dark ages', 'idade das trevas', 'edad oscura', 'feudal', 'medioevo',
  // personagens e grupos
  'cavaleir', 'caballer', 'chevalier', 'ritter', 'knight', 'templ', 'cruzad', 'croisad', 'kreuzz', 'kreuzritter', 'crusade',
  'viking', 'wikinger', 'normand', 'norman', 'saxon', 'sachsen', 'visigod', 'visigoth', 'westgot',
  'bizant', 'byzant', 'otoman', 'ottoman', 'osman', 'mongol', 'gengis', 'genghis', 'dschingis', 'sarracen', 'saracen', 'maure',
  'camponês', 'campones', 'campesin', 'paysan', 'bauer', 'peasant', 'serf', 'servo', 'vassal', 'senhor feudal', 'señor feudal', 'seigneur',
  'monge', 'monje', 'moine', 'mönch', 'monk', 'abad', 'abbey', 'abadia', 'abbaye', 'kloster', 'mosteiro', 'monasterio', 'monastère', 'monastery',
  'papa ', 'pope', 'papst', 'inquisi', 'herege', 'hereje', 'hérét', 'ketzer', 'heretic', 'bruxa', 'bruja', 'sorcière', 'hexe', 'witch',
  'carlos magno', 'carlomagno', 'charlemagne', 'karl der große', 'ricardo coração', 'coeur de lion', 'lionheart', 'löwenherz',
  'joana d', 'juana de arco', "jeanne d'arc", 'jeanne d’arc', 'joan of arc', 'saladin', 'saladino', 'el cid', 'barbarossa', 'barba ruiva',
  'william wallace', 'guillaume le conquérant', 'william the conqueror', 'átila', 'attila', 'artur', 'arthur', 'merlin', 'excalibur',
  // lugares e coisas
  'castel', 'castill', 'château', 'chateau', 'burgen', 'ritterburg', 'castle', 'catedral', 'cathédrale', 'kathedrale', 'cathedral',
  'armadura', 'armure', 'rüstung', 'armor', 'armour', 'cerco', 'asedio', 'siège', 'belagerung', 'siege', 'peste', 'plague', 'schwarze tod',
  'guerra dos cem', 'guerra de los cien', 'guerre de cent', 'hundertjährig', 'hundred years', 'reconquista', 'hastings', 'agincourt', 'azincourt',
  'século xi', 'século xii', 'século xiv', 'século xv', 'siglo xi', 'siglo xii', 'siglo xiv', 'siglo xv', 'xiie siècle', 'xiiie', 'xive', 'xve siècle',
  '12. jahrhundert', '13. jahrhundert', '14. jahrhundert', '15. jahrhundert', '12th century', '13th century', '14th century', '15th century',
  'constantinopla', 'constantinople', 'konstantinopel', 'arqueir', 'arquer', 'archer', 'bogenschütz', 'longbow', 'trebuchet', 'trabuco', 'trébuchet', 'besta ',
  'lepra', 'lèpre', 'leper', 'ordál', 'ordalie', 'ordeal', 'gottesurteil', 'justa', 'joute', 'turnier', 'jousting', 'escudeiro', 'escudero', 'écuyer', 'knappe', 'squire'
];

// Palavras genéricas: só contam junto com as fortes
const WEAK = ['rei ', 'reis ', 'rey ', 'reyes', 'roi ', 'rois ', 'könig', 'king', 'rainha', 'reina', 'reine', 'queen', 'reino', 'royaume', 'kingdom',
  'império', 'imperio', 'empire', 'reich', 'espada', 'épée', 'schwert', 'sword', 'batalha', 'batalla', 'bataille', 'schlacht', 'battle',
  'guerreir', 'guerrer', 'guerrier', 'krieger', 'warrior', 'burg', 'fortaleza', 'forteresse', 'fortress', 'duque', 'herzog', 'duke', 'conde ', 'comte', 'graf ',
  'história', 'historia', 'histoire', 'geschichte', 'history', 'antigo', 'antiguo', 'ancien', 'früher', 'ancient', 'século', 'siglo', 'siècle', 'jahrhundert', 'century'];

// Ficção/recaps (anime, manhwa, "reencarnei como…") e outros nichos
const EXCLUDE = ['reincarn', 'reencarn', 'réincarn', 'reborn', 'renac', 'renasc', 'wiedergeboren', 'manhwa', 'manga', 'anime', 'donghua', 'what if you', 'system',
  'sistema', 'système', 'cultivat', 'cultiv', 'novela', 'drama', 'minecraft', 'roblox', 'fortnite', 'gameplay', 'let\'s play'];

module.exports = {
  id: 'idade-media',
  title: 'Idade Média',
  dataDir: 'idade-media',     // data/idade-media/
  outFile: 'idade-media.html',
  theme: { font: 'Cinzel', fontWeight: 700, accentLight: '#7a4b12', accentSoftLight: '#f6ecdc', accentDark: '#e0b25c', accentSoftDark: '#2b2213' },
  keywords: KEYWORDS,
  weakKeywords: WEAK,
  excludeKeywords: EXCLUDE,
  minTitleRatio: 0.35,
  languages: {
    pt: {
      label: 'Português', gl: 'BR',
      queries: ['idade média', 'história medieval', 'como era a vida na idade média', 'documentário idade média',
        'cavaleiros medievais', 'cruzadas história', 'templários', 'castelos medievais', 'peste negra',
        'história para dormir idade média', 'reis medievais', 'vikings história', 'curiosidades idade média']
    },
    es: {
      label: 'Español', gl: 'ES',
      queries: ['edad media', 'historia medieval', 'como era la vida en la edad media', 'documental edad media',
        'caballeros medievales', 'las cruzadas', 'templarios', 'castillos medievales', 'peste negra',
        'historia para dormir edad media', 'reyes medievales', 'vikingos historia', 'curiosidades de la edad media']
    },
    fr: {
      label: 'Français', gl: 'FR',
      queries: ['moyen âge', 'histoire médiévale', 'la vie au moyen âge', 'documentaire moyen âge',
        'chevaliers médiévaux', 'les croisades', 'templiers', 'châteaux forts', 'peste noire',
        'histoire pour dormir moyen âge', 'rois de france moyen âge', 'vikings histoire']
    },
    de: {
      label: 'Deutsch', gl: 'DE',
      queries: ['mittelalter', 'mittelalter doku', 'leben im mittelalter', 'mittelalter geschichte',
        'ritter mittelalter', 'kreuzzüge', 'tempelritter', 'burgen mittelalter', 'pest mittelalter',
        'geschichte zum einschlafen mittelalter', 'wikinger doku', 'könige mittelalter']
    },
    en: {
      label: 'English', gl: 'US',
      queries: ['medieval history', 'middle ages', 'life in the middle ages', 'medieval documentary',
        'medieval knights', 'the crusades', 'knights templar', 'medieval castles', 'black death',
        'medieval history for sleep', 'boring history for sleep medieval', 'medieval kings', 'vikings history',
        'what it was like to live in medieval times', 'byzantine empire history']
    }
  }
};
