import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { generateRoutingFile } from '@/cli/core/generate/routing-file-writer.ts';
import { GenerationRouteNode } from '@/cli/core/generate/type.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import { existsSync, readFileSync, unlinkSync, mkdirSync } from 'node:fs';

describe('route-nodes-generator', () => {
    const testOutputDir = 'tests/temp';
    const testOutputFile = `${testOutputDir}/test-nodes.ts`;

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

    it('should generate root route point as _ property', async () => {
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
            children: [],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        expect(existsSync(testOutputFile)).toBe(true);
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('export const navigationTree');
        expect(generatedContent).toContain("_: 'Home'");
        expect(generatedContent).not.toContain('home: {');
    });

    it('should generate simple nested structure with route points', async () => {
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
                    routePoint: { key: 'About', href: { path: 'About', parameters: [], value: '/' } },
                },
                {
                    name: 'contact',
                    type: 'directory',
                    routePath: '/contact',
                    depth: 1,
                    routePoint: { key: 'Contact', href: { path: 'Contact', parameters: [], value: '/' } },
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain("_: 'Home'");
        expect(generatedContent).toContain("about: { _: 'About' }");
        expect(generatedContent).toContain("contact: { _: 'Contact' }");
    });

    it('should handle single dynamic parameter with $', async () => {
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
                            routePoint: { key: 'UsersId', href: { path: 'UsersId', parameters: [], value: '/' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('users: {');
        expect(generatedContent).toContain('$: { _: \'UsersId\' }');
        expect(generatedContent).not.toContain('id:');
    });

    it('should handle catch-all parameter with $$$', async () => {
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
                    name: 'docs',
                    type: 'directory',
                    routePath: '/docs',
                    depth: 1,
                    children: [
                        {
                            name: 'slug',
                            type: 'variable',
                            variableType: 'catch-all',
                            routePath: '/docs/[...slug]',
                            depth: 2,
                            routePoint: { key: 'DocsSlug', href: { path: 'DocsSlug', parameters: [], value: '/' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('docs: {');
        expect(generatedContent).toContain('$$$: { _: \'DocsSlug\' }');
        expect(generatedContent).not.toContain('slug:');
    });

    it('should mark transparent directories with _transparent flag', async () => {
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
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal', parameters: [], value: '/' } },
                    children: [
                        {
                            name: 'modules',
                            type: 'directory',
                            routePath: '/portal/modules',
                            depth: 2,
                            routeData: { transparent: true },
                            children: [
                                {
                                    name: 'settings',
                                    type: 'directory',
                                    routePath: '/portal/modules/settings',
                                    depth: 3,
                                    routePoint: { key: 'PortalModulesSettings', href: { path: 'PortalModulesSettings', parameters: [], value: '/' } },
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
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('portal: {');
        expect(generatedContent).toContain('modules: {');
        expect(generatedContent).toContain('_transparent: true');
        expect(generatedContent).toContain("settings: { _: 'PortalModulesSettings' }");
    });

    it('should handle nested variables with children', async () => {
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
                            routePoint: { key: 'PostsPostId', href: { path: 'PostsPostId', parameters: [], value: '/' } },
                            children: [
                                {
                                    name: 'edit',
                                    type: 'directory',
                                    routePath: '/posts/[post_id]/edit',
                                    depth: 3,
                                    routePoint: { key: 'PostsPostIdEdit', href: { path: 'PostsPostIdEdit', parameters: [], value: '/' } },
                                },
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
                                            routePoint: { key: 'PostsPostIdCommentsCommentId', href: { path: 'PostsPostIdCommentsCommentId', parameters: [], value: '/' } },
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
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('posts: {');
        expect(generatedContent).toContain('$: {');
        expect(generatedContent).toContain("_: 'PostsPostId'");
        expect(generatedContent).toContain("edit: { _: 'PostsPostIdEdit' }");
        expect(generatedContent).toContain('comments: {');
        expect(generatedContent).toContain("$: { _: 'PostsPostIdCommentsCommentId' }");
    });

    it('should skip container-directory and process their children directly', async () => {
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
                            routePoint: { key: 'SignIn', href: { path: 'SignIn', parameters: [], value: '/' } },
                        },
                        {
                            name: 'sign-up',
                            type: 'directory',
                            routePath: '/sign-up',
                            depth: 2,
                            routePoint: { key: 'SignUp', href: { path: 'SignUp', parameters: [], value: '/' } },
                        },
                    ],
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).not.toContain('auth:');
        expect(generatedContent).toContain("'sign-in': { _: 'SignIn' }");
        expect(generatedContent).toContain("'sign-up': { _: 'SignUp' }");
    });

    it('should handle complex nested structure with mixed route types', async () => {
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
                    name: 'portal',
                    type: 'directory',
                    routePath: '/portal',
                    depth: 1,
                    routePoint: { key: 'Portal', href: { path: 'Portal', parameters: [], value: '/' } },
                    children: [
                        {
                            name: 'settings',
                            type: 'directory',
                            routePath: '/portal/settings',
                            depth: 2,
                            routePoint: { key: 'PortalSettings', href: { path: 'PortalSettings', parameters: [], value: '/' } },
                        },
                        {
                            name: 'users',
                            type: 'directory',
                            routePath: '/portal/users',
                            depth: 2,
                            children: [
                                {
                                    name: 'user_id',
                                    type: 'variable',
                                    variableType: 'required',
                                    routePath: '/portal/users/[user_id]',
                                    depth: 3,
                                    routePoint: { key: 'PortalUsersUserId', href: { path: 'PortalUsersUserId', parameters: [], value: '/' } },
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
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        // Check structure
        expect(generatedContent).toContain("_: 'Home'");
        expect(generatedContent).toContain('portal: {');
        expect(generatedContent).toContain("_: 'Portal'");
        expect(generatedContent).toContain("settings: { _: 'PortalSettings' }");
        expect(generatedContent).toContain('users: {');
        expect(generatedContent).toContain("$: { _: 'PortalUsersUserId' }");
    });

    it('should properly quote keys with special characters', async () => {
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
                    name: 'sign-in',
                    type: 'directory',
                    routePath: '/sign-in',
                    depth: 1,
                    routePoint: { key: 'SignIn', href: { path: 'SignIn', parameters: [], value: '/' } },
                },
                {
                    name: 'sign-up',
                    type: 'directory',
                    routePath: '/sign-up',
                    depth: 1,
                    routePoint: { key: 'SignUp', href: { path: 'SignUp', parameters: [], value: '/' } },
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain("'sign-in': { _: 'SignIn' }");
        expect(generatedContent).toContain("'sign-up': { _: 'SignUp' }");
    });

    it('should respect routingKeysCase configuration', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routingKeysCase: 'snake',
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
            routePoint: { key: 'home', href: { path: 'home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'user-profile',
                    type: 'directory',
                    routePath: '/user-profile',
                    depth: 1,
                    routePoint: { key: 'user_profile', href: { path: 'user_profile', parameters: [], value: '/' } },
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain("_: 'home'");
        expect(generatedContent).toContain("_: 'user_profile'");
    });

    it('should not generate routeNodes when generateRouteNodes is false', async () => {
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
            generateRouteNodes: false,
        };

        const mockRouteTree: GenerationRouteNode = {
            name: 'home',
            type: 'directory',
            routePath: '/',
            depth: 0,
            routePoint: {} as any,
            children: [
                {
                    name: 'about',
                    type: 'directory',
                    routePath: '/about',
                    depth: 1,
                    routePoint: {} as any,
                },
            ],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).not.toContain('export const navigationTree');
    });

    it('should use custom routeNodesVariableName', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                routingVariableName: 'routes',
                routeNodesVariableName: 'customNodes',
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
            routePoint: {} as any,
            children: [],
        };

        // Act
        await generateRoutingFile(mockRouteTree, mockConfig);

        // Assert
        const generatedContent = readFileSync(testOutputFile, 'utf-8');
        
        expect(generatedContent).toContain('export const customNodes');
        expect(generatedContent).not.toContain('export const navigationTree');
    });
});

