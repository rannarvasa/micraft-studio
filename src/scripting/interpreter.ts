export function english(raw: string) {
  let s = raw
    .trim()
    .replace(/\.$/, '')
    .replace(/^make\s+(?!it\b)/i, '')
    .replace(/\blook at\b/i, 'look_at')
    .replace(/\bpick up\b/i, 'pickup')
    .replace(/\b(?:towards?|to) the /i, 'toward ')
    .replace(/\b(metres?|meters?)\b/i, '')
    .trim()
  const templates: [RegExp, string][] = [
    [/^create (?:a |an )?([\w_]+)(?: near the river)?$/i, 'WORLD $1'],
    [/^(?:change|set) (?:the )?weather to (\w+)$/i, 'WEATHER $1'],
    [/^make it (day|night|sunset|dawn)(?:time)?$/i, 'TIME $1'],
    [/^follow (.+) with (?:the )?camera$/i, 'CAMERA follow $1'],
    [/^place (?:a |an )?(\w+) (behind|beside|near|in front of) (.+)$/i, 'SPAWN $1 $2 $3'],
    [/^move the camera closer$/i, 'CAMERA zoom'],
    [/^record for ([\d.]+) seconds?$/i, 'RECORD $1s'],
    [/^([\w-]+) (?:go|move) forward /i, '$1 walk forward '],
    [/^([\w-]+) (?:greet|hello)$/i, '$1 wave'],
    [/^([\w-]+) (?:leap|hop)$/i, '$1 jump'],
  ]
  for (const [re, to] of templates) if (re.test(s)) return s.replace(re, to)
  return s.replace(/^(\S+) look_at the /i, '$1 look_at ')
}
export function lex(raw: string): string[] {
  const tokens: string[] = []
  let i = 0
  while (i < raw.length) {
    if (/\s/.test(raw[i])) {
      i++
      continue
    }
    if (raw.startsWith('//', i) || (raw[i] === '#' && !/^#[a-f0-9]{6}\b/i.test(raw.slice(i)))) break
    if (raw[i] === '"') {
      const m = raw.slice(i).match(/^"(?:[^"\\]|\\.)*"/)
      if (!m) throw Error('Missing closing quote')
      tokens.push(JSON.parse(m[0]))
      i += m[0].length
    } else {
      const word = raw.slice(i).match(/^\S+/)![0]
      tokens.push(word)
      i += word.length
    }
  }
  return tokens
}
