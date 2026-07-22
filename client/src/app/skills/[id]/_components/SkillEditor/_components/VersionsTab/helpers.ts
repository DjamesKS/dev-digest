export type DiffLine = { kind: "same" | "add" | "remove"; text: string };

/**
 * Small hand-rolled line diff (no library, by design — this is a config
 * editor's version diff, not a code review tool). Classic O(n·m) LCS +
 * backtrack; skill bodies are short enough that this is plenty fast and
 * gives a cleaner result than a naive positional diff.
 *
 * Non-null assertions below are safe: every index is bounded by the loop
 * invariants (`i` in [0,n], `j` in [0,m]) against arrays sized exactly for
 * that range — `noUncheckedIndexedAccess` just can't see that statically.
 */
export function lineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText.split("\n");
  const b = newText.split("\n");
  const n = a.length;
  const m = b.length;

  // dp[i][j] = length of the LCS of a[i:] and b[j:]
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const row = dp[i]!;
    const nextRow = dp[i + 1]!;
    for (let j = m - 1; j >= 0; j--) {
      row[j] = a[i] === b[j] ? nextRow[j + 1]! + 1 : Math.max(nextRow[j]!, row[j + 1]!);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const ai = a[i]!;
    const bj = b[j]!;
    if (ai === bj) {
      lines.push({ kind: "same", text: ai });
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      lines.push({ kind: "remove", text: ai });
      i++;
    } else {
      lines.push({ kind: "add", text: bj });
      j++;
    }
  }
  while (i < n) {
    lines.push({ kind: "remove", text: a[i]! });
    i++;
  }
  while (j < m) {
    lines.push({ kind: "add", text: b[j]! });
    j++;
  }
  return lines;
}
