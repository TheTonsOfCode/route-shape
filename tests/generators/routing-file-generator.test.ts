import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { generateRoutingFile } from '@/cli/core/generate/routing-file-writer.ts';
import { GenerationRouteNode } from '@/cli/core/generate/type.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import { existsSync, readFileSync, unlinkSync, mkdirSync } from 'node:fs';
import { dirname } from 'pathe';

describe('routing-file-generator', () => {
    const testOutputDir = 'tests/temp';
    const testOutputFile = `${testOutputDir}/test-routing.ts`;

    beforeEach(() => {
        // Create temp directory if it doesn't exist
        if (!existsSync(testOutputDir)) {
            mkdirSync(testOutputDir, { recursive: true });
        }
        
        // Clean up any existing test file
        if (existsSync(testOutputFile)) {
            unlinkSync(testOutputFile);
        }
    });

    afterEach(() => {
        // Clean up test file
        if (existsSync(testOutputFile)) {
            unlinkSync(testOutputFile);
        }
    });

    it('should generate a simple routing file with static routes', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'about',
                    type: 'directory',
                    routePath: '/about',
                    depth: 1,
                    routePoint: { key: 'About', href: { path: 'About', parameters: [], value: '/about' } },
                },
                {
                    name: 'contact',
                    type: 'directory',
                    routePath: '/contact',
                    depth: 1,
                    routePoint: { key: 'Contact', href: { path: 'Contact', parameters: [], value: '/contact' } },
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).toContain("Home: '/'");
        expect(generatedContent).toContain("About: '/about'");
        expect(generatedContent).toContain("Contact: '/contact'");
    });

    it('should generate routing file with nested routes', async () => {
        // Arrange - with containerizeDirectories: true to create nested objects
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true, // Enable containerization
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal.Home', parameters: [], value: '/portal' } },
                    children: [
                        {
                            name: 'settings',
                            type: 'directory',
                            routePath: '/portal/settings',
                            depth: 2,
                            routePoint: { key: 'PortalSettings', href: { path: 'Portal.Settings', parameters: [], value: '/portal/settings' } },
                        },
                        {
                            name: 'profile',
                            type: 'directory',
                            routePath: '/portal/profile',
                            depth: 2,
                            routePoint: { key: 'PortalProfile', href: { path: 'Portal.Profile', parameters: [], value: '/portal/profile' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).toContain('Portal:');
        expect(generatedContent).toContain("Home: '/portal'");
        expect(generatedContent).toContain("Settings: '/portal/settings'");
        expect(generatedContent).toContain("Profile: '/portal/profile'");
    });

    it('should generate routing file with dynamic routes (functions)', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routeParametersCase: 'camel',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'users',
                    type: 'directory',
                    routePath: '/users',
                    depth: 1,
                    children: [
                        {
                            name: 'id',
                            type: 'variable',
                            variableType: 'required',
                            routePath: '/users/[id]',
                            depth: 2,
                            routePoint: { key: 'UsersId', href: { path: 'Users.Id', parameters: ['id'], value: '/users/${id}' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).toContain('Users:');
        expect(generatedContent).toContain('(id) =>');
        expect(generatedContent).toContain('`/users/${id}`');
    });

    it('should generate routing file with multiple dynamic parameters', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routeParametersCase: 'camel',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true, // Enable containerization for nested structure
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'posts',
                    type: 'directory',
                    routePath: '/posts',
                    depth: 1,
                    children: [
                        {
                            name: 'post_id',
                            type: 'variable',
                            variableType: 'required',
                            routePath: '/posts/[post_id]',
                            depth: 2,
                            children: [
                                {
                                    name: 'comments',
                                    type: 'directory',
                                    routePath: '/posts/[post_id]/comments',
                                    depth: 3,
                                    children: [
                                        {
                                            name: 'comment_id',
                                            type: 'variable',
                                            variableType: 'required',
                                            routePath: '/posts/[post_id]/comments/[comment_id]',
                                            depth: 4,
                                            routePoint: { key: 'PostsCommentsCommentId', href: { path: 'Posts.Comments.CommentId', parameters: ['postId', 'commentId'], value: '/posts/${postId}/comments/${commentId}' } },
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).toContain('Posts:');
        expect(generatedContent).toContain('(postId, commentId) =>');
        expect(generatedContent).toContain('`/posts/${postId}/comments/${commentId}`');
    });

    it('should use custom routing variable name', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'myCustomRoutes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const myCustomRoutes');
        expect(generatedContent).toContain("Home: '/'");
        expect(generatedContent).not.toContain('export const routes');
    });

    it('should handle container directories correctly', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'auth',
                    type: 'container-directory',
                    routePath: '/',
                    depth: 1,
                    children: [
                        {
                            name: 'sign-in',
                            type: 'directory',
                            routePath: '/sign-in',
                            depth: 2,
                            routePoint: { key: 'SignIn', href: { path: 'SignIn', parameters: [], value: '/sign-in' } },
                        },
                        {
                            name: 'sign-up',
                            type: 'directory',
                            routePath: '/sign-up',
                            depth: 2,
                            routePoint: { key: 'SignUp', href: { path: 'SignUp', parameters: [], value: '/sign-up' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        // Container directories should not appear in the output
        expect(generatedContent).not.toContain('Auth:');
        // But their children should be at root level (transformed to PascalCase)
        expect(generatedContent).toContain("SignIn: '/sign-in'");
        expect(generatedContent).toContain("SignUp: '/sign-up'");
    });

    it('should generate routing with typed parameters when routeParametersType is set', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routeParametersCase: 'pascal',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            routeParametersType: 'string',
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'users',
                    type: 'directory',
                    routePath: '/users',
                    depth: 1,
                    children: [
                        {
                            name: 'id',
                            type: 'variable',
                            variableType: 'required',
                            routePath: '/users/[id]',
                            depth: 2,
                            routePoint: { key: 'UsersId', href: { path: 'UsersId', parameters: ['Id'], value: '/users/${Id}' } },
                        },
                    ],
                },
                {
                    name: 'posts',
                    type: 'directory',
                    routePath: '/posts',
                    depth: 1,
                    children: [
                        {
                            name: 'post_id',
                            type: 'variable',
                            variableType: 'required',
                            routePath: '/posts/[post_id]',
                            depth: 2,
                            children: [
                                {
                                    name: 'comments',
                                    type: 'directory',
                                    routePath: '/posts/[post_id]/comments',
                                    depth: 3,
                                    children: [
                                        {
                                            name: 'comment_id',
                                            type: 'variable',
                                            variableType: 'required',
                                            routePath: '/posts/[post_id]/comments/[comment_id]',
                                            depth: 4,
                                            routePoint: { key: 'PostsCommentsCommentId', href: { path: 'PostsCommentsCommentId', parameters: ['PostId', 'CommentId'], value: '/posts/${PostId}/comments/${CommentId}' } },
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Check single parameter with type (pascal case explicitly set in this test)
        expect(generatedContent).toContain('(Id: string) =>');
        expect(generatedContent).toContain('`/users/${Id}`');
        
        // Check multiple parameters with types (pascal case explicitly set in this test)
        expect(generatedContent).toContain('(PostId: string, CommentId: string) =>');
        expect(generatedContent).toContain('`/posts/${PostId}/comments/${CommentId}`');
    });

    it('should generate routing without typed parameters when routeParametersType is not set', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routeParametersCase: 'camel',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            // routeParametersType not set
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'users',
                    type: 'directory',
                    routePath: '/users',
                    depth: 1,
                    children: [
                        {
                            name: 'user_id',
                            type: 'variable',
                            variableType: 'required',
                            routePath: '/users/[user_id]',
                            depth: 2,
                            routePoint: { key: 'UsersUserId', href: { path: 'UsersUserId', parameters: ['userId'], value: '/users/${userId}' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Check parameter without type annotation
        expect(generatedContent).toContain('(userId) =>');
        expect(generatedContent).not.toContain('userId: string');
        expect(generatedContent).toContain('`/users/${userId}`');
    });

    it('should handle complex nested structure with variables that have both route points and children', async () => {
        // Arrange - Based on real-world structure from user logs
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            routeParametersType: 'string',
            containerizeDirectories: true, // Enable containerization for nested structure
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal.Home', parameters: [], value: '/portal' } },
                    children: [
                        {
                            name: 'modules',
                            type: 'directory',
                            routePath: '/portal/modules',
                            depth: 2,
                            children: [
                                {
                                    name: 'catalog',
                                    type: 'directory',
                                    routePath: '/portal/modules/catalog',
                                    depth: 3,
                                    routePoint: { key: 'PortalCatalog', href: { path: 'Portal.Catalog.Home', parameters: [], value: '/portal/modules/catalog' } },
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/catalog/project',
                                            depth: 4,
                                            children: [
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    variableType: 'required',
                                                    routePath: '/portal/modules/catalog/project/[project_id]',
                                                    depth: 5,
                                                    routePoint: { key: 'PortalCatalogProjectProjectId', href: { path: 'Portal.Catalog.Project.ProjectId', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}' } },
                                                    children: [
                                                        {
                                                            name: 'section',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/catalog/project/[project_id]/section',
                                                            depth: 6,
                                                            children: [
                                                                {
                                                                    name: 'create',
                                                                    type: 'directory',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/create',
                                                                    depth: 7,
                                                                    routePoint: { key: 'PortalCatalogProjectProjectIdSectionCreate', href: { path: 'Portal.Catalog.Project.Section.Create', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}/section/create' } },
                                                                },
                                                                {
                                                                    name: 'sectionId',
                                                                    type: 'variable',
                                                                    variableType: 'required',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/[sectionId]',
                                                                    depth: 7,
                                                                    routePoint: { key: 'PortalCatalogProjectProjectIdSectionSectionId', href: { path: 'Portal.Catalog.Project.Section.SectionId', parameters: ['projectId', 'sectionId'], value: '/portal/modules/catalog/project/${projectId}/section/${sectionId}' } },
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                                {
                                    name: 'advanced',
                                    type: 'directory',
                                    routePath: '/portal/modules/advanced',
                                    depth: 3,
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/advanced/project',
                                            depth: 4,
                                            routePoint: { key: 'PortalAdvancedProject', href: { path: 'Portal.Advanced.Project.Home', parameters: [], value: '/portal/modules/advanced/project' } },
                                            children: [
                                                {
                                                    name: 'create',
                                                    type: 'directory',
                                                    routePath: '/portal/modules/advanced/project/create',
                                                    depth: 5,
                                                    routePoint: { key: 'PortalAdvancedProjectCreate', href: { path: 'Portal.Advanced.Project.Create', parameters: [], value: '/portal/modules/advanced/project/create' } },
                                                },
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    variableType: 'required',
                                                    routePath: '/portal/modules/advanced/project/[project_id]',
                                                    depth: 5,
                                                    children: [
                                                        {
                                                            name: 'edit',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/advanced/project/[project_id]/edit',
                                                            depth: 6,
                                                            routePoint: { key: 'PortalAdvancedProjectProjectIdEdit', href: { path: 'Portal.Advanced.Project.Edit', parameters: ['projectId'], value: '/portal/modules/advanced/project/${projectId}/edit' } },
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Check root
        expect(generatedContent).toContain("Home: '/'");
        
        // Check portal structure
        expect(generatedContent).toContain('Portal:');
        expect(generatedContent).toContain("Home: '/portal'");
        
        // Check catalog with nested variable that has children
        expect(generatedContent).toContain('Catalog:');
        expect(generatedContent).toContain("Home: '/portal/modules/catalog'");
        expect(generatedContent).toContain('Project:');
        
        // Variable [project_id] has route point and children - uses its own name as key
        expect(generatedContent).toContain('ProjectId: (projectId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/catalog/project/${projectId}`');
        
        // Check section children under the variable
        expect(generatedContent).toContain('Section:');
        expect(generatedContent).toContain('Create: (projectId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/catalog/project/${projectId}/section/create`');
        expect(generatedContent).toContain('SectionId: (projectId: string, sectionId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/catalog/project/${projectId}/section/${sectionId}`');
        
        // Check advanced project structure
        expect(generatedContent).toContain('Advanced:');
        expect(generatedContent).toContain("Home: '/portal/modules/advanced/project'");
        expect(generatedContent).toContain("Create: '/portal/modules/advanced/project/create'");
        
        // Variable without route point should have children nested
        expect(generatedContent).toContain('Edit: (projectId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/advanced/project/${projectId}/edit`');
    });

    it('should flatten variables when containerizeDirectories is false', async () => {
        // Arrange - test with variableRouteKey
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                variableRouteKey: 'View', // Use View instead of Home for variables
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            routeParametersType: 'string',
            containerizeDirectories: false, // Enable containerization for nested structure
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    children: [
                        {
                            name: 'modules',
                            type: 'directory',
                            routePath: '/portal/modules',
                            depth: 2,
                            children: [
                                {
                                    name: 'catalog',
                                    type: 'directory',
                                    routePath: '/portal/modules/catalog',
                                    depth: 3,
                                    routePoint: { key: 'PortalCatalog', href: { path: 'Portal.Catalog.Home', parameters: [], value: '/portal/modules/catalog' } },
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/catalog/project',
                                            depth: 4,
                                            children: [
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    variableType: 'required',
                                                    routePath: '/portal/modules/catalog/project/[project_id]',
                                                    depth: 5,
                                                    routePoint: { key: 'PortalCatalogProjectView', href: { path: 'Portal.Catalog.Project.View', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}' } },
                                                    children: [
                                                        {
                                                            name: 'section',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/catalog/project/[project_id]/section',
                                                            depth: 6,
                                                            children: [
                                                                {
                                                                    name: 'create',
                                                                    type: 'directory',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/create',
                                                                    depth: 7,
                                                                    routePoint: { key: 'PortalCatalogProjectSectionCreate', href: { path: 'Portal.Catalog.Project.Section.Create', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}/section/create' } },
                                                                },
                                                                {
                                                                    name: 'sectionId',
                                                                    type: 'variable',
                                                                    variableType: 'required',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/[sectionId]',
                                                                    depth: 7,
                                                                    routePoint: { key: 'PortalCatalogProjectSectionView', href: { path: 'Portal.Catalog.Project.Section.View', parameters: ['projectId', 'sectionId'], value: '/portal/modules/catalog/project/${projectId}/section/${sectionId}' } },
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                                {
                                    name: 'advanced',
                                    type: 'directory',
                                    routePath: '/portal/modules/advanced',
                                    depth: 3,
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/advanced/project',
                                            depth: 4,
                                            routePoint: { key: 'PortalAdvancedProject', href: { path: 'Portal.Advanced.Project.Home', parameters: [], value: '/portal/modules/advanced/project' } },
                                            children: [
                                                {
                                                    name: 'create',
                                                    type: 'directory',
                                                    routePath: '/portal/modules/advanced/project/create',
                                                    depth: 5,
                                                    routePoint: { key: 'PortalAdvancedProjectCreate', href: { path: 'Portal.Advanced.Project.Create', parameters: [], value: '/portal/modules/advanced/project/create' } },
                                                },
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    variableType: 'required',
                                                    routePath: '/portal/modules/advanced/project/[project_id]',
                                                    depth: 5,
                                                    children: [
                                                        {
                                                            name: 'edit',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/advanced/project/[project_id]/edit',
                                                            depth: 6,
                                                            routePoint: { key: 'PortalAdvancedProjectProjectIdEdit', href: { path: 'Portal.Advanced.Project.Edit', parameters: ['projectId'], value: '/portal/modules/advanced/project/${projectId}/edit' } },
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Catalog structure - variable with route point and children
        expect(generatedContent).toContain('Catalog:');
        expect(generatedContent).toContain("Home: '/portal/modules/catalog'");
        expect(generatedContent).toContain('Project:');
        
        // ProjectId variable is flattened but keeps its route point as "View"
        expect(generatedContent).not.toContain('ProjectId:');
        expect(generatedContent).toContain('View: (projectId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/catalog/project/${projectId}`');
        
        // Section children - sectionId is a variable with route point, should also get View key
        expect(generatedContent).toContain('Section:');
        expect(generatedContent).toContain('Create: (projectId: string) =>');
        // Note: Section's child (sectionId variable) gets flattened recursively  
        expect(generatedContent).toContain('View: (projectId: string, sectionId: string) =>'); // SectionId becomes View
        expect(generatedContent).toContain('`/portal/modules/catalog/project/${projectId}/section/${sectionId}`');
        
        // Advanced project - variable without route point is completely flattened
        expect(generatedContent).toContain('Advanced:');
        expect(generatedContent).toContain("Home: '/portal/modules/advanced/project'");
        expect(generatedContent).toContain("Create: '/portal/modules/advanced/project/create'");
        expect(generatedContent).toContain('Edit: (projectId: string) =>');
        expect(generatedContent).toContain('`/portal/modules/advanced/project/${projectId}/edit`');
    });

    it('should flatten directory keys by default (containerizeDirectories: false)', async () => {
        // Arrange - test the new default behavior: flattening directory keys
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: false, // Default: flatten directory names
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'auth',
                    type: 'directory',
                    routePath: '/auth',
                    depth: 1,
                    children: [
                        {
                            name: 'signIn',
                            type: 'directory',
                            routePath: '/auth/sign-in',
                            depth: 2,
                            routePoint: { key: 'AuthSignIn', href: { path: 'AuthSignIn', parameters: [], value: '/auth/sign-in' } },
                        },
                        {
                            name: 'signUp',
                            type: 'directory',
                            routePath: '/auth/sign-up',
                            depth: 2,
                            routePoint: { key: 'AuthSignUp', href: { path: 'AuthSignUp', parameters: [], value: '/auth/sign-up' } },
                        },
                        {
                            name: 'signOut',
                            type: 'directory',
                            routePath: '/auth/sign-out',
                            depth: 2,
                            routePoint: { key: 'AuthSignOut', href: { path: 'AuthSignOut', parameters: [], value: '/auth/sign-out' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Keys should be flattened: AuthSignIn, AuthSignUp, AuthSignOut (not nested under Auth)
        expect(generatedContent).not.toContain('Auth:');
        expect(generatedContent).toContain("AuthSignIn: '/auth/sign-in'");
        expect(generatedContent).toContain("AuthSignUp: '/auth/sign-up'");
        expect(generatedContent).toContain("AuthSignOut: '/auth/sign-out'");
    });

    it('should containerize specific directory with container: true in RouteData', async () => {
        // Arrange - test container: true in RouteData overrides default
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx', 'layout.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: false, // Default: flatten
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'auth',
                    type: 'directory',
                    routePath: '/auth',
                    depth: 1,
                    routeData: { container: true }, // This directory should be containerized
                    children: [
                        {
                            name: 'signIn',
                            type: 'directory',
                            routePath: '/auth/sign-in',
                            depth: 2,
                            routePoint: { key: 'AuthSignIn', href: { path: 'Auth.SignIn', parameters: [], value: '/auth/sign-in' } },
                        },
                        {
                            name: 'signUp',
                            type: 'directory',
                            routePath: '/auth/sign-up',
                            depth: 2,
                            routePoint: { key: 'AuthSignUp', href: { path: 'Auth.SignUp', parameters: [], value: '/auth/sign-up' } },
                        },
                    ],
                },
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    children: [
                        {
                            name: 'settings',
                            type: 'directory',
                            routePath: '/portal/settings',
                            depth: 2,
                            routePoint: { key: 'PortalSettings', href: { path: 'PortalSettings', parameters: [], value: '/portal/settings' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Auth should be containerized (nested structure)
        expect(generatedContent).toContain('Auth:');
        expect(generatedContent).toContain("SignIn: '/auth/sign-in'");
        expect(generatedContent).toContain("SignUp: '/auth/sign-up'");
        
        // Portal should be flattened (default behavior)
        expect(generatedContent).not.toContain('Portal:');
        expect(generatedContent).toContain("PortalSettings: '/portal/settings'");
    });

    it('should handle real-world complex structure with container-directory, transparent, and variables', async () => {
        // Arrange - based on actual user structure
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: false, // Default: flatten
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'auth',
                    type: 'directory',
                    routePath: '/auth',
                    depth: 1,
                    children: [
                        {
                            name: 'main',
                            type: 'container-directory',
                            routePath: '/auth',
                            depth: 2,
                            children: [
                                {
                                    name: 'sign-in',
                                    type: 'directory',
                                    routePath: '/auth/sign-in',
                                    depth: 3,
                                    routePoint: { key: 'AuthSignIn', href: { path: 'AuthSignIn', parameters: [], value: '/auth/sign-in' } },
                                },
                                {
                                    name: 'sign-up',
                                    type: 'directory',
                                    routePath: '/auth/sign-up',
                                    depth: 3,
                                    routePoint: { key: 'AuthSignUp', href: { path: 'AuthSignUp', parameters: [], value: '/auth/sign-up' } },
                                },
                            ],
                        },
                        {
                            name: 'sign-out',
                            type: 'directory',
                            routePath: '/auth/sign-out',
                            depth: 2,
                            routePoint: { key: 'AuthSignOut', href: { path: 'AuthSignOut', parameters: [], value: '/auth/sign-out' } },
                        },
                    ],
                },
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal', parameters: [], value: '/portal' } },
                    children: [
                        {
                            name: 'modules',
                            type: 'directory',
                            routePath: '/portal/modules',
                            depth: 2,
                            routeData: { transparent: true },
                            children: [
                                {
                                    name: 'catalog',
                                    type: 'directory',
                                    routePath: '/portal/modules/catalog',
                                    depth: 3,
                                    routePoint: { key: 'PortalCatalog', href: { path: 'PortalCatalog', parameters: [], value: '/portal/modules/catalog' } },
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/catalog/project',
                                            depth: 4,
                                            children: [
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    routePath: '/portal/modules/catalog/project/[project_id]',
                                                    depth: 5,
                                                    variableType: 'required',
                                                    routePoint: { key: 'PortalCatalogProjectView', href: { path: 'PortalCatalogProjectView', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}' } },
                                                    children: [
                                                        {
                                                            name: 'section',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/catalog/project/[project_id]/section',
                                                            depth: 6,
                                                            children: [
                                                                {
                                                                    name: 'sectionId',
                                                                    type: 'variable',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/[sectionId]',
                                                                    depth: 7,
                                                                    variableType: 'required',
                                                                    routePoint: { key: 'PortalCatalogProjectSectionView', href: { path: 'PortalCatalogProjectSectionView', parameters: ['projectId', 'sectionId'], value: '/portal/modules/catalog/project/${projectId}/section/${sectionId}' } },
                                                                },
                                                                {
                                                                    name: 'create',
                                                                    type: 'directory',
                                                                    routePath: '/portal/modules/catalog/project/[project_id]/section/create',
                                                                    depth: 7,
                                                                    routePoint: { key: 'PortalCatalogProjectSectionCreate', href: { path: 'PortalCatalogProjectSectionCreate', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}/section/create' } },
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                                {
                                    name: 'advanced',
                                    type: 'directory',
                                    routePath: '/portal/modules/advanced',
                                    depth: 3,
                                    children: [
                                        {
                                            name: 'project',
                                            type: 'directory',
                                            routePath: '/portal/modules/advanced/project',
                                            depth: 4,
                                            routePoint: { key: 'PortalAdvancedProject', href: { path: 'PortalAdvancedProject', parameters: [], value: '/portal/modules/advanced/project' } },
                                            children: [
                                                {
                                                    name: 'create',
                                                    type: 'directory',
                                                    routePath: '/portal/modules/advanced/project/create',
                                                    depth: 5,
                                                    routePoint: { key: 'PortalAdvancedProjectCreate', href: { path: 'PortalAdvancedProjectCreate', parameters: [], value: '/portal/modules/advanced/project/create' } },
                                                },
                                                {
                                                    name: 'project_id',
                                                    type: 'variable',
                                                    routePath: '/portal/modules/advanced/project/[project_id]',
                                                    depth: 5,
                                                    variableType: 'required',
                                                    children: [
                                                        {
                                                            name: 'edit',
                                                            type: 'directory',
                                                            routePath: '/portal/modules/advanced/project/[project_id]/edit',
                                                            depth: 6,
                                                            routePoint: { key: 'PortalAdvancedProjectProjectIdEdit', href: { path: 'PortalAdvancedProjectProjectIdEdit', parameters: ['projectId'], value: '/portal/modules/advanced/project/${projectId}/edit' } },
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                {
                    name: 'products',
                    type: 'directory',
                    routePath: '/products',
                    depth: 1,
                    routePoint: { key: 'Products', href: { path: 'Products', parameters: [], value: '/products' } },
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Root
        expect(generatedContent).toContain("Home: '/'");
        
        // Auth routes - flattened (container-directory should be skipped)
        expect(generatedContent).toContain("AuthSignIn: '/auth/sign-in'");
        expect(generatedContent).toContain("AuthSignUp: '/auth/sign-up'");
        expect(generatedContent).toContain("AuthSignOut: '/auth/sign-out'");
        
        // Portal - has route point so should exist
        expect(generatedContent).toContain("Portal: '/portal'");
        
        // Modules is transparent, so Catalog and Advanced should be flattened directly under Portal
        expect(generatedContent).not.toContain('Modules:');
        expect(generatedContent).toContain("PortalCatalog: '/portal/modules/catalog'");
        
        // Catalog's project with variable - flattened
        expect(generatedContent).toContain("PortalCatalogProjectView:");
        expect(generatedContent).toContain("(projectId) => `/portal/modules/catalog/project/${projectId}`");
        
        // Section children under catalog project variable - flattened
        expect(generatedContent).toContain("PortalCatalogProjectSectionCreate:");
        expect(generatedContent).toContain("(projectId) => `/portal/modules/catalog/project/${projectId}/section/create`");
        expect(generatedContent).toContain("PortalCatalogProjectSectionView:");
        expect(generatedContent).toContain("(projectId, sectionId) => `/portal/modules/catalog/project/${projectId}/section/${sectionId}`");
        
        // Advanced project - flattened
        expect(generatedContent).toContain("PortalAdvancedProject: '/portal/modules/advanced/project'");
        expect(generatedContent).toContain("PortalAdvancedProjectCreate: '/portal/modules/advanced/project/create'");
        expect(generatedContent).toContain("PortalAdvancedProjectProjectIdEdit:");
        expect(generatedContent).toContain("(projectId) => `/portal/modules/advanced/project/${projectId}/edit`");
        
        // Products
        expect(generatedContent).toContain("Products: '/products'");
    });

    it('should treat transparent directories as invisible in routing structure', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx', 'layout.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true, // Enable containerization to test transparent behavior
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    children: [
                        {
                            name: 'modules',
                            type: 'directory', // Type is NOT changed to container-directory
                            routePath: '/portal/modules', // Route path includes modules
                            depth: 2,
                            routePoint: { key: 'PortalModules', href: { path: 'Portal.Modules', parameters: [], value: '/portal/modules' } },
                            filePath: 'app/portal/modules/layout.tsx',
                            routeData: { transparent: true }, // But marked as transparent
                            children: [
                                {
                                    name: 'catalog',
                                    type: 'directory',
                                    routePath: '/portal/modules/catalog', // Full path with modules
                                    depth: 3,
                                    routePoint: { key: 'PortalCatalog', href: { path: 'Portal.Catalog', parameters: [], value: '/portal/modules/catalog' } },
                                    filePath: 'app/portal/modules/catalog/page.tsx',
                                },
                                {
                                    name: 'project',
                                    type: 'directory',
                                    routePath: '/portal/modules/project', // Full path with modules
                                    depth: 3,
                                    routePoint: { key: 'PortalProject', href: { path: 'Portal.Project', parameters: [], value: '/portal/modules/project' } },
                                    filePath: 'app/portal/modules/project/page.tsx',
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        expect(generatedContent).toContain('export const routes');
        
        // Modules should NOT appear in routes object (it's transparent)
        expect(generatedContent).not.toContain('Modules:');
        
        // Catalog and Project should be directly under Portal in routes
        expect(generatedContent).toContain('Portal:');
        expect(generatedContent).toContain('Catalog:');
        expect(generatedContent).toContain('Project:');
        
        // Paths still include modules (transparent only hides in routing structure)
        expect(generatedContent).toContain("Catalog: '/portal/modules/catalog'");
        expect(generatedContent).toContain("Project: '/portal/modules/project'");
        
        // navigationTree should include modules with _transparent flag
        expect(generatedContent).toContain('export const navigationTree');
        expect(generatedContent).toContain('modules:');
        expect(generatedContent).toContain('_transparent: true');
    });

    it('should sort routes according to priority: Home, strings, View, functions, objects', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                variableRouteKey: 'View',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal.Home', parameters: [], value: '/portal' } },
                    children: [
                        {
                            name: 'settings',
                            type: 'directory',
                            routePath: '/portal/settings',
                            depth: 2,
                            routePoint: { key: 'PortalSettings', href: { path: 'Portal.Settings', parameters: [], value: '/portal/settings' } },
                        },
                        {
                            name: 'project',
                            type: 'directory',
                            routePath: '/portal/project',
                            depth: 2,
                            children: [
                                {
                                    name: 'project_id',
                                    type: 'variable',
                                    variableType: 'required',
                                    routePath: '/portal/project/[project_id]',
                                    depth: 3,
                                    routePoint: { key: 'PortalProjectView', href: { path: 'Portal.Project.View', parameters: ['projectId'], value: '/portal/project/${projectId}' } },
                                },
                            ],
                        },
                        {
                            name: 'profile',
                            type: 'directory',
                            routePath: '/portal/profile',
                            depth: 2,
                            routePoint: { key: 'PortalProfile', href: { path: 'Portal.Profile', parameters: [], value: '/portal/profile' } },
                        },
                        {
                            name: 'analytics',
                            type: 'directory',
                            routePath: '/portal/analytics',
                            depth: 2,
                            routePoint: { key: 'PortalAnalytics', href: { path: 'Portal.Analytics.Home', parameters: [], value: '/portal/analytics' } },
                            children: [
                                {
                                    name: 'reports',
                                    type: 'directory',
                                    routePath: '/portal/analytics/reports',
                                    depth: 3,
                                    routePoint: { key: 'PortalAnalyticsReports', href: { path: 'Portal.Analytics.Reports', parameters: [], value: '/portal/analytics/reports' } },
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        // Check order within Portal object:
        // 1. Home (route point)
        // 2. Profile, Settings (strings, alphabetically)
        // 3. Analytics, Project (container objects, alphabetically)
        
        // Extract Portal content between outer braces
        const portalMatch = generatedContent.match(/Portal:\s*\{([\s\S]*?)\n\s*\},?\s*$/m);
        expect(portalMatch).toBeTruthy();
        
        // Get all top-level keys in Portal by their position
        const homeMatch = generatedContent.match(/Portal:\s*\{[\s\S]*?\n\s+Home:/);
        const profileMatch = generatedContent.match(/Portal:\s*\{[\s\S]*?\n\s+Profile:/);
        const settingsMatch = generatedContent.match(/Portal:\s*\{[\s\S]*?\n\s+Settings:/);
        const analyticsMatch = generatedContent.match(/Portal:\s*\{[\s\S]*?\n\s+Analytics:/);
        const projectMatch = generatedContent.match(/Portal:\s*\{[\s\S]*?\n\s+Project:/);
        
        expect(homeMatch).toBeTruthy();
        expect(profileMatch).toBeTruthy();
        expect(settingsMatch).toBeTruthy();
        expect(analyticsMatch).toBeTruthy();
        expect(projectMatch).toBeTruthy();
        
        const homeIndex = homeMatch![0].length;
        const profileIndex = profileMatch![0].length;
        const settingsIndex = settingsMatch![0].length;
        const analyticsIndex = analyticsMatch![0].length;
        const projectIndex = projectMatch![0].length;
        
        // 1. Home should be first
        expect(homeIndex).toBeLessThan(profileIndex);
        expect(homeIndex).toBeLessThan(settingsIndex);
        expect(homeIndex).toBeLessThan(analyticsIndex);
        expect(homeIndex).toBeLessThan(projectIndex);
        
        // 2. Strings (Profile, Settings) should come before containers (Analytics, Project)
        expect(profileIndex).toBeLessThan(analyticsIndex);
        expect(profileIndex).toBeLessThan(projectIndex);
        expect(settingsIndex).toBeLessThan(analyticsIndex);
        expect(settingsIndex).toBeLessThan(projectIndex);
        
        // 3. Verify strings are alphabetically sorted (Profile before Settings)
        expect(profileIndex).toBeLessThan(settingsIndex);
        
        // 4. Verify containers are alphabetically sorted (Analytics before Project)
        expect(analyticsIndex).toBeLessThan(projectIndex);
        
        // 5. Check that View (function) is inside Project container
        expect(generatedContent).toContain('Project: {');
        expect(generatedContent).toContain('View: (projectId) =>');
    });

    it('should sort routes in nested containers recursively', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal.Home', parameters: [], value: '/portal' } },
                    children: [
                        {
                            name: 'users',
                            type: 'directory',
                            routePath: '/portal/users',
                            depth: 2,
                            routePoint: { key: 'PortalUsers', href: { path: 'Portal.Users.Home', parameters: [], value: '/portal/users' } },
                            children: [
                                {
                                    name: 'user_id',
                                    type: 'variable',
                                    variableType: 'required',
                                    routePath: '/portal/users/[user_id]',
                                    depth: 3,
                                    routePoint: { key: 'PortalUsersUserId', href: { path: 'Portal.Users.UserId', parameters: ['user_id'], value: '/portal/users/${user_id}' } },
                                },
                                {
                                    name: 'create',
                                    type: 'directory',
                                    routePath: '/portal/users/create',
                                    depth: 3,
                                    routePoint: { key: 'PortalUsersCreate', href: { path: 'Portal.Users.Create', parameters: [], value: '/portal/users/create' } },
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        // Check nested Users object
        const usersMatch = generatedContent.match(/Users:\s*\{([^}]+)\}/s);
        expect(usersMatch).toBeTruthy();
        
        const usersContent = usersMatch![1];
        
        // Within Users: Home (route point) should come before Create (string) which should come before UserId (function)
        const homeIndex = usersContent.indexOf("Home:");
        const createIndex = usersContent.indexOf("Create:");
        const userIdIndex = usersContent.indexOf("UserId:");
        
        expect(homeIndex).toBeLessThan(createIndex);
        expect(createIndex).toBeLessThan(userIdIndex);
    });

    it('should generate routingPoints with correct hrefs and preserve custom props', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'ROUTING',
                routingPointsVariableName: 'routingPoints',
                variableRouteKey: 'View',
            },
            routePointFiles: ['page.tsx', 'layout.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            containerizeDirectories: true,
            generateRouteNodes: true,
            generateRoutingPoints: true,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                { name: 'products', type: 'directory', routePath: '/products', depth: 1, routePoint: { key: 'Products', href: { path: 'Products', parameters: [], value: '/products' } } },
                {
                    name: 'auth', type: 'directory', routePath: '/auth', depth: 1, children: [
                        { name: 'sign-in', type: 'directory', routePath: '/auth/sign-in', depth: 2, routePoint: { key: 'AuthSignIn', href: { path: 'Auth.SignIn', parameters: [], value: '/auth/sign-in' } } },
                        { name: 'sign-out', type: 'directory', routePath: '/auth/sign-out', depth: 2, routePoint: { key: 'AuthSignOut', href: { path: 'Auth.SignOut', parameters: [], value: '/auth/sign-out' } } },
                        { name: 'sign-up', type: 'directory', routePath: '/auth/sign-up', depth: 2, routePoint: { key: 'AuthSignUp', href: { path: 'Auth.SignUp', parameters: [], value: '/auth/sign-up' } } },
                    ]
                },
                {
                    name: 'portal', type: 'directory', routePath: '/portal', depth: 1, routePoint: { key: 'Portal', href: { path: 'Portal.Home', parameters: [], value: '/portal' } }, children: [
                        {
                            name: 'advanced', type: 'directory', routePath: '/portal/modules/advanced', depth: 2, children: [
                                {
                                    name: 'project', type: 'directory', routePath: '/portal/modules/advanced/project', depth: 3, children: [
                                        { name: 'create', type: 'directory', routePath: '/portal/modules/advanced/project/create', depth: 4, routePoint: { key: 'PortalAdvancedProjectCreate', href: { path: 'Portal.Advanced.Project.Create', parameters: [], value: '/portal/modules/advanced/project/create' } } },
                                        { name: 'project_id', type: 'variable', variableType: 'required', routePath: '/portal/modules/advanced/project/[project_id]', depth: 4, children: [
                                            { name: 'edit', type: 'directory', routePath: '/portal/modules/advanced/project/[project_id]/edit', depth: 5, routePoint: { key: 'PortalAdvancedProjectProjectIdEdit', href: { path: 'Portal.Advanced.Project.Edit', parameters: ['projectId'], value: '/portal/modules/advanced/project/${projectId}/edit' } } },
                                        ]}
                                    ]
                                }
                            ]
                        },
                        {
                            name: 'catalog', type: 'directory', routePath: '/portal/modules/catalog', depth: 2, routePoint: { key: 'PortalCatalog', href: { path: 'Portal.Catalog.Home', parameters: [], value: '/portal/modules/catalog' } }, children: [
                                { name: 'project', type: 'directory', routePath: '/portal/modules/catalog/project', depth: 3, children: [
                                    { name: 'project_id', type: 'variable', variableType: 'required', routePath: '/portal/modules/catalog/project/[project_id]', depth: 4, routePoint: { key: 'PortalCatalogProjectProjectId', href: { path: 'Portal.Catalog.Project', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}' } }, children: [
                                        { name: 'section', type: 'directory', routePath: '/portal/modules/catalog/project/[project_id]/section', depth: 5, children: [
                                            { name: 'create', type: 'directory', routePath: '/portal/modules/catalog/project/[project_id]/section/create', depth: 6, routePoint: { key: 'PortalCatalogProjectProjectIdSectionCreate', href: { path: 'Portal.Catalog.Project.Section.Create', parameters: ['projectId'], value: '/portal/modules/catalog/project/${projectId}/section/create' } } },
                                            { name: 'section_id', type: 'variable', variableType: 'required', routePath: '/portal/modules/catalog/project/[project_id]/section/[section_id]', depth: 6, routePoint: { key: 'PortalCatalogProjectProjectIdSectionSectionId', href: { path: 'Portal.Catalog.Project.Section', parameters: ['projectId', 'sectionId'], value: '/portal/modules/catalog/project/${projectId}/section/${sectionId}' } } },
                                        ]}
                                    ]}
                                ]}
                            ]
                        }
                    ]
                }
            ]
        };

        // Act (first generation)
        await generateRoutingFile(mockRouteTree, mockConfig);
        let content = readFileSync(testOutputFile, 'utf-8');

        // Assert routingPoints exist and hrefs are correct
        expect(content).toContain('export const routingPoints');
        expect(content).toContain("Home: { href: ROUTING.Home }");
        expect(content).toContain("AuthSignIn: { href: ROUTING.Auth.SignIn }");
        expect(content).toContain("AuthSignOut: { href: ROUTING.Auth.SignOut }");
        expect(content).toContain("AuthSignUp: { href: ROUTING.Auth.SignUp }");
        expect(content).toContain("Portal: { href: ROUTING.Portal.Home }");
        expect(content).toContain("PortalCatalog: { href: ROUTING.Portal.Catalog.Home }");
        // Project mapping (current generator maps to container, not View)
        expect(content).toContain("PortalCatalogProjectProjectId: { href: ROUTING.Portal.Catalog.Project }");
        // Section view and create
        expect(content).toContain("PortalCatalogProjectProjectIdSectionSectionId: { href: ROUTING.Portal.Catalog.Project.Section }");
        expect(content).toContain("PortalCatalogProjectProjectIdSectionCreate: { href: ROUTING.Portal.Catalog.Project.Section.Create }");
        // Advanced
        expect(content).toContain("PortalAdvancedProjectCreate: { href: ROUTING.Portal.Advanced.Project.Create }");
        expect(content).toContain("PortalAdvancedProjectProjectIdEdit: { href: ROUTING.Portal.Advanced.Project.Edit }");

        // Mutate file to add custom properties to routingPoints
        content = content.replace(
            /Home: \{ href: ROUTING\.Home \}/,
            "Home: { href: ROUTING.Home, icon: 'home' }"
        );
        content = content.replace(
            /Products: \{ href: ROUTING\.Products \}/,
            "Products: { href: ROUTING.Products, label: 'Our Products' }"
        );
        // Write back and regenerate (second pass)
        require('node:fs').writeFileSync(testOutputFile, content, 'utf-8');
        await generateRoutingFile(mockRouteTree, mockConfig);
        const content2 = readFileSync(testOutputFile, 'utf-8');
        // Check that custom properties are preserved (flexible whitespace matching)
        expect(content2).toMatch(/Home:\s*\{\s*href:\s*ROUTING\.Home,\s*icon:\s*'home'\s*\}/);
        expect(content2).toMatch(/Products:\s*\{\s*href:\s*ROUTING\.Products,\s*label:\s*'Our Products'\s*\}/);
    });

    it('should preserve custom props with imported references in routingPoints', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'ROUTING',
                routingPointsVariableName: 'routingPoints',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            generateRouteNodes: true,
            generateRoutingPoints: true,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                { 
                    name: 'products', 
                    type: 'directory', 
                    routePath: '/products', 
                    depth: 1, 
                    routePoint: { 
                        key: 'Products', 
                        href: { path: 'Products', parameters: [], value: '/products' } 
                    } 
                },
            ]
        };
        await generateRoutingFile(mockRouteTree, mockConfig);
        let content = readFileSync(testOutputFile, 'utf-8');
        
        const importLine = "import { HomeIcon, ProductsIcon } from '@/icons';\n\n";
        content = importLine + content;
        
        content = content.replace(
            /Home: \{ href: ROUTING\.Home \}/,
            "Home: { href: ROUTING.Home, icon: HomeIcon, label: 'Portal' }"
        );
        content = content.replace(
            /Products: \{ href: ROUTING\.Products \}/,
            "Products: { href: ROUTING.Products, icon: ProductsIcon }"
        );
        
        require('node:fs').writeFileSync(testOutputFile, content, 'utf-8');
        await generateRoutingFile(mockRouteTree, mockConfig);
        
        const content2 = readFileSync(testOutputFile, 'utf-8');
        
        // Assert - import i custom properties z referencjami zachowane
        expect(content2).toContain("import { HomeIcon, ProductsIcon } from '@/icons';");
        expect(content2).toMatch(/Home:\s*\{\s*href:\s*ROUTING\.Home,\s*icon:\s*HomeIcon,\s*label:\s*'Portal'\s*\}/);
        expect(content2).toMatch(/Products:\s*\{\s*href:\s*ROUTING\.Products,\s*icon:\s*ProductsIcon\s*\}/);
    });

    it('should preserve satisfies type assertion when regenerating routingPoints', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'ROUTING',
                routingPointsVariableName: 'routingPoints',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: testOutputFile,
            generateRouteNodes: true,
            generateRoutingPoints: true,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                { 
                    name: 'products', 
                    type: 'directory', 
                    routePath: '/products', 
                    depth: 1, 
                    routePoint: { 
                        key: 'Products', 
                        href: { path: 'Products', parameters: [], value: '/products' } 
                    } 
                },
                { 
                    name: 'about', 
                    type: 'directory', 
                    routePath: '/about', 
                    depth: 1, 
                    routePoint: { 
                        key: 'About', 
                        href: { path: 'About', parameters: [], value: '/about' } 
                    } 
                },
            ]
        };

        // Act - First generation
        await generateRoutingFile(mockRouteTree, mockConfig);
        let content = readFileSync(testOutputFile, 'utf-8');
        
        // Add imports and satisfies type assertion with LucideIcon
        const importLine = "import { LucideIcon, HomeIcon, PackageIcon } from 'lucide-react';\n\n";
        content = importLine + content;
        
        // Add icon properties and satisfies clause
        content = content.replace(
            /export const routingPoints = \{/,
            "export const routingPoints = {"
        );
        content = content.replace(
            /Home: \{ href: ROUTING\.Home \}/,
            "Home: { href: ROUTING.Home, icon: HomeIcon }"
        );
        content = content.replace(
            /Products: \{ href: ROUTING\.Products \}/,
            "Products: { href: ROUTING.Products, icon: PackageIcon }"
        );
        
        // Add satisfies at the end of routingPoints declaration
        content = content.replace(
            /export const routingPoints = (\{[\s\S]*?\n\});/,
            "export const routingPoints = $1 satisfies Record<string, { href: string | ((...args: string[]) => string), icon: LucideIcon }>;"
        );
        
        // Write modified content
        require('node:fs').writeFileSync(testOutputFile, content, 'utf-8');
        
        // Verify satisfies is present before regeneration
        expect(content).toContain("satisfies Record<string, { href: string | ((...args: string[]) => string), icon: LucideIcon }>");
        
        // Act - Regenerate with new route added
        const updatedRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                { 
                    name: 'products', 
                    type: 'directory', 
                    routePath: '/products', 
                    depth: 1, 
                    routePoint: { 
                        key: 'Products', 
                        href: { path: 'Products', parameters: [], value: '/products' } 
                    } 
                },
                { 
                    name: 'about', 
                    type: 'directory', 
                    routePath: '/about', 
                    depth: 1, 
                    routePoint: { 
                        key: 'About', 
                        href: { path: 'About', parameters: [], value: '/about' } 
                    } 
                },
                { 
                    name: 'contact', 
                    type: 'directory', 
                    routePath: '/contact', 
                    depth: 1, 
                    routePoint: { 
                        key: 'Contact', 
                        href: { path: 'Contact', parameters: [], value: '/contact' } 
                    } 
                },
            ]
        };
        
        await generateRoutingFile(updatedRouteTree, mockConfig);
        const regeneratedContent = readFileSync(testOutputFile, 'utf-8');
        
        // Assert - satisfies clause should be preserved
        expect(regeneratedContent).toContain("satisfies Record<string, { href: string | ((...args: string[]) => string), icon: LucideIcon }>");
        
        // Assert - imports are preserved
        expect(regeneratedContent).toContain("import { LucideIcon, HomeIcon, PackageIcon } from 'lucide-react';");
        
        // Assert - existing custom properties (icon) are preserved
        expect(regeneratedContent).toMatch(/Home:\s*\{\s*href:\s*ROUTING\.Home,\s*icon:\s*HomeIcon\s*\}/);
        expect(regeneratedContent).toMatch(/Products:\s*\{\s*href:\s*ROUTING\.Products,\s*icon:\s*PackageIcon\s*\}/);
        
        // Assert - new route added without icon (only href)
        expect(regeneratedContent).toContain("About: { href: ROUTING.About }");
        expect(regeneratedContent).toContain("Contact: { href: ROUTING.Contact }");
    });
});



