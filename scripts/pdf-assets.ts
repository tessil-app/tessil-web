// The PDF reader's fonts, character maps and decoders, served from this
// site at /_app/immutable/pdfjs-<version>/ so nothing is fetched elsewhere.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const ROOT = join(process.cwd(), 'node_modules/pdfjs-dist');
const KEEP: Record<string, RegExp> = {
	cmaps: /\.bcmap$|^LICENSE/,
	standard_fonts: /\.(pfb|ttf)$|^LICENSE/,
	// No script sandbox: scripts inside a PDF are never run.
	wasm: /^(openjpeg|jbig2|qcms_bg)\.wasm$|^LICENSE/,
	iccs: /\.icc$|^LICENSE/
};
const TYPES: Record<string, string> = { wasm: 'application/wasm', ttf: 'font/ttf' };

export function pdfAssets(): Plugin {
	const version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version as string;
	const base = `_app/immutable/pdfjs-${version}/`;
	return {
		name: 'tessil-pdf-assets',
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const path = (req.url ?? '').split('?')[0];
				if (!path.startsWith(`/${base}`)) return next();
				const [dir, name, ...more] = path.slice(base.length + 1).split('/');
				const file = join(ROOT, dir ?? '', name ?? '');
				if (more.length || !KEEP[dir]?.test(name ?? '') || !existsSync(file)) {
					res.statusCode = 404;
					return res.end();
				}
				res.setHeader('Content-Type', TYPES[name.split('.').pop()!] ?? 'application/octet-stream');
				res.end(readFileSync(file));
			});
		},
		generateBundle() {
			for (const [dir, keep] of Object.entries(KEEP)) {
				for (const name of readdirSync(join(ROOT, dir))) {
					if (keep.test(name)) this.emitFile({ type: 'asset', fileName: `${base}${dir}/${name}`, source: readFileSync(join(ROOT, dir, name)) });
				}
			}
		}
	};
}
