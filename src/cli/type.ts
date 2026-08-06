/**
 * Include group with a ROUTING object namespace prefix.
 * Files matched by `includes` nest under `ROUTING.{prefix}.*` while URL paths stay unchanged.
 * @example
 * ```ts
 * { prefix: 'Pages', includes: ['pages/**\/index.{js,jsx,ts,tsx}'] }
 * // → ROUTING.Pages.Posts.View.Home
 * ```
 */
export interface RouteShapeIncludeGroup {
    prefix: string;
    includes: string[];
}

/** Plain glob or a prefixed group for namespacing in the ROUTING object. */
export type RouteShapeInclude = string | RouteShapeIncludeGroup;

export interface RouteShapeCLIConfig {

    /**
     * Array of file name patterns that mark route points.
     * When a file matches any of these patterns, its directory is considered a route point.
     * @example
     * ```ts
     * routePointFiles: ['page.tsx', 'page.jsx']
     * ```
     * @default ['page.{jsx,tsx}']
     */
    routePointFiles: string[];

    /**
     * Glob patterns (and optional prefixed groups) for discovering routes.
     * Each pattern's static directory prefix (before the first glob) is stripped from paths.
     *
     * - `string` — routes merge into the root of ROUTING
     * - `{ prefix, includes }` — routes nest under ROUTING.{prefix} (URL values unchanged)
     *
     * @example
     * ```ts
     * includes: [
     *   'app/**\/(page|layout).{js,ts,jsx,tsx}',
     *   { prefix: 'Pages', includes: ['pages/**\/index.{js,jsx,ts,tsx}'] },
     * ]
     * // → ROUTING.Posts… and ROUTING.Pages.Posts…
     * ```
     * @default ['app/**\/(page|layout).{js,ts,jsx,tsx}']
     */
    includes: RouteShapeInclude[];

    /**
     * Glob patterns specifying directories/files to exclude when searching for routes.
     * @example
     * ```ts
     * excludes: ['node_modules', 'dist', 'build']
     * ```
     * @default ['node_modules', 'dist', 'build']
     */
    excludes: string[];

    /**
     * Path to the output file where routes will be generated.
     * This file will contain both the routes object and navigationTree.
     * @example
     * ```ts
     * outputRoutingFile: 'src/routing.ts'
     * ```
     * @default 'src/routing.ts'
     */
    outputRoutingFile: string;

    /**
     * Treat variables in the include path as regular directories instead of route parameters.
     * For example, if includes is ['src/routes/[locale]/**'], [locale] will be treated as a regular directory name.
     * @default true
     */
    treatIncludeVariablesAsDirectories?: boolean;

    /**
     * Generate route nodes tree structure for breadcrumbs and path matching.
     * @default true
     */
    generateRouteNodes?: boolean;

    /**
     * Generate routing points object with href references and preserved custom properties.
     * Useful for adding icons, labels, and other metadata to routes.
     * @default true
     */
    generateRoutingPoints?: boolean;

    /**
     * Generate 'key' property in routing points alongside 'href'.
     * When true, each routing point will include both 'href' and 'key' properties.
     * @default false
     */
    generateRoutingPointKey?: boolean;

    /**
     * Type annotation for route parameters in generated functions.
     * When set, all parameters in route functions will be typed.
     * Example: 'string' will generate (id: string) => ...
     * @default undefined (no type annotations)
     */
    routeParametersType?: string;

    /**
     * Treat all directories as containers, creating nested objects in the routing file.
     * When true, every directory creates a nested structure (e.g., Auth: { SignIn: ... }).
     * When false (default), directory names are flattened (e.g., AuthSignIn).
     * Individual directories can override this with `container: true` in RouteData.
     * @default false
     */
    containerizeDirectories?: boolean;

    naming: Partial<RouteShapeCLIConfigNaming>;

    /**
     * Enable debug logging to see detailed information about route generation process.
     * @default false
     */
    debug?: boolean;
}

export interface RouteShapeCLIConfigNaming {

    /**
     * Case transformation for routing object keys.
     * Example: 'pascal' will generate Portal, Modules, etc.
     * @default 'pascal'
     */
    routingKeysCase: CaseFn;

    /**
     * Case transformation for route function parameters.
     * Example: 'camel' will generate userId, postId, etc.
     * @default 'camel'
     */
    routeParametersCase: CaseFn;

    /**
     * Default name for the root route node.
     * @default 'home'
     */
    rootName: string;

    /**
     * Key name for variable route points.
     * When a variable is both a route point and has children, this key will be used for its route.
     * Example: 'View' will generate `View: (id) => ...` instead of the variable name
     * @default 'View'
     */
    variableRouteKey: string;

    /**
     * Variable name used in route files to mark route points.
     * @example
     * ```ts
     * routeVariable: '$route'
     * ```
     */
    routeVariable: string;

    /**
     * Name of the routing variable in the output file.
     * @default 'routes'
     */
    routingVariableName: string;

    /**
     * Name of the route nodes variable in the output file.
     * Only used when generateRouteNodes is true.
     * @default 'navigationTree'
     */
    routeNodesVariableName: string;

    /**
     * Name of the routing points variable in the output file.
     * Only used when generateRoutingPoints is true.
     * @default 'routingPoints'
     */
    routingPointsVariableName: string;
}

export type CaseFn = 'camel' | 'capital' | 'constant' | 'dot' | 'header' | 'kebab' | 'lower' | 'no' | 'param' | 'pascal' | 'path' | 'sentence' | 'snake' | 'swap' | 'title' | 'upper';

export const ROUTE_SHAPE_DEFAULT_CONFIG: RouteShapeCLIConfig = {
    routePointFiles: ['page.{jsx,tsx}'],
    includes: ['app/**/(page|layout).{js,ts,jsx,tsx}'],
    excludes: ['node_modules', 'dist', 'build'],
    outputRoutingFile: 'src/routing.ts',
    treatIncludeVariablesAsDirectories: true,
    generateRouteNodes: true,
    generateRoutingPoints: false,
    generateRoutingPointKey: false,
    containerizeDirectories: false,
    naming: {
        routingKeysCase: 'pascal',
        routeParametersCase: 'camel',
        rootName: 'home',
        variableRouteKey: 'View',
        routeVariable: '$route',
        routingVariableName: 'routes',
        routeNodesVariableName: 'navigationTree',
        routingPointsVariableName: 'routingPoints',
    }
};

export interface RouteShapeCLILogger {
    info(message: string, params?: Record<string, any>): void;
    success(message: string, params?: Record<string, any>): void;
    warn(message: string, params?: Record<string, any>): void;
    error(message: string, params?: Record<string, any>): void;
    debug(message: string, params?: Record<string, any>): void;
}