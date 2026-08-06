import {GenerationRouteNode} from "@/cli/core/generate/type.ts";

type ParsedPathSegment = Pick<GenerationRouteNode, 'name' | 'type' | 'variableType'>

export class PathSegmentProcessor {

    parseSegment(segment: string): ParsedPathSegment {
        // Container directory: (auth), (admin)
        if (segment.startsWith('(') && segment.endsWith(')')) {
            return {
                name: segment.slice(1, -1),
                type: 'container-directory',
            };
        }

        // Catch-all variable: [[...slug]]
        if (segment.startsWith('[[...') && segment.endsWith(']]')) {
            return {
                name: segment.slice(5, -2),
                type: 'variable',
                variableType: 'catch-all',
            };
        }

        // Optional variable: [[id]]
        if (segment.startsWith('[[') && segment.endsWith(']]')) {
            return {
                name: segment.slice(2, -2),
                type: 'variable',
                variableType: 'optional',
            };
        }

        // Required variable: [id]
        if (segment.startsWith('[') && segment.endsWith(']')) {
            return {
                name: segment.slice(1, -1),
                type: 'variable',
                variableType: 'required',
            };
        }

        // Regular directory
        return {
            name: segment,
            type: 'directory',
        };
    }

    buildRoutePath(segments: ParsedPathSegment[]): string {
        const pathParts: string[] = [];

        for (const parsed of segments) {

            if (parsed.type === 'container-directory') {
                continue;
            }

            if (parsed.type === 'variable') {
                if (parsed.variableType === 'catch-all') {
                    pathParts.push(`[[...${parsed.name}]]`);
                } else if (parsed.variableType === 'optional') {
                    pathParts.push(`[[${parsed.name}]]`);
                } else {
                    pathParts.push(`[${parsed.name}]`);
                }
            } else {
                pathParts.push(parsed.name);
            }
        }

        const path = '/' + pathParts.join('/');
        return path === '/' ? '/' : path.replace(/\/$/, '');
    }
}