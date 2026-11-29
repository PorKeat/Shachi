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
