

export interface RouteShapeData<T = 'view' | 'list'> {
    name?: T | (string | {});

    /**
     * When true, this directory is treated as transparent - its children are hoisted up to parent level.
     * Similar to container directories (groupName), but controlled via route data in layout/page files.
     * Example: If modules/layout.tsx has `$route = { transparent: true }`, then modules/catalog/page.tsx
     * will be accessible as catalog instead of modules.catalog
     */
    transparent?: boolean;

    /**
     * When true, this directory creates a nested object in the routing file.
     * By default (false), directory names are flattened into a single key (e.g., AuthSignIn).
     * When true, creates nested structure (e.g., Auth: { SignIn: ... }).
     * Example: If auth/layout.tsx has `$route = { container: true }`, then auth/sign-in/page.tsx
     * will be accessible as Auth.SignIn instead of AuthSignIn
     */
    container?: boolean;
}

/**
 * One entry in the breadcrumb trail.
 * - static route: `{ key }`
 * - `$` with a route key: `{ key, param }`
 * - `$` without a route key: `{ param }` (still a trail step — only the id)
 */
export type BreadcrumbStep = {
    key?: string;
    param?: string;
};

export type ResolveBreadcrumbsResult = {
    /** Trail in path order (keys and/or dynamic params). */
    steps: BreadcrumbStep[];
    /** All `$` / `$$$` values in path order (for building hrefs). */
    params: string[];
    /** Indices into `steps` that have a `param` (the dynamic ones). */
    dynamicIndices: number[];
};

/**
 * Builds a breadcrumb trail from pathname by walking navigationTree.
 * Every `$` becomes a step; `dynamicIndices` lists which steps are dynamic.
 */
export function resolveBreadcrumbs(
    pathname: string,
    navigationTree: any
): ResolveBreadcrumbsResult {
    // Remove query string and hash, then clean up slashes
    const cleanPath = pathname.split('?')[0].split('#')[0].replace(/^\/|\/$/g, '');

    const steps: BreadcrumbStep[] = [];
    const params: string[] = [];
    const dynamicIndices: number[] = [];

    const pushStep = (step: BreadcrumbStep) => {
        if (step.param !== undefined) {
            dynamicIndices.push(steps.length);
        }
        steps.push(step);
    };

    // Add root if it exists
    if (navigationTree._) {
        pushStep({ key: navigationTree._ });
    }

    // Root path only
    if (!cleanPath) {
        return { steps, params, dynamicIndices };
    }

    const segments = cleanPath.split('/');
    let currentNode = navigationTree;

    for (const segment of segments) {
        if (!currentNode || typeof currentNode !== 'object') {
            break;
        }

        // Try exact match first (including kebab-case like 'sign-in')
        if (currentNode[segment]) {
            currentNode = currentNode[segment];

            if (currentNode._ && typeof currentNode._ === 'string') {
                pushStep({ key: currentNode._ });
            }
        }
        // Try dynamic parameter ($) - matches any segment like [id]
        else if (currentNode.$) {
            params.push(segment);
            currentNode = currentNode.$;

            if (currentNode._ && typeof currentNode._ === 'string') {
                pushStep({ key: currentNode._, param: segment });
            } else {
                pushStep({ param: segment });
            }
        }
        // Try catch-all ($$$) - matches rest of path like [...slug]
        else if (currentNode.$$$) {
            params.push(segment);
            currentNode = currentNode.$$$;

            if (currentNode._ && typeof currentNode._ === 'string') {
                pushStep({ key: currentNode._, param: segment });
            } else {
                pushStep({ param: segment });
            }

            // Catch-all consumes the rest of the path
            break;
        } else {
            // No match found - stop here
            break;
        }
    }

    return { steps, params, dynamicIndices };
}

/**
 * Finds the active route key from navigationTree based on pathname
 * @param pathname - URL pathname (e.g., '/portal/modules/catalog/project/123/section/create')
 * @param navigationTree - The generated navigationTree object
 * @returns The route key (e.g., 'PortalModulesCatalogProjectProjectIdSectionCreate') or null
 * 
 * @example
 * const key = resolveRoutePointKey('/portal/modules/catalog', navigationTree);
 * // Returns: 'PortalModulesCatalog'
 * 
 * const key2 = resolveRoutePointKey('/portal/modules/catalog/project/123/section/create', navigationTree);
 * // Returns: 'PortalModulesCatalogProjectProjectIdSectionCreate'
 */
export function resolveRoutePointKey(pathname: string, navigationTree: any): string | null {
    // Remove query string and hash, then clean up slashes
    const cleanPath = pathname.split('?')[0].split('#')[0].replace(/^\/|\/$/g, '');
    
    // Root path
    if (!cleanPath) {
        return navigationTree._ || null;
    }
    
    const segments = cleanPath.split('/');
    let currentNode = navigationTree;
    let lastRouteKey: string | null = navigationTree._ || null;
    
    for (const segment of segments) {
        if (!currentNode || typeof currentNode !== 'object') {
            break;
        }
        
        // Try exact match first (including kebab-case like 'sign-in')
        if (currentNode[segment]) {
            currentNode = currentNode[segment];
            
            // Update last route key if this node has one
            if (currentNode._ && typeof currentNode._ === 'string') {
                lastRouteKey = currentNode._;
            }
        }
        // Try dynamic parameter ($) - matches any segment like [id]
        else if (currentNode.$) {
            currentNode = currentNode.$;
            
            // Update last route key if this node has one
            if (currentNode._ && typeof currentNode._ === 'string') {
                lastRouteKey = currentNode._;
            }
        }
        // Try catch-all ($$$) - matches rest of path like [...slug]
        else if (currentNode.$$$) {
            currentNode = currentNode.$$$;
            
            // Update last route key if this node has one
            if (currentNode._ && typeof currentNode._ === 'string') {
                lastRouteKey = currentNode._;
            }
            
            // Catch-all consumes the rest of the path
            break;
        }
        else {
            // No match found - return last known route key
            break;
        }
    }
    
    return lastRouteKey;
}

// BEZ reacta
// wrzuca mu się pathname
// a ten zwraca aktywny Route lub null
export function ActiveRouteProviderData() {

}

