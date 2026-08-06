import {globby} from 'globby';
import type {RouteShapeCLIConfig} from '../../type.ts';
import {flattenIncludePatterns} from './include-groups.ts';

export async function findMatchingFiles(config: RouteShapeCLIConfig): Promise<string[]> {
    const { includes, excludes } = config;
    const patterns = flattenIncludePatterns(includes ?? []);

    if (patterns.length === 0) {
        return [];
    }

    try {
        return await globby(patterns, {
            ignore: excludes,
            gitignore: false,
            absolute: false,
            onlyFiles: true,
        });
    } catch (error) {
        throw new Error(`Failed to find matching files: ${error instanceof Error ? error.message : String(error)}`);
    }
}