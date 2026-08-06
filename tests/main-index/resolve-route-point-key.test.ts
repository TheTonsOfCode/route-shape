import { describe, it, expect } from 'vitest';
import { resolveRoutePointKey } from '@/index.ts';

describe('getActiveRouteKey', () => {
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

    it('should return Home for root path', () => {
        expect(resolveRoutePointKey('/', navigationTree)).toBe('Home');
        expect(resolveRoutePointKey('', navigationTree)).toBe('Home');
    });

    it('should return route key for simple path', () => {
        expect(resolveRoutePointKey('/products', navigationTree)).toBe('Products');
        expect(resolveRoutePointKey('products', navigationTree)).toBe('Products');
    });

    it('should handle kebab-case segments', () => {
        expect(resolveRoutePointKey('/auth/sign-in', navigationTree)).toBe('AuthSignIn');
        expect(resolveRoutePointKey('/auth/sign-up', navigationTree)).toBe('AuthSignUp');
        expect(resolveRoutePointKey('/auth/sign-out', navigationTree)).toBe('AuthSignOut');
    });

    it('should return route key for nested path', () => {
        expect(resolveRoutePointKey('/portal', navigationTree)).toBe('Portal');
        expect(resolveRoutePointKey('/portal/modules/catalog', navigationTree)).toBe('PortalModulesCatalog');
    });

    it('should handle dynamic parameters ($)', () => {
        expect(resolveRoutePointKey('/portal/modules/catalog/project/123', navigationTree))
            .toBe('PortalModulesCatalogProjectProjectId');
        
        expect(resolveRoutePointKey('/portal/modules/catalog/project/abc-def-123', navigationTree))
            .toBe('PortalModulesCatalogProjectProjectId');
    });

    it('should handle nested dynamic parameters', () => {
        expect(resolveRoutePointKey('/portal/modules/catalog/project/123/section/456', navigationTree))
            .toBe('PortalModulesCatalogProjectProjectIdSectionSectionId');
    });

    it('should handle static route after dynamic parameter', () => {
        expect(resolveRoutePointKey('/portal/modules/catalog/project/123/section/create', navigationTree))
            .toBe('PortalModulesCatalogProjectProjectIdSectionCreate');
        
        expect(resolveRoutePointKey('/portal/modules/advanced/project/create', navigationTree))
            .toBe('PortalModulesAdvancedProjectCreate');
    });

    it('should handle dynamic parameter with nested static route', () => {
        expect(resolveRoutePointKey('/portal/modules/advanced/project/789/edit', navigationTree))
            .toBe('PortalModulesAdvancedProjectProjectIdEdit');
    });

    it('should remove query string', () => {
        expect(resolveRoutePointKey('/products?search=test', navigationTree)).toBe('Products');
        expect(resolveRoutePointKey('/auth/sign-in?redirect=/portal', navigationTree)).toBe('AuthSignIn');
    });

    it('should remove hash', () => {
        expect(resolveRoutePointKey('/products#section', navigationTree)).toBe('Products');
        expect(resolveRoutePointKey('/auth/sign-in#form', navigationTree)).toBe('AuthSignIn');
    });

    it('should handle query string and hash together', () => {
        expect(resolveRoutePointKey('/products?page=2#reviews', navigationTree)).toBe('Products');
    });

    it('should return last known route key for non-existent path', () => {
        expect(resolveRoutePointKey('/portal/nonexistent', navigationTree)).toBe('Portal');
        expect(resolveRoutePointKey('/portal/modules/catalog/nonexistent', navigationTree)).toBe('PortalModulesCatalog');
    });

    it('should return Home fallback for completely unmatched path', () => {
        // When path doesn't match any segments, returns Home as fallback
        expect(resolveRoutePointKey('/completely/unknown/path', navigationTree)).toBe('Home');
    });

    it('should handle trailing slash', () => {
        expect(resolveRoutePointKey('/products/', navigationTree)).toBe('Products');
        expect(resolveRoutePointKey('/auth/sign-in/', navigationTree)).toBe('AuthSignIn');
    });

    it('should handle path without leading slash', () => {
        expect(resolveRoutePointKey('products', navigationTree)).toBe('Products');
        expect(resolveRoutePointKey('auth/sign-in', navigationTree)).toBe('AuthSignIn');
    });
});

