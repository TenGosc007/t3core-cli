import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const LICENSE_FILE = /^(?:licen[cs]e|copying|notice)(?:[.-]|$)/i;
const PACKAGE_ROOT = /^(.*node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/;

const MIT_PERMISSION = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const readLicenseTexts = (root) =>
  readdirSync(root)
    .filter((name) => LICENSE_FILE.test(name))
    .sort()
    .map((name) => readFileSync(path.join(root, name), "utf8").trim());

// Some packages, such as yoga-layout, publish no license file and keep the
// copyright only in source headers.
const findCopyright = (files, author) => {
  for (const file of files) {
    const line = /Copyright \(c\)[^\n*]*/.exec(readFileSync(file, "utf8"))?.[0];
    if (line) return line.trim();
  }
  const name = typeof author === "string" ? author : author?.name;
  return name ? `Copyright (c) ${name}` : undefined;
};

const describePackage = ([root, files]) => {
  const { name, version, license, author } = JSON.parse(
    readFileSync(path.join(root, "package.json"), "utf8"),
  );
  const spdx = typeof license === "string" ? license : "see below";
  const texts = readLicenseTexts(root);
  if (texts.length === 0) {
    const copyright = findCopyright(files, author);
    if (spdx === "MIT" && copyright) texts.push(`MIT License\n\n${copyright}\n\n${MIT_PERMISSION}`);
    else throw new Error(`${name} has no license file; add its notice to ${import.meta.url}`);
  }
  return { name, text: `${name}@${version} (${spdx})\n\n${texts.join("\n\n")}` };
};

/**
 * esbuild plugin that writes the license notices of every npm package that
 * ends up in the bundle, because the published package ships their code.
 *
 * @param {string} outFile path of the notices file, relative to the project
 * @returns {NonNullable<import("tsup").Options["esbuildPlugins"]>[number]}
 */
export const thirdPartyLicenses = (outFile) => ({
  name: "third-party-licenses",
  setup(build) {
    build.initialOptions.metafile = true;
    build.onEnd(({ errors, metafile }) => {
      if (errors.length > 0 || !metafile) return;

      /** @type {Map<string, string[]>} bundled files by package root */
      const roots = new Map();
      for (const output of Object.values(metafile.outputs)) {
        for (const input of Object.keys(output.inputs)) {
          const root = PACKAGE_ROOT.exec(input)?.[1];
          if (root) roots.set(root, [...(roots.get(root) ?? []), input]);
        }
      }

      const packages = [...roots]
        .map(describePackage)
        .sort((a, b) => a.name.localeCompare(b.name));
      const separator = `\n\n${"-".repeat(78)}\n\n`;
      const header =
        "t3core-cli bundles the following third-party packages. Their license\n" +
        "notices are reproduced below.";

      mkdirSync(path.dirname(outFile), { recursive: true });
      writeFileSync(
        outFile,
        [header, ...packages.map(({ text }) => text)].join(separator) + "\n",
      );
    });
  },
});
