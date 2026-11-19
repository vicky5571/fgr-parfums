import type { NoteStory } from '../types/index.ts';

type StoryRow = [note: string, layer: NoteStory['layer'], tagline: string, paragraph: string];

function build(rows: StoryRow[]): NoteStory[] {
  return rows.map(([note, layer, tagline, paragraph]) => ({ note, layer, tagline, paragraph }));
}

export const MOCK_NOTE_STORIES: Record<string, NoteStory[]> = {
  'prod-sello-cendana': build([
    ['Cardamom', 'top', 'Kapulaga membuka pintu', 'Pedas hijau yang segar menyambut sebelum kayu sakral mulai bercerita. Sensasi hangat di tengah pagi yang masih tenang.'],
    ['Bergamot', 'top', 'Cahaya sitrus di ujung pagi', 'Kulit jeruk bergamot memberi kilau singkat, menyeimbangkan kehangatan damar yang segera menyusul.'],
    ['Iris', 'middle', 'Serbuk halus di tengah doa', 'Iris menghadirkan kelembutan berdebu seperti karpet bunga yang dihamparkan perlahan.'],
    ['Violet Leaf', 'middle', 'Hijau daun setelah hujan', 'Sentuhan daun violet yang dingin dan lembap mengikat transisi dari kepala ke jantung aroma.'],
    ['Sandalwood', 'base', 'Cendana yang disimpan lama', 'Kayu cendana Jawa mengendap hangat dan creamy, menjadi jantung yang tenang di kulit.'],
    ['Cedarwood', 'base', 'Garis kayu yang kokoh', 'Cedarwood memberi struktur kering dan bersih, menjaga kelembutan cendana tetap berdiri.'],
    ['Amber', 'base', 'Stempel lilin yang meleleh', 'Amber memperlama kehangatan, seperti lilin yang baru dicetak pada leher botol.'],
  ]),
  'prod-noir-mystique': build([
    ['Black Pepper', 'top', 'Lada hitam di lorong gelap', 'Pedas tajam membuka pintu malam. Sensasi menggigit yang segera melembut dalam asap.'],
    ['Nutmeg', 'top', 'Pala yang baru diparut', 'Kehangatan rempah kering menambah kedalaman di atas lada, mengarah ke kulit berasap.'],
    ['Smoky Leather', 'middle', 'Kulit yang disimpan dekat api', 'Aroma kulit berasap menggelap perlahan, memberi karakter maskulin yang tidak berteriak.'],
    ['Incense', 'middle', 'Dupanya masih berasap', 'Kemenyan menggantung di udara, menciptakan ruang hening yang sakral dan misterius.'],
    ['Oud', 'base', 'Akar oud Kalimantan', 'Gaharu murni mengakar dalam, kaya dan gelap — jejak yang tinggal lama setelah note lain pergi.'],
    ['Patchouli', 'base', 'Tanah basah setelah malam', 'Patchouli memberi kedalaman tanah dan hijau, menjaga oud tetap hidup.'],
    ['Dark Amber', 'base', 'Amber gelap di ujung malam', 'Manis gelap yang lembut menutup komposisi, hangat dan sangat dekat di kulit.'],
  ]),
  'prod-priyayi-heritage': build([
    ['Clove', 'top', 'Cengkeh dari Maluku', 'Pedas manis khas cengkeh menghangatkan, mengantar ke ruang kerja berkayu jati.'],
    ['Bergamot', 'top', 'Cahaya jendela pagi', 'Sitrus lembut menyeimbangkan rempah sebelum tembakau mengambil alih.'],
    ['Tobacco Leaf', 'middle', 'Daun tembakau yang dijemur', 'Kering dan manis, tembakau memberi wibawa yang tenang tanpa berat.'],
    ['White Jasmine', 'middle', 'Melati di teras keraton', 'Keanggunan putih yang menenangkan, melembutkan tepian tembakau.'],
    ['Teak Wood', 'base', 'Jati tua yang dipahat', 'Kayu jati menghadirkan furnitur ruang kerja — bersahaja, kuat, dan berusia.'],
    ['Honey', 'base', 'Madu hutan yang kental', 'Kehangatan madu memperlama jejak, manis tanpa berlebihan.'],
    ['Tonka Bean', 'base', 'Vanila di ujung cerita', 'Tonka memberi manis lembut yang menutup dengan senyum.'],
  ]),
  'prod-akar-bumi': build([
    ['Grapefruit', 'top', 'Lemon merah pagi hutan', 'Kesegaran pahit-manis menyapu napas sebelum lumut basah muncul.'],
    ['Pine Needle', 'top', 'Jarum pinus yang dingin', 'Hijau tajam dari jarum pinus menghadirkan udara hutan tinggi.'],
    ['Petrichor', 'middle', 'Tanah setelah hujan', 'Aroma hujan yang khas — dingin, lembap, dan menenangkan jiwa.'],
    ['Green Moss', 'middle', 'Lumut yang masih basah', 'Lumut hijau melunakkan petrichor menjadi sesuatu yang hidup dan bernapas.'],
    ['Vetiver', 'base', 'Akar wangi Garut', 'Vetiver mengakar dalam, tanah dan akar yang memberi ketenangan.'],
    ['Oakmoss', 'base', 'Lumut kayu purba', 'Oakmoss memperdalam sisi hutan, kering dan gelap di ujung.'],
    ['Cedar', 'base', 'Cemara yang berdiri lama', 'Kayu cemara menutup dengan garis hijau-kering yang kokoh.'],
  ]),
  'prod-crimson-amber': build([
    ['Mandarin', 'top', 'Jeruk keprok yang matahari', 'Kilau sitrus manis membuka dengan ceria, sebelum rempah Banda menghangat.'],
    ['Banda Nutmeg', 'top', 'Pala Banda yang baru dibuka', 'Rempah hangat dan sedikit pedas memberi denyut jantung pada pembukaan.'],
    ['Damask Rose', 'middle', 'Mawar merah yang ranum', 'Kelopak mawar mekar lembut, sensual tanpa berat, di tengah kehangatan rempah.'],
    ['Cinnamon', 'middle', 'Kayu manis di ujung lidah', 'Manis pedas kayu manis menjembatani bunga ke basis yang hangat.'],
    ['Bourbon Vanilla', 'base', 'Vanila yang dijemur lama', 'Kelembutan vanila Bourbon memeluk kulit, hangat dan sedikit manis.'],
    ['Golden Amber', 'base', 'Amber emas yang bersinar', 'Resin amber memberi kilau keemasan dan daya tahan yang lama.'],
    ['Benzoin', 'base', 'Damar benzoin yang memperlama', 'Benzoin menutup dengan manis balsamik, jejak yang tetap tinggal.'],
  ]),
  'prod-dharma-surya': build([
    ['Kaffir Lime', 'top', 'Jeruk purut di bawah matahari', 'Kulit jeruk purut yang tajam dan segar menyambut fajar khatulistiwa.'],
    ['Neroli', 'top', 'Bunga jeruk yang mekar', 'Neroli memberi kelembutan bunga di atas sitrus, cerah dan bersih.'],
    ['Tuberose', 'middle', 'Sedap malam yang penuh', 'Tuberose mekar lebat dan manis, mengisi ruang dengan keharuman yang memabukkan.'],
    ['Jasmine Tea', 'middle', 'Teh melati yang diseduh', 'Kehangatan teh melati menenangkan, mengimbangi manis tuberose.'],
    ['White Musk', 'base', 'Musk putih yang bersih', 'Musk putih memberi kedekatan kulit yang lembut dan tetap bersih.'],
    ['Sandalwood', 'base', 'Cendana yang hangat', 'Kayu cendana melengkapi dengan kehangatan kering yang akrab.'],
    ['Cashmeran', 'base', 'Beludru hangat di akhir', 'Cashmeran menyelimuti dengan tekstur lembut seperti kain beludru.'],
  ]),
};
