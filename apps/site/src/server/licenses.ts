/**
 * Build-time list of the dependencies whose code or files reach dist/ (production dependencies,
 * the self-hosted fonts and the jQuery copy of the "before" sites), read from node_modules.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';

// Astro runs from apps/site; the scripts from the repository root.
const root =
  basename(dirname(process.cwd())) === 'apps' ? resolve(process.cwd(), '..', '..') : process.cwd();
const require = createRequire(join(root, 'package.json'));

export interface DependencyLicense {
  name: string;
  version: string;
  license: string;
}

export function dependencyLicenses(): DependencyLicense[] {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const shipped = [
    ...Object.keys(pkg.dependencies),
    ...Object.keys(pkg.devDependencies).filter(
      (n) => n.startsWith('@fontsource/') || n === 'jquery',
    ),
  ];
  return shipped.sort().map((name) => {
    try {
      const meta = JSON.parse(readFileSync(require.resolve(`${name}/package.json`), 'utf8')) as {
        version: string;
        license?: string;
      };
      return { name, version: meta.version, license: meta.license ?? 'see package' };
    } catch {
      return {
        name,
        version: pkg.dependencies[name] ?? pkg.devDependencies[name] ?? '?',
        license: 'see package',
      };
    }
  });
}
