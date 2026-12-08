/** How much of a key is not secret: the `tp_` marker and the eight characters after it. */
const KEY_START_LENGTH = 11

/**
 * A Toolpath API key as Toolpath's Portal shows it in a list of keys: its
 * first eleven characters, which are not secret, then four bullets
 * (`tp_AbCdEfGh••••`). It tells a person which key is in use without showing
 * the key.
 */
export const apiKeyPreview = (apiKey: string): string => `${apiKey.slice(0, KEY_START_LENGTH)}••••`
