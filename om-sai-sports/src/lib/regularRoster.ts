export type RosterPlayerInput = {
  player_name: string;
  jersey_number: string;
  size: string;
};

export function parseRoster(text: string, options?: { numberOnly?: boolean }): RosterPlayerInput[] {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: RosterPlayerInput[] = [];
  for (const raw of lines) {
    const line = raw
      .replace(/^[-*•\d.)\s]+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!line) continue;

    const cleaned = line
      .replace(/\bsize\b\s*[:#-]?\s*/gi, " ")
      .replace(/\bno\.?\b\s*[:#-]?\s*/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (options?.numberOnly) {
      const parts = cleaned.split(/[\s,|/]+/).filter(Boolean);
      const prev = parts.length >= 2 ? parts[parts.length - 2] : "";
      const last = parts.length >= 2 ? parts[parts.length - 1] : "";
      if (/^\d{1,3}$/.test(prev) && /^[A-Za-z0-9]{1,6}$/.test(last)) {
        rows.push({ player_name: "", jersey_number: prev, size: last.toUpperCase() });
      } else {
        const nums = cleaned.match(/\d{1,3}/g) || [];
        rows.push({ player_name: "", jersey_number: nums[0] || "", size: (nums[1] || "").toUpperCase() });
      }
      continue;
    }

    let m = cleaned.match(/^(.+?)\s*[-,|/]+\s*(\d{1,3})\s*[-,|/]+\s*([A-Za-z0-9]{1,6})$/);
    if (!m) m = cleaned.match(/^(.+?)\s+(\d{1,3})\s+([A-Za-z0-9]{1,6})$/);
    if (!m) m = cleaned.match(/^(.+?)\s+([A-Za-z]{1,5})\s+(\d{1,3})$/);
    if (m) {
      const isNameSizeNumber = /^[A-Za-z]{1,5}$/.test(m[2]) && /^\d{1,3}$/.test(m[3]);
      const player_name = m[1].trim();
      const jersey_number = (isNameSizeNumber ? m[3] : m[2]).trim();
      const size = (isNameSizeNumber ? m[2] : m[3]).trim().toUpperCase();
      if (player_name) rows.push({ player_name, jersey_number, size });
      continue;
    }

    const parts = cleaned.split(/[-,|/]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 3) {
      rows.push({ player_name: parts[0], jersey_number: parts[1], size: parts[2].toUpperCase() });
    } else if (parts.length === 2) {
      const maybeNum = parts[1].match(/\d+/)?.[0] || "";
      rows.push({ player_name: parts[0], jersey_number: maybeNum, size: parts[1].replace(maybeNum, "").trim().toUpperCase() });
    } else {
      rows.push({ player_name: cleaned, jersey_number: "", size: "" });
    }
  }
  return rows;
}
