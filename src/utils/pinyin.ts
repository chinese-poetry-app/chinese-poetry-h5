import { pinyin as pinyinPro } from 'pinyin-pro'

// 多音字修正表（从 iOS 版 PinyinHelper 迁移）
const CORRECTIONS: Record<string, string> = {
  还: 'hái',
  重: 'chóng',
  散: 'sàn',
  朝: 'zhāo',
  行: 'xíng',
  更: 'gèng',
  少: 'shào',
  长: 'cháng',
  乐: 'lè',
  当: 'dāng',
  相: 'xiāng',
  看: 'kàn',
  思: 'sī',
  教: 'jiào',
  便: 'biàn',
  觉: 'jué',
  曾: 'céng',
  藏: 'cáng',
  奇: 'qí',
  为: 'wéi',
  论: 'lùn',
  舍: 'shě',
  分: 'fēn',
  禁: 'jīn',
  传: 'chuán',
  调: 'diào',
  和: 'hé',
  中: 'zhōng',
  见: 'jiàn',
  占: 'zhàn',
}

const TONE_MAP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v',
}

function stripTone(py: string): string {
  return py.replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, ch => TONE_MAP[ch] ?? ch).toLowerCase()
}

export interface AnnotatedChar {
  char: string
  pinyin: string | null
  pinyinToneless: string | null
}

export function annotate(text: string): AnnotatedChar[] {
  const chars = [...text]
  return chars.map(char => {
    // 非中文字符不标注拼音
    if (!/[一-鿿]/.test(char)) {
      return { char, pinyin: null, pinyinToneless: null }
    }
    // 多音字修正优先
    if (CORRECTIONS[char]) {
      const py = CORRECTIONS[char]
      return { char, pinyin: py, pinyinToneless: stripTone(py) }
    }
    const py = pinyinPro(char, { toneType: 'symbol' })
    if (!py || py === char) {
      return { char, pinyin: null, pinyinToneless: null }
    }
    return { char, pinyin: py, pinyinToneless: stripTone(py) }
  })
}

export function toPinyinArray(text: string): string[] {
  return annotate(text)
    .filter(a => a.pinyinToneless)
    .map(a => a.pinyinToneless!)
}

export function getPinyin(char: string): string | null {
  if (!/[一-鿿]/.test(char)) return null
  if (CORRECTIONS[char]) return CORRECTIONS[char]
  return pinyinPro(char, { toneType: 'symbol' }) || null
}
