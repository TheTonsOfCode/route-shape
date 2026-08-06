import {RouteShapeCLIConfig, RouteShapeInclude} from '../../type.ts';
import {findMatchingFiles} from './file-matcher.ts';
import {GenerationRouteNode} from './type.ts';
import micromatch from 'micromatch';
import {basename, dirname, normalize} from 'pathe';
import {extractRouteVariableData} from './route-variable-extractor.ts';
import {RouteShapeData} from '@/index.ts';
import {ConfigNaming} from "@/cli/core/constants.ts";
import {PathSegmentProcessor} from "@/cli/core/generate/path-segment-processor.ts";
import {applyCase} from "@/cli/core/utils.ts";
import {
    flattenIncludePatterns,
    normalizeIncludeGroups,
    resolveFileRoutingPrefix,
} from './include-groups.ts';

const segmentProcessor = new PathSegmentProcessor();

/**
 * Extracts the static base directory from a single include pattern
 * e.g., 'app/**\/*.tsx' -> 'app', 'src/routes/**\/*.tsx' -> 'src/routes'
 * When treatIncludeVariablesAsDirectories is true, also treats [variable] patterns as part of base directory
 */
function extractBaseDirectoryFromPattern(pattern: string, treatIncludeVariablesAsDirectories: boolean): string | null {
    const parts = pattern.split('/');

    // Find parts before any glob patterns (**, *, etc.)
    const basePathParts: string[] = [];
    for (const part of parts) {
        // If treatIncludeVariablesAsDirectories is true, [locale] and similar should be part of base path
        const hasGlobPattern = part.includes('**') || part.includes('*') || part.includes('?');
        const hasVariablePattern = part.includes('[') && part.includes(']');

        if (hasGlobPattern) {
            break;
        }

        // Include variable patterns in base path only if treatIncludeVariablesAsDirectories is true
        if (hasVariablePattern && !treatIncludeVariablesAsDirectories) {
            break;
        }

        basePathParts.push(part);
    }

    return basePathParts.length > 0 ? basePathParts.join('/') : null;
}

/**
 * Extracts base directories from all include patterns (e.g. hybrid Next.js app/ + pages/).
 * Longer prefixes are sorted first so `src/app` wins over `app` when both match.
 */
export function extractBaseDirectories(
    includes: RouteShapeInclude[] | string[],
    treatIncludeVariablesAsDirectories: boolean
): string[] {
    const patterns = flattenIncludePatterns(includes as RouteShapeInclude[]);
    if (patterns.length === 0) {
        return [];
    }

    const bases = new Set<string>();
    for (const pattern of patterns) {
        const base = extractBaseDirectoryFromPattern(pattern, treatIncludeVariablesAsDirectories);
        if (base) {
            bases.add(base);
        }
    }

    return [...bases].sort((a, b) => b.length - a.length);
}

function ensureRoutingNamespace(root: GenerationRouteNode, prefix: string): GenerationRouteNode {
    if (!root.children) {
        root.children = [];
    }

    let namespace = root.children.find(
        (child) => child.type === 'routing-namespace' && child.name === prefix
    );

    if (!namespace) {
        namespace = {
            name: prefix,
            type: 'routing-namespace',
            routePath: '/',
            depth: 1,
            originalSegment: prefix,
            children: [],
        };
        root.children.push(namespace);
    }

    return namespace;
}

/**
 * Strips the matching router-root prefix from a directory path.
 */
export function stripBaseDirectories(routePath: string, baseDirectories: string[]): string {
    if (!routePath || baseDirectories.length === 0) {
        return routePath;
    }

    for (const baseDir of baseDirectories) {
        const escapedBaseDir = baseDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const stripped = routePath.replace(new RegExp(`^${escapedBaseDir}(?:/|$)`), '');
        if (stripped !== routePath) {
            return stripped;
        }
    }

    return routePath;
}

function isRoutePointFile(filePath: string, config: RouteShapeCLIConfig): boolean {
    const fileName = basename(filePath);
    return micromatch.isMatch(fileName, config.routePointFiles);
}

/**
 * Files that mark the parent directory as a route — basename is NOT a URL segment.
 * Includes App/Pages index files and common custom route-point markers.
 */
const DIRECTORY_ROUTE_MARKERS = [
    'page.{js,jsx,ts,tsx}',
    'index.{js,jsx,ts,tsx}',
    'layout.{js,jsx,ts,tsx}',
    'route.{js,jsx,ts,tsx}',
    'loading.{js,jsx,ts,tsx}',
    'error.{js,jsx,ts,tsx}',
    'template.{js,jsx,ts,tsx}',
    'default.{js,jsx,ts,tsx}',
    'route-point.{js,jsx,ts,tsx}',
    '*.route.{js,jsx,ts,tsx}',
    'endpoint.{js,jsx,ts,tsx}',
];

/**
 * Whether this route-point file's basename should become a URL segment
 * (Pages Router: `[id].tsx`, `new.tsx`, `history.tsx`, …).
 */
export function shouldAppendFileNameAsSegment(fileName: string): boolean {
    if (micromatch.isMatch(fileName, DIRECTORY_ROUTE_MARKERS)) return false;

    const stem = fileName.replace(/\.[^.]+$/, '');
    // Dynamic file routes: [id].tsx, [[...slug]].tsx
    if (stem.startsWith('[')) return true;
    // Plain named pages (new, history, configuration, …) — not marker-like stems
    if (/(^|[-_.])(route|endpoint)([-_.]|$)/i.test(stem)) return false;
    return /^[A-Za-z][\w-]*$/.test(stem);
}

/** @deprecated use shouldAppendFileNameAsSegment (inverted) / DIRECTORY markers */
export function isDirectoryIndexRouteFile(fileName: string): boolean {
    return !shouldAppendFileNameAsSegment(fileName);
}

export function routePathFromFile(
    normalizedFile: string,
    baseDirectories: string[],
    isRoutePoint: boolean
): string {
    let routePath = dirname(normalizedFile).replace(/\\/g, '/');
    if (routePath === '.') {
        routePath = '';
    }
    routePath = stripBaseDirectories(routePath, baseDirectories);

    const fileName = basename(normalizedFile);
    if (isRoutePoint && shouldAppendFileNameAsSegment(fileName)) {
        const segment = fileName.replace(/\.[^.]+$/, '');
        routePath = routePath ? `${routePath}/${segment}` : segment;
    }

    return routePath;
}

function insertNode(
    root: GenerationRouteNode,
    segments: string[],
    filePath: string,
    isRoutePoint: boolean,
    routeData: RouteShapeData | null
): void {
    let current = root;
    let currentPath = '';

    const parsedSegments = segments.map(segmentProcessor.parseSegment);

    for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        const parsed = parsedSegments[i];
        const depth = i + 1;

        // Build path up to this point
        const pathParsedSegments = parsedSegments.slice(0, i + 1);
        currentPath = segmentProcessor.buildRoutePath(pathParsedSegments);

        // Find or create child node
        if (!current.children) {
            current.children = [];
        }

        // Determine the node name (can be overridden by route data)
        let nodeName = parsed.name;
        
        // If this is the last segment and we have route data with a name override
        const isLastSegment = i === segments.length - 1;
        if (routeData?.name && typeof routeData.name === 'string' && isLastSegment) {
            // For the immediate parent of the file, override the name
            nodeName = routeData.name;
        }

        // Find existing child node by original segment (not by potentially overridden name)
        let childNode = current.children.find(child => 
            child.originalSegment === segment || 
            (child.name === parsed.name && !child.originalSegment)
        );

        if (!childNode) {
            childNode = {
                name: nodeName,
                type: parsed.type,
                routePath: currentPath,
                depth,
                variableType: parsed.variableType,
                originalSegment: segment,
            };
            // Add route data if present
            if (isLastSegment && routeData) {
                childNode.routeData = routeData;
            }
            current.children.push(childNode);
        } else if (isLastSegment && routeData) {
            // Update existing node with route data
            if (routeData.name && typeof routeData.name === 'string') {
                childNode.name = nodeName;
            }
            childNode.routeData = routeData;
        }

        current = childNode;
    }

    // Mark the final node as route point if it's a page file
    if (isRoutePoint) {
        current.routePoint = {} as any; // Will be filled in createKeysRecursively
        current.filePath = filePath;
        if (routeData) {
            current.routeData = routeData;
        }
    }
}

export async function analyzeRoutesTree(config: RouteShapeCLIConfig): Promise<GenerationRouteNode> {
    const files = await findMatchingFiles(config);
    const includeGroups = normalizeIncludeGroups(config.includes ?? []);

    // Create root node with configured name (default 'home')
    const root: GenerationRouteNode = {
        name: ConfigNaming(config).rootName,
        type: 'directory',
        routePath: '/',
        depth: 0,
        children: [],
    };

    // Extract base directories from all includes (supports hybrid app/ + pages/)
    const treatIncludeVariablesAsDirectories = config.treatIncludeVariablesAsDirectories ?? true;
    const baseDirectories = extractBaseDirectories(config.includes, treatIncludeVariablesAsDirectories);

    for (const file of files) {
        // Check if it's a route point file based on config patterns
        const isRoutePoint = isRoutePointFile(file, config);

        // Extract route variable data from the file
        let routeData: RouteShapeData | null = null;
        try {
            routeData = await extractRouteVariableData(file, ConfigNaming(config).routeVariable);
        } catch (error) {
            // Re-throw errors about invalid route variable types
            throw error;
        }

        // Normalize the file path and convert to forward slashes for consistency
        // (globby returns forward slashes on all platforms, but we normalize to be safe)
        const normalizedFile = normalize(file).replace(/\\/g, '/');

        const routingPrefix = resolveFileRoutingPrefix(normalizedFile, includeGroups);
        const insertRoot = routingPrefix ? ensureRoutingNamespace(root, routingPrefix) : root;
        
        // Directory index files (page/index/layout) → dirname only;
        // named files ([id].tsx, new.tsx, …) → dirname + filename segment
        const routePath = routePathFromFile(normalizedFile, baseDirectories, isRoutePoint);

        // Split into segments using forward slash (URL standard)
        const segments = routePath.split('/').filter(s => s);

        // Handle root page
        if (segments.length === 0 && isRoutePoint) {
            insertRoot.routePoint = {} as any; // Will be filled in fillRecursively
            insertRoot.filePath = file;
            if (routeData) {
                insertRoot.routeData = routeData;
            }
            continue;
        }

        // Insert into tree (under routing namespace when prefix is set)
        insertNode(insertRoot, segments, file, isRoutePoint, routeData);
    }

    interface PathSegmentInfo {
        name: string;
        type: 'directory' | 'variable';
        originalSegment: string;
    }
    
    function shouldContainerize(node: GenerationRouteNode): boolean {
        if (config.containerizeDirectories === true) {
            return true;
        }
        
        if (node.routeData?.container === true) {
            return true;
        }
        
        return false;
    }
    
    function fillRecursively(node: GenerationRouteNode, prefix: string[] = [], pathSegments: PathSegmentInfo[] = [], root = true, parentContainerized = false) {
        const isRoutePoint = !!node.routePoint;

        function skipKeyAppend() {
            if (node.type === 'container-directory') return true;
            if (node.routeData?.transparent) return true;
            // Dynamic segment without its own page — keep it in the URL, omit from ROUTING nesting
            // (e.g. …/item/[itemId]/design → Item.Design, not Item.ItemId.Design)
            if (node.type === 'variable' && !isRoutePoint) return true;
            // Route-point variable with a single child leaf: flatten (no extra View nest for children)
            if (node.type === 'variable' && (!node.children || node.children.length < 2)) return true;
            return root;
        }

        let name = node.name;

        if (isRoutePoint && node.type === 'variable') {
            name = ConfigNaming(config).variableRouteKey
        }

        const nextPrefix: string[] = [...prefix];
        if (!skipKeyAppend()) {
            nextPrefix.push(name)
        }

        const nextPathSegments = [...pathSegments];
        if (!root) {
            // routing-namespace is ROUTING-only (e.g. Pages) — never part of the URL
            if (node.type !== 'container-directory' && node.type !== 'routing-namespace') {
                nextPathSegments.push({
                    name: node.name,
                    type: node.type === 'variable' ? 'variable' : 'directory',
                    originalSegment: node.originalSegment || node.name
                });
            }
        }

        const isContainerized =
            node.type === 'routing-namespace' ||
            (node.type === 'directory' && shouldContainerize(node));
        const nextParentContainerized = isContainerized || parentContainerized;

        node.children?.forEach(child => fillRecursively(child, nextPrefix, nextPathSegments, false, nextParentContainerized));
        
        if (isRoutePoint) {
            const key = applyCase([...prefix, name].join('-'), ConfigNaming(config).routingKeysCase);
            
            const parameters: string[] = [];
            const valueParts: string[] = [];
            
            for (const segment of nextPathSegments) {
                if (segment.type === 'variable') {
                    const transformedVar = applyCase(segment.name, ConfigNaming(config).routeParametersCase);
                    parameters.push(transformedVar);
                    valueParts.push(`\${${transformedVar}}`);
                } else {
                    valueParts.push(segment.originalSegment);
                }
            }
            
            const value = valueParts.length > 0 ? '/' + valueParts.join('/') : '/';
            
            let hrefPathSegments = [...prefix, name];

            // Directories with children use `.Home` so nested siblings can share the parent key.
            // Variables with >= 2 children also nest under `View` (see skipKeyAppend) — without
            // `.Home` the View leaf is overwritten by the children object (TS2322 on routingPoints).
            const directoryNeedsHome =
                (node.type === 'directory' || node.type === 'routing-namespace') &&
                !!node.children?.length &&
                !(root && hrefPathSegments.length === 1);
            const variableNeedsHome =
                node.type === 'variable' &&
                !!node.children &&
                node.children.length >= 2;

            if (directoryNeedsHome || variableNeedsHome) {
                hrefPathSegments.push(ConfigNaming(config).rootName);
            }

            let path: string;
            if (parentContainerized || isContainerized) {
                path = hrefPathSegments
                    .map(segment => applyCase(segment, ConfigNaming(config).routingKeysCase))
                    .join('.');
            } else {
                path = applyCase(hrefPathSegments.join('-'), ConfigNaming(config).routingKeysCase);
            }
            
            node.routePoint = {
                key,
                href: {
                    path,
                    parameters,
                    value
                }
            };
        }
    }

    fillRecursively(root);

    return root;
}

