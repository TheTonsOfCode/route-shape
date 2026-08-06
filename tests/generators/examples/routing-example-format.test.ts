import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { generateRoutingFile } from '@/cli/core/generate/routing-file-writer.ts';
import { GenerationRouteNode } from '@/cli/core/generate/type.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import { existsSync, readFileSync, unlinkSync, mkdirSync } from 'node:fs';

describe('routing-file-generator - example format', () => {
    const testOutputDir = 'tests/temp';
    const testOutputFile = `${testOutputDir}/example-format-routing.ts`;

    beforeEach(() => {
        if (!existsSync(testOutputDir)) {
            mkdirSync(testOutputDir, { recursive: true });
        }
        
        if (existsSync(testOutputFile)) {
            unlinkSync(testOutputFile);
        }
    });

    afterEach(() => {
        if (existsSync(testOutputFile)) {
            unlinkSync(testOutputFile);
        }
    });

    it('should generate routing similar to example_routing.ts format', async () => {
        // Arrange - mimic the structure from example_routing_ts.ts
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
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
            routePoint: { key: 'Home', href: { path: 'Home', parameters: [], value: '/' } },
            children: [
                {
                    name: 'project',
                    type: 'directory',
                    routePath: '/project',
                    depth: 1,
                    routePoint: { key: 'Project', href: { path: 'Project', parameters: [], value: '/project' } },
                },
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
                            routePoint: { key: 'AuthSignIn', href: { path: 'Auth.SignIn', parameters: [], value: '/auth/sign-in' } },
                        },
                        {
                            name: 'signUp',
                            type: 'directory',
                            routePath: '/auth/sign-up',
                            depth: 2,
                            routePoint: { key: 'AuthSignUp', href: { path: 'Auth.SignUp', parameters: [], value: '/auth/sign-up' } },
                        },
                        {
                            name: 'signOut',
                            type: 'directory',
                            routePath: '/auth/sign-out',
                            depth: 2,
                            routePoint: { key: 'AuthSignOut', href: { path: 'Auth.SignOut', parameters: [], value: '/auth/sign-out' } },
                        },
                        {
                            name: 'verify',
                            type: 'directory',
                            routePath: '/auth/verify',
                            depth: 2,
                            children: [
                                {
                                    name: 'email',
                                    type: 'variable',
                                    variableType: 'required',
                                    routePath: '/auth/verify/[email]',
                                    depth: 3,
                                    routePoint: { key: 'AuthVerifyEmail', href: { path: 'Auth.Verify.Email', parameters: ['email'], value: '/auth/verify/${email}' } },
                                },
                            ],
                        },
                        {
                            name: 'forgotPassword',
                            type: 'directory',
                            routePath: '/auth/forgot-password',
                            depth: 2,
                            routePoint: { key: 'AuthForgotPassword', href: { path: 'Auth.ForgotPassword', parameters: [], value: '/auth/forgot-password' } },
                        },
                    ],
                },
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
                                            routePoint: { key: 'PortalModulesAdvancedProject', href: { path: 'Portal.Modules.Advanced.Project', parameters: [], value: '/portal/modules/advanced/project' } },
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            name: 'faq',
                            type: 'directory',
                            routePath: '/portal/faq',
                            depth: 2,
                            routePoint: { key: 'PortalFaq', href: { path: 'Portal.Faq', parameters: [], value: '/portal/faq' } },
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
        
        // Check structure (with PascalCase keys by default)
        expect(generatedContent).toContain('export const routes');
        expect(generatedContent).toContain("Home: '/'");
        expect(generatedContent).toContain("Project: '/project'");
        
        // Check nested auth structure
        expect(generatedContent).toContain('Auth:');
        expect(generatedContent).toContain("SignIn: '/auth/sign-in'");
        expect(generatedContent).toContain("SignUp: '/auth/sign-up'");
        expect(generatedContent).toContain("SignOut: '/auth/sign-out'");
        expect(generatedContent).toContain("ForgotPassword: '/auth/forgot-password'");
        
        // Check function for verify with email parameter (camelCase parameter)
        expect(generatedContent).toContain('Verify:');
        expect(generatedContent).toContain('(email) =>');
        expect(generatedContent).toContain('`/auth/verify/${email}`');
        
        // Check deeply nested portal structure
        expect(generatedContent).toContain('Portal:');
        expect(generatedContent).toContain("Home: '/portal'");
        expect(generatedContent).toContain('Modules:');
        expect(generatedContent).toContain('Advanced:');
        expect(generatedContent).toContain("Project: '/portal/modules/advanced/project'");
        expect(generatedContent).toContain("Faq: '/portal/faq'");
    });
});

