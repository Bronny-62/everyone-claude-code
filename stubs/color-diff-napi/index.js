export function diff(_a, _b) { return [] }
export function closest(_color, _palette) { return _palette[0] }

export class ColorDiff {
  constructor(_patch, _firstLine, _filePath, _fileContent) {}
  diff(_a, _b) { return 0 }
  render(_theme, _width, _dim) { return null }
}

export class ColorFile {
  constructor(_code, _filePath) {
    this._code = _code || ''
  }
  load(_path) { return this }
  render(_theme, _width, _dim) {
    return this._code.split('\n')
  }
}

export function getSyntaxTheme(_name) { return {} }
