import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const root = path.resolve("src");
const forbidden = [
  "src/lib/challenges/fixtures.ts",
  "src/lib/challenges/physics.ts",
  "src/lib/challenges/reveal.ts",
];

function filesIn(dir: string): string[] {
  const entries = readdirSync(dir);
  const found: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...filesIn(full));
    else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".test.ts")) found.push(full);
  }
  return found;
}

function valueSpecifiers(source: string): string[] {
  const stripped = source
    .replace(/import\s+type\s+[\s\S]*?\sfrom\s+["'][^"']+["']/g, "")
    .replace(/import\s*\{([^}]*)\}\s*from\s+["']([^"']+)["']/g, (statement, body: string, specifier: string) => {
      const bindings = body
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      const hasValue = bindings.some((binding) => !binding.startsWith("type "));
      return hasValue ? `import x from "${specifier}"` : "";
    });
  return [...stripped.matchAll(/(?:from\s+|import\s+)["']([^"']+)["']/g)].map((match) => match[1]);
}

function resolveSpecifier(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
  else if (specifier.startsWith(".")) base = path.resolve(path.dirname(fromFile), specifier);
  else return null;
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
  return candidates.find((candidate) => {
    try {
      return statSync(candidate).isFile();
    } catch {
      return false;
    }
  }) ?? null;
}

describe("client boundary", () => {
  it("keeps secret modules out of client components", () => {
    const files = filesIn(root);
    const clients = files.filter((file) => readFileSync(file, "utf8").includes('"use client"'));
    const seen = new Set<string>();
    const stack = [...clients];
    while (stack.length > 0) {
      const file = stack.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      const relative = path.relative(path.resolve(root, ".."), file).replaceAll("\\", "/");
      assert.equal(
        forbidden.includes(relative),
        false,
        `${relative} is imported from a client component`,
      );
      for (const specifier of valueSpecifiers(readFileSync(file, "utf8"))) {
        const next = resolveSpecifier(file, specifier);
        if (next) stack.push(next);
      }
    }
  });
});
