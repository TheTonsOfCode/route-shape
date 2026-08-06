import { describe, expect, it, vi, beforeEach } from 'vitest';
import { analyzeRoutesTree } from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';
import {GenerationRouteNode} from "@/cli/core/generate/type.ts";

// Mock the file-matcher module
vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('complex-nested-routes - deep hierarchy with variables and containers', () => {
    const mockConfig: RouteShapeCLIConfig = {
        routePointFiles: ['page.tsx'],
        includes: ['app/[locale]/**/*.tsx'],
        excludes: ['node_modules'],
        outputRoutingFile: 'src/routing.ts',
        treatIncludeVariablesAsDirectories: true,
        containerizeDirectories: true,
        naming: {
            routeVariable: '$route',
        }
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should analyze complex nested route structure with auth, portal modules, and products', async () => {
        // Arrange - mock files based on the provided route structure
        const mockFiles = [
            'app/[locale]/page.tsx',
            'app/[locale]/auth/(main)/sign-in/page.tsx',
            'app/[locale]/auth/(main)/sign-up/page.tsx',
            'app/[locale]/auth/sign-out/page.tsx',
            'app/[locale]/portal/page.tsx',
            'app/[locale]/portal/modules/layout.tsx',
            'app/[locale]/portal/modules/catalog/page.tsx',
            'app/[locale]/portal/modules/catalog/project/[project_id]/page.tsx',
            'app/[locale]/portal/modules/catalog/project/[project_id]/section/[sectionId]/page.tsx',
            'app/[locale]/portal/modules/catalog/project/[project_id]/section/create/page.tsx',
            'app/[locale]/portal/modules/advanced/project/page.tsx',
            'app/[locale]/portal/modules/advanced/project/create/page.tsx',
            'app/[locale]/portal/modules/advanced/project/[project_id]/edit/page.tsx',
            'app/[locale]/products/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Mock extractRouteVariableData to return transparent: true for modules
        const routeVariableExtractor = await import('@/cli/core/generate/route-variable-extractor.ts');
        const extractSpy = vi.spyOn(routeVariableExtractor, 'extractRouteVariableData')
            .mockImplementation(async (filePath: string) => {
                if (filePath.includes('modules/layout.tsx')) {
                    return { transparent: true };
                }
                return null;
            });

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // function M(n: GenerationRouteNode): any {
        //     return ({
        //         name: n.name,
        //         routePointKey: n.routePoint?.key,
        //         rpPath: n.routePoint?.href.path,
        //         routePath: n.routePath,
        //         children: n.children?.map(M),
        //     })
        // }
        //
        // console.log(JSON.stringify(M(result), undefined, 2));

        // Restore original implementation
        extractSpy.mockRestore();

        // Assert - Root node
        expect(result.name).toBe('home');
        expect(result.type).toBe('directory');
        expect(result.routePath).toBe('/');
        expect(result.depth).toBe(0);
        expect(result.routePoint).toBeDefined();
        expect(result.routePoint?.key).toBe('Home');
        expect(result.routePoint?.href.path).toBe('Home');
        expect(result.routePoint?.href.parameters).toEqual([]);
        expect(result.routePoint?.href.value).toBe('/');
        expect(result.filePath).toBe('app/[locale]/page.tsx');
        expect(result.children).toHaveLength(3); // auth, portal, products

        // ========== AUTH ROUTES ==========
        const auth = result.children![0];
        expect(auth.name).toBe('auth');
        expect(auth.type).toBe('directory');
        expect(auth.routePath).toBe('/auth');
        expect(auth.depth).toBe(1);
        expect(auth.originalSegment).toBe('auth');
        expect(auth.children).toHaveLength(2); // (main) container and sign-out

        // Auth - (main) container directory
        const authMain = auth.children![0];
        expect(authMain.name).toBe('main');
        expect(authMain.type).toBe('container-directory');
        expect(authMain.routePath).toBe('/auth');
        expect(authMain.depth).toBe(2);
        expect(authMain.originalSegment).toBe('(main)');
        expect(authMain.children).toHaveLength(2); // sign-in and sign-up

        // Auth - sign-in
        const signIn = authMain.children![0];
        expect(signIn.name).toBe('sign-in');
        expect(signIn.type).toBe('directory');
        expect(signIn.routePath).toBe('/auth/sign-in');
        expect(signIn.depth).toBe(3);
        expect(signIn.originalSegment).toBe('sign-in');
        expect(signIn.routePoint).toBeDefined();
        expect(signIn.routePoint?.key).toBe('AuthSignIn');
        expect(signIn.routePoint?.href.path).toBe('Auth.SignIn');
        expect(signIn.routePoint?.href.parameters).toEqual([]);
        expect(signIn.routePoint?.href.value).toBe('/auth/sign-in');
        expect(signIn.filePath).toBe('app/[locale]/auth/(main)/sign-in/page.tsx');

        // Auth - sign-up
        const signUp = authMain.children![1];
        expect(signUp.name).toBe('sign-up');
        expect(signUp.type).toBe('directory');
        expect(signUp.routePath).toBe('/auth/sign-up');
        expect(signUp.depth).toBe(3);
        expect(signUp.originalSegment).toBe('sign-up');
        expect(signUp.routePoint).toBeDefined();
        expect(signUp.routePoint?.key).toBe('AuthSignUp');
        expect(signUp.routePoint?.href.path).toBe('Auth.SignUp');
        expect(signUp.routePoint?.href.parameters).toEqual([]);
        expect(signUp.routePoint?.href.value).toBe('/auth/sign-up');
        expect(signUp.filePath).toBe('app/[locale]/auth/(main)/sign-up/page.tsx');

        // Auth - sign-out (outside container)
        const signOut = auth.children![1];
        expect(signOut.name).toBe('sign-out');
        expect(signOut.type).toBe('directory');
        expect(signOut.routePath).toBe('/auth/sign-out');
        expect(signOut.depth).toBe(2);
        expect(signOut.originalSegment).toBe('sign-out');
        expect(signOut.routePoint).toBeDefined();
        expect(signOut.routePoint?.key).toBe('AuthSignOut');
        expect(signOut.routePoint?.href.path).toBe('Auth.SignOut');
        expect(signOut.routePoint?.href.parameters).toEqual([]);
        expect(signOut.routePoint?.href.value).toBe('/auth/sign-out');
        expect(signOut.filePath).toBe('app/[locale]/auth/sign-out/page.tsx');

        // ========== PORTAL ROUTES ==========
        const portal = result.children![1];
        expect(portal.name).toBe('portal');
        expect(portal.type).toBe('directory');
        expect(portal.routePath).toBe('/portal');
        expect(portal.depth).toBe(1);
        expect(portal.originalSegment).toBe('portal');
        expect(portal.routePoint).toBeDefined();
        expect(portal.routePoint?.key).toBe('Portal');
        expect(portal.routePoint?.href.path).toBe('Portal.Home');
        expect(portal.routePoint?.href.parameters).toEqual([]);
        expect(portal.routePoint?.href.value).toBe('/portal');
        expect(portal.filePath).toBe('app/[locale]/portal/page.tsx');
        expect(portal.children).toHaveLength(1); // modules

        // Portal - modules (transparent)
        const modules = portal.children![0];
        expect(modules.name).toBe('modules');
        expect(modules.type).toBe('directory');
        expect(modules.routePath).toBe('/portal/modules');
        expect(modules.depth).toBe(2);
        expect(modules.originalSegment).toBe('modules');
        expect(modules.routeData?.transparent).toBe(true);
        expect(modules.children).toHaveLength(2); // catalog and advanced

        // ========== CATALOG MODULE ==========
        const catalog = modules.children![0];
        expect(catalog.name).toBe('catalog');
        expect(catalog.type).toBe('directory');
        expect(catalog.routePath).toBe('/portal/modules/catalog');
        expect(catalog.depth).toBe(3);
        expect(catalog.originalSegment).toBe('catalog');
        expect(catalog.routePoint).toBeDefined();
        expect(catalog.routePoint?.key).toBe('PortalCatalog');
        expect(catalog.routePoint?.href.path).toBe('Portal.Catalog.Home');
        expect(catalog.routePoint?.href.parameters).toEqual([]);
        expect(catalog.routePoint?.href.value).toBe('/portal/modules/catalog');
        expect(catalog.filePath).toBe('app/[locale]/portal/modules/catalog/page.tsx');
        expect(catalog.children).toHaveLength(1); // project

        // Catalog - project
        const catalogProject = catalog.children![0];
        expect(catalogProject.name).toBe('project');
        expect(catalogProject.type).toBe('directory');
        expect(catalogProject.routePath).toBe('/portal/modules/catalog/project');
        expect(catalogProject.routePoint).toBeUndefined();
        expect(catalogProject.depth).toBe(4);
        expect(catalogProject.originalSegment).toBe('project');
        expect(catalogProject.children).toHaveLength(1); // [project_id]

        // Catalog - [project_id] variable
        const catalogProjectId = catalogProject.children![0];
        expect(catalogProjectId.name).toBe('project_id');
        expect(catalogProjectId.type).toBe('variable');
        expect(catalogProjectId.routePath).toBe('/portal/modules/catalog/project/[project_id]');
        expect(catalogProjectId.depth).toBe(5);
        expect(catalogProjectId.variableType).toBe('required');
        expect(catalogProjectId.originalSegment).toBe('[project_id]');
        expect(catalogProjectId.routePoint).toBeDefined();
        expect(catalogProjectId.routePoint?.key).toBe('PortalCatalogProjectView');
        expect(catalogProjectId.routePoint?.href.path).toBe('Portal.Catalog.Project.View');
        expect(catalogProjectId.routePoint?.href.parameters).toEqual(['projectId']);
        expect(catalogProjectId.routePoint?.href.value).toBe('/portal/modules/catalog/project/${projectId}');
        expect(catalogProjectId.filePath).toBe('app/[locale]/portal/modules/catalog/project/[project_id]/page.tsx');
        expect(catalogProjectId.children).toHaveLength(1); // section

        // Catalog - section
        const section = catalogProjectId.children![0];
        expect(section.name).toBe('section');
        expect(section.type).toBe('directory');
        expect(section.routePath).toBe('/portal/modules/catalog/project/[project_id]/section');
        expect(section.depth).toBe(6);
        expect(section.originalSegment).toBe('section');
        expect(section.children).toHaveLength(2); // [sectionId] and create

        // Catalog - [sectionId] variable
        const sectionId = section.children![0];
        expect(sectionId.name).toBe('sectionId');
        expect(sectionId.type).toBe('variable');
        expect(sectionId.routePath).toBe('/portal/modules/catalog/project/[project_id]/section/[sectionId]');
        expect(sectionId.depth).toBe(7);
        expect(sectionId.variableType).toBe('required');
        expect(sectionId.originalSegment).toBe('[sectionId]');
        expect(sectionId.routePoint).toBeDefined();
        expect(sectionId.routePoint?.key).toBe('PortalCatalogProjectSectionView');
        expect(sectionId.routePoint?.href.path).toBe('Portal.Catalog.Project.Section.View');
        expect(sectionId.routePoint?.href.parameters).toEqual(['projectId', 'sectionId']);
        expect(sectionId.routePoint?.href.value).toBe('/portal/modules/catalog/project/${projectId}/section/${sectionId}');
        expect(sectionId.filePath).toBe('app/[locale]/portal/modules/catalog/project/[project_id]/section/[sectionId]/page.tsx');

        // Catalog - section/create
        const sectionCreate = section.children![1];
        expect(sectionCreate.name).toBe('create');
        expect(sectionCreate.type).toBe('directory');
        expect(sectionCreate.routePath).toBe('/portal/modules/catalog/project/[project_id]/section/create');
        expect(sectionCreate.depth).toBe(7);
        expect(sectionCreate.originalSegment).toBe('create');
        expect(sectionCreate.routePoint).toBeDefined();
        expect(sectionCreate.routePoint?.key).toBe('PortalCatalogProjectSectionCreate');
        expect(sectionCreate.routePoint?.href.path).toBe('Portal.Catalog.Project.Section.Create');
        expect(sectionCreate.routePoint?.href.parameters).toEqual(['projectId']);
        expect(sectionCreate.routePoint?.href.value).toBe('/portal/modules/catalog/project/${projectId}/section/create');
        expect(sectionCreate.filePath).toBe('app/[locale]/portal/modules/catalog/project/[project_id]/section/create/page.tsx');

        // ========== ADVANCED MODULE ==========
        const advanced = modules.children![1];
        expect(advanced.name).toBe('advanced');
        expect(advanced.type).toBe('directory');
        expect(advanced.routePath).toBe('/portal/modules/advanced');
        expect(advanced.depth).toBe(3);
        expect(advanced.originalSegment).toBe('advanced');
        expect(advanced.children).toHaveLength(1); // project

        // Advanced - project
        const advancedProject = advanced.children![0];
        expect(advancedProject.name).toBe('project');
        expect(advancedProject.type).toBe('directory');
        expect(advancedProject.routePath).toBe('/portal/modules/advanced/project');
        expect(advancedProject.depth).toBe(4);
        expect(advancedProject.originalSegment).toBe('project');
        expect(advancedProject.routePoint).toBeDefined();
        expect(advancedProject.routePoint?.key).toBe('PortalAdvancedProject');
        expect(advancedProject.routePoint?.href.path).toBe('Portal.Advanced.Project.Home');
        expect(advancedProject.routePoint?.href.parameters).toEqual([]);
        expect(advancedProject.routePoint?.href.value).toBe('/portal/modules/advanced/project');
        expect(advancedProject.filePath).toBe('app/[locale]/portal/modules/advanced/project/page.tsx');
        expect(advancedProject.children).toHaveLength(2); // create and [project_id]

        // Advanced - project/create
        const advancedProjectCreate = advancedProject.children![0];
        expect(advancedProjectCreate.name).toBe('create');
        expect(advancedProjectCreate.type).toBe('directory');
        expect(advancedProjectCreate.routePath).toBe('/portal/modules/advanced/project/create');
        expect(advancedProjectCreate.depth).toBe(5);
        expect(advancedProjectCreate.originalSegment).toBe('create');
        expect(advancedProjectCreate.routePoint).toBeDefined();
        expect(advancedProjectCreate.routePoint?.key).toBe('PortalAdvancedProjectCreate');
        expect(advancedProjectCreate.routePoint?.href.path).toBe('Portal.Advanced.Project.Create');
        expect(advancedProjectCreate.routePoint?.href.parameters).toEqual([]);
        expect(advancedProjectCreate.routePoint?.href.value).toBe('/portal/modules/advanced/project/create');
        expect(advancedProjectCreate.filePath).toBe('app/[locale]/portal/modules/advanced/project/create/page.tsx');

        // Advanced - [project_id] variable
        const advancedProjectId = advancedProject.children![1];
        expect(advancedProjectId.name).toBe('project_id');
        expect(advancedProjectId.type).toBe('variable');
        expect(advancedProjectId.routePath).toBe('/portal/modules/advanced/project/[project_id]');
        expect(advancedProjectId.depth).toBe(5);
        expect(advancedProjectId.variableType).toBe('required');
        expect(advancedProjectId.originalSegment).toBe('[project_id]');
        expect(advancedProjectId.children).toHaveLength(1); // edit

        // Advanced - [project_id]/edit
        const advancedProjectEdit = advancedProjectId.children![0];
        expect(advancedProjectEdit.name).toBe('edit');
        expect(advancedProjectEdit.type).toBe('directory');
        expect(advancedProjectEdit.routePath).toBe('/portal/modules/advanced/project/[project_id]/edit');
        expect(advancedProjectEdit.depth).toBe(6);
        expect(advancedProjectEdit.originalSegment).toBe('edit');
        expect(advancedProjectEdit.routePoint).toBeDefined();
        expect(advancedProjectEdit.routePoint?.key).toBe('PortalAdvancedProjectEdit');
        expect(advancedProjectEdit.routePoint?.href.path).toBe('Portal.Advanced.Project.Edit');
        expect(advancedProjectEdit.routePoint?.href.parameters).toEqual(['projectId']);
        expect(advancedProjectEdit.routePoint?.href.value).toBe('/portal/modules/advanced/project/${projectId}/edit');
        expect(advancedProjectEdit.filePath).toBe('app/[locale]/portal/modules/advanced/project/[project_id]/edit/page.tsx');

        // ========== PRODUCTS ROUTE ==========
        const products = result.children![2];
        expect(products.name).toBe('products');
        expect(products.type).toBe('directory');
        expect(products.routePath).toBe('/products');
        expect(products.depth).toBe(1);
        expect(products.originalSegment).toBe('products');
        expect(products.routePoint).toBeDefined();
        expect(products.routePoint?.key).toBe('Products');
        expect(products.routePoint?.href.path).toBe('Products');
        expect(products.routePoint?.href.parameters).toEqual([]);
        expect(products.routePoint?.href.value).toBe('/products');
        expect(products.filePath).toBe('app/[locale]/products/page.tsx');
    });
});

