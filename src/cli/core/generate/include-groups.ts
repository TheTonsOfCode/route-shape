import micromatch from 'micromatch';
import type { RouteShapeInclude, RouteShapeIncludeGroup } from '../../type.ts';

export type NormalizedIncludeGroup = {
	/** When set, routes nest under this key in ROUTING (e.g. Pages → ROUTING.Pages.*). */
	prefix: string | null;
	patterns: string[];
};

export function isIncludeGroup(entry: RouteShapeInclude): entry is RouteShapeIncludeGroup {
	return typeof entry === 'object' && entry !== null && 'prefix' in entry && 'includes' in entry;
}

/**
 * Normalizes mixed string / { prefix, includes } entries into flat groups.
 */
export function normalizeIncludeGroups(includes: RouteShapeInclude[]): NormalizedIncludeGroup[] {
	if (!includes?.length) {
		return [];
	}

	return includes.map((entry, index) => {
		if (typeof entry === 'string') {
			return { prefix: null, patterns: [entry] };
		}

		if (!isIncludeGroup(entry)) {
			throw new Error(`Invalid includes[${index}]: expected string or { prefix, includes }`);
		}

		if (typeof entry.prefix !== 'string' || !entry.prefix.trim()) {
			throw new Error(`Invalid includes[${index}]: prefix must be a non-empty string`);
		}

		if (!Array.isArray(entry.includes) || entry.includes.length === 0) {
			throw new Error(`Invalid includes[${index}]: includes must be a non-empty string array`);
		}

		if (entry.includes.some((p) => typeof p !== 'string')) {
			throw new Error(`Invalid includes[${index}]: includes entries must be strings`);
		}

		return {
			prefix: entry.prefix.trim(),
			patterns: entry.includes,
		};
	});
}

/** Flat glob list for globby / base-dir extraction. */
export function flattenIncludePatterns(includes: RouteShapeInclude[]): string[] {
	return normalizeIncludeGroups(includes).flatMap((group) => group.patterns);
}

/**
 * Resolves which routing prefix a file belongs to (first matching group in config order).
 */
export function resolveFileRoutingPrefix(filePath: string, groups: NormalizedIncludeGroup[]): string | null {
	const normalized = filePath.replace(/\\/g, '/');
	for (const group of groups) {
		if (micromatch.isMatch(normalized, group.patterns)) {
			return group.prefix;
		}
	}
	return null;
}
