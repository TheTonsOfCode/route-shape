import {RouteShapeData} from '@/index.ts';

export interface GenerationRouteNode {

    name: string; // portal, admin, project_id etc.

    // Original segment name (before route data override) - used for matching
    originalSegment?: string;

    // Route variable data extracted from the file (if present)
    routeData?: RouteShapeData;

    type:
        | 'directory' // portal
        | 'container-directory' // (admin)
        | 'routing-namespace' // config include prefix (ROUTING.Pages.*) — not part of URL
        | 'variable' // [project_id] [[optional_variable]] [[...]]
    ;

    // Source file path (if applicable)
    filePath?: string;

    // Computed route path (e.g., /portal/admin)
    routePath: string;

    // Route point information (if different from undefined, this node is a route endpoint)
    routePoint?: {
        key: string;

        href: {
            path: string; // Portal.Project.Edit

            parameters: string[]; // [ 'projectId' ]

            value: string; // '/portal/project/${projectId}/edit'
        }
    }

    // For 'variable' type: parameter information
    variableType?: 'required' | 'optional' | 'catch-all';

    // Depth level in the route tree (0 = root)
    depth: number;

    // Nested children nodes
    children?: GenerationRouteNode[];
}