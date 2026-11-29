export function keyNameFromPath(path: string) {
  const name = path.trim().replace(/[/\\]+$/, "").split(/[/\\]/).pop();
  return name || "SSH key";
}

export function validateKeyPath(path: string) {
  const value = path.trim();
  if (!value) return "Key path is required.";
  if ([...value].some((character) => character.charCodeAt(0) < 32)) {
    return "Key path contains unsupported characters.";
  }
  if (!value.startsWith("/") && !value.startsWith("~/")) {
    return "Key path must be absolute or start with ~/.";
  }
  return "";
}

export function validatePrivateKeyPaste(content: string) {
  const value = content.trim();
  if (!value) return "Paste a private key first.";
  if (value.length > 128 * 1024) return "Pasted key is too large.";
  if (value.includes("\0")) {
    return "Pasted key contains unsupported characters.";
  }
  const lines = value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim());
  const first = lines[0]?.trim() ?? "";
  const last = lines[lines.length - 1]?.trim() ?? "";
  const begin = first.startsWith("-----BEGIN ")
    ? first.slice("-----BEGIN ".length, -"-----".length)
    : "";
  const end = last.startsWith("-----END ")
    ? last.slice("-----END ".length, -"-----".length)
    : "";
  if (!begin.endsWith("PRIVATE KEY") || begin !== end) {
    return "Paste the complete private key, including its end line.";
  }
  const begins = value.match(/-----BEGIN /g)?.length ?? 0;
  const ends = value.match(/-----END /g)?.length ?? 0;
  if (begins !== 1 || ends !== 1) return "Paste exactly one private key.";
  return "";
}
