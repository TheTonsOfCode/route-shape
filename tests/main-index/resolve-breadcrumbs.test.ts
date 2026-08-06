import { describe, it, expect } from 'vitest';
import { resolveBreadcrumbs } from '@/index.ts';

describe('getBreadcrumbs', () => {
    const navigationTree = {
        _: 'Home',
        auth: {
            'sign-in': { _: 'AuthSignIn' },
            'sign-up': { _: 'AuthSignUp' },
            'sign-out': { _: 'AuthSignOut' }
        },
        portal: {
            _: 'Portal',
            modules: {
                _transparent: true,
                catalog: {
                    _: 'PortalModulesCatalog',
                    project: {
                        $: {
                            _: 'PortalModulesCatalogProjectProjectId',
                            section: {
                                create: { _: 'PortalModulesCatalogProjectProjectIdSectionCreate' },
                                $: { _: 'PortalModulesCatalogProjectProjectIdSectionSectionId' }
                            }
                        }
                    }
                },
                advanced: {
                    project: {
                        _: 'PortalModulesAdvancedProject',
                        create: { _: 'PortalModulesAdvancedProjectCreate' },
                        $: {
                            edit: { _: 'PortalModulesAdvancedProjectProjectIdEdit' }
                        }
                    }
                }
            }
        },
        products: { _: 'Products' }
    };

    it('should return only Home for root path', () => {
        const result = resolveBreadcrumbs('/', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }]);
        expect(result.params).toEqual([]);
        expect(result.dynamicIndices).toEqual([]);
    });

    it('should build breadcrumbs for simple path', () => {
        const result = resolveBreadcrumbs('/products', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'Products' }]);
        expect(result.params).toEqual([]);
        expect(result.dynamicIndices).toEqual([]);
    });

    it('should build breadcrumbs for nested path', () => {
        const result = resolveBreadcrumbs('/auth/sign-in', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'AuthSignIn' }]);
        expect(result.params).toEqual([]);
    });

    it('should build breadcrumbs for portal path', () => {
        const result = resolveBreadcrumbs('/portal', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'Portal' }]);
        expect(result.params).toEqual([]);
    });

    it('should build breadcrumbs for nested portal path', () => {
        const result = resolveBreadcrumbs('/portal/modules/catalog', navigationTree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Portal' },
            { key: 'PortalModulesCatalog' },
        ]);
        expect(result.params).toEqual([]);
        expect(result.dynamicIndices).toEqual([]);
    });

    it('should build breadcrumbs with dynamic parameter', () => {
        const result = resolveBreadcrumbs('/portal/modules/catalog/project/123', navigationTree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Portal' },
            { key: 'PortalModulesCatalog' },
            { key: 'PortalModulesCatalogProjectProjectId', param: '123' },
        ]);
        expect(result.params).toEqual(['123']);
        expect(result.dynamicIndices).toEqual([3]);
    });

    it('should build breadcrumbs with nested dynamic parameters', () => {
        const result = resolveBreadcrumbs('/portal/modules/catalog/project/123/section/456', navigationTree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Portal' },
            { key: 'PortalModulesCatalog' },
            { key: 'PortalModulesCatalogProjectProjectId', param: '123' },
            { key: 'PortalModulesCatalogProjectProjectIdSectionSectionId', param: '456' },
        ]);
        expect(result.params).toEqual(['123', '456']);
        expect(result.dynamicIndices).toEqual([3, 4]);
    });

    it('should build breadcrumbs for static route after dynamic parameter', () => {
        const result = resolveBreadcrumbs('/portal/modules/catalog/project/123/section/create', navigationTree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Portal' },
            { key: 'PortalModulesCatalog' },
            { key: 'PortalModulesCatalogProjectProjectId', param: '123' },
            { key: 'PortalModulesCatalogProjectProjectIdSectionCreate' },
        ]);
        expect(result.params).toEqual(['123']);
        expect(result.dynamicIndices).toEqual([3]);
    });

    it('should keep a param-only step when $ has no route key', () => {
        const result = resolveBreadcrumbs('/portal/modules/advanced/project/789/edit', navigationTree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Portal' },
            { key: 'PortalModulesAdvancedProject' },
            { param: '789' },
            { key: 'PortalModulesAdvancedProjectProjectIdEdit' },
        ]);
        expect(result.params).toEqual(['789']);
        expect(result.dynamicIndices).toEqual([3]);
    });

    it('should interleave keyed and param-only dynamic steps', () => {
        const tree = {
            _: 'Home',
            posts: {
                _: 'Posts',
                $: {
                    _: 'PostView',
                    replies: {
                        $: {
                            preview: { _: 'ReplyPreview' },
                        },
                    },
                },
            },
        };

        const result = resolveBreadcrumbs('/posts/aaa/replies/bbb/preview', tree);

        expect(result.steps).toEqual([
            { key: 'Home' },
            { key: 'Posts' },
            { key: 'PostView', param: 'aaa' },
            { param: 'bbb' },
            { key: 'ReplyPreview' },
        ]);
        expect(result.params).toEqual(['aaa', 'bbb']);
        expect(result.dynamicIndices).toEqual([2, 3]);
    });

    it('should handle query string', () => {
        const result = resolveBreadcrumbs('/products?search=test', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'Products' }]);
        expect(result.params).toEqual([]);
    });

    it('should handle hash', () => {
        const result = resolveBreadcrumbs('/auth/sign-in#form', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'AuthSignIn' }]);
        expect(result.params).toEqual([]);
    });

    it('should handle trailing slash', () => {
        const result = resolveBreadcrumbs('/products/', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'Products' }]);
        expect(result.params).toEqual([]);
    });

    it('should return only matched breadcrumbs for non-existent path', () => {
        const result = resolveBreadcrumbs('/portal/nonexistent', navigationTree);

        expect(result.steps).toEqual([{ key: 'Home' }, { key: 'Portal' }]);
        expect(result.params).toEqual([]);
    });

    it('should handle complex dynamic parameters like UUIDs', () => {
        const result = resolveBreadcrumbs(
            '/portal/modules/catalog/project/abc-123-def-456/section/xyz-789',
            navigationTree
        );

        expect(result.params).toEqual(['abc-123-def-456', 'xyz-789']);
        expect(result.dynamicIndices).toEqual([3, 4]);
    });

    it('should handle numeric IDs', () => {
        const result = resolveBreadcrumbs('/portal/modules/advanced/project/42/edit', navigationTree);

        expect(result.params).toEqual(['42']);
        expect(result.dynamicIndices).toEqual([3]);
        expect(result.steps[3]).toEqual({ param: '42' });
    });

    it('should return keys that can be used with routingPoints', () => {
        const routingPoints = {
            Home: { href: 'ROUTING.Home', label: 'Home' },
            Portal: { href: 'ROUTING.Portal.Home', label: 'Portal' },
            PortalModulesCatalog: { href: 'ROUTING.Portal.Catalog.Home', label: 'Catalog' },
            PortalModulesCatalogProjectProjectId: { href: 'ROUTING.Portal.Catalog.Project.View', icon: 'building' },
            PortalModulesCatalogProjectProjectIdSectionCreate: { href: 'ROUTING.Portal.Catalog.Project.Section.Create', label: 'Create Section' },
        };

        const result = resolveBreadcrumbs('/portal/modules/catalog/project/123/section/create', navigationTree);

        const breadcrumbItems = result.steps
            .filter((step) => step.key)
            .map((step) => routingPoints[step.key as keyof typeof routingPoints]);

        expect(breadcrumbItems).toHaveLength(5);
        expect(breadcrumbItems[0]).toEqual({ href: 'ROUTING.Home', label: 'Home' });
        expect(breadcrumbItems[1]).toEqual({ href: 'ROUTING.Portal.Home', label: 'Portal' });
        expect(breadcrumbItems[2]).toEqual({ href: 'ROUTING.Portal.Catalog.Home', label: 'Catalog' });
        expect(breadcrumbItems[3]).toEqual({ href: 'ROUTING.Portal.Catalog.Project.View', icon: 'building' });
        expect(breadcrumbItems[4]).toEqual({ href: 'ROUTING.Portal.Catalog.Project.Section.Create', label: 'Create Section' });
    });
});
