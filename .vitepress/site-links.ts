const trimSlash = (value: string) => value.replace(/\/+$/, '')

export const repoUrl = trimSlash(
  process.env.HEXCHORA_REPO_URL || 'https://github.com/hexchora/hexchora',
)
export const firmwareRepoUrl = trimSlash(
  process.env.HEXCHORA_FIRMWARE_REPO_URL || 'https://github.com/hexchora/hexchora-firmware',
)
export const docsRepoUrl = trimSlash(
  process.env.HEXCHORA_DOCS_REPO_URL || 'https://github.com/hexchora/docs',
)
export const repoLabel = repoUrl.replace(/^https?:\/\//, '')
