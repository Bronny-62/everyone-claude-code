const _noop = () => {}
const _noopAsync = async () => {}
const _false = () => false
const _null = () => null
const _emptyObj = () => ({})

export class SandboxViolationStore {
  constructor() {}
  getViolations() { return [] }
  clear() {}
  add(_v) {}
}

export class SandboxManager {
  constructor() {}
  async initialize(_config, _cb) { if (_cb) await _cb() }
  async dispose() {}
  isEnabled() { return false }

  static isSupportedPlatform() { return false }
  static checkDependencies(_opts) { return { satisfied: true, missing: [] } }
  static wrapWithSandbox(_config, cmd, args, opts) { return { cmd, args, opts } }
  static updateConfig(_config) {}
  static async reset() {}

  static getFsReadConfig() { return {} }
  static getFsWriteConfig() { return {} }
  static getNetworkRestrictionConfig() { return {} }
  static getIgnoreViolations() { return {} }
  static getAllowUnixSockets() { return false }
  static getAllowLocalBinding() { return false }
  static getEnableWeakerNestedSandbox() { return false }
  static getProxyPort() { return null }
  static getSocksProxyPort() { return null }
  static getLinuxHttpSocketPath() { return null }
  static getLinuxSocksSocketPath() { return null }
  static async waitForNetworkInitialization() {}
  static getSandboxViolationStore() { return new SandboxViolationStore() }
  static annotateStderrWithSandboxFailures(_stderr) { return _stderr }
  static cleanupAfterCommand() {}
}

export const sandboxInstance = new SandboxManager()

export const SandboxRuntimeConfigSchema = {
  parse: (x) => x,
  safeParse: (x) => ({ success: true, data: x }),
}
