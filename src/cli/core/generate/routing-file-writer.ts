import {Project, VariableDeclarationKind, WriterFunction, SyntaxKind} from 'ts-morph';
import {GenerationRouteNode} from './type.ts';
import {RouteShapeCLIConfig} from '@/cli/type.ts';
import {existsSync} from 'node:fs';
import {generateNavigationTreeLiteral} from './generators/navigation-tree-generator.ts';
import {generateRoutingPointsLiteral} from './generators/routing-points-generator.ts';
import {generateRoutingObjectLiteral} from './generators/routing-object-generator.ts';
import {ConfigNaming} from "@/cli/core/constants.ts";

export async function generateRoutingFile(
    routeTree: GenerationRouteNode,
    config: RouteShapeCLIConfig
): Promise<void> {
    const naming = ConfigNaming(config);
    const project = new Project({ skipAddingFilesFromTsConfig: true });
    
    const fileExists = existsSync(config.outputRoutingFile);
    const sourceFile = fileExists
        ? project.addSourceFileAtPath(config.outputRoutingFile)
        : project.createSourceFile(config.outputRoutingFile, '', { overwrite: true });
    
    const upsertVariable = (name: string, initializer: WriterFunction, jsDocComment?: string) => {
        const existing = sourceFile.getVariableDeclaration(name);
        if (existing) {
            // Check if the existing declaration has a satisfies expression
            let satisfiesType: string | undefined;
            
            const initializerNode = existing.getInitializer();
            if (initializerNode) {
                const satisfiesExpr = initializerNode.asKind(SyntaxKind.SatisfiesExpression);
                if (satisfiesExpr) {
                    const fullText = satisfiesExpr.getText();
                    const satisfiesMatch = fullText.match(/satisfies\s+(.+)$/s);
                    if (satisfiesMatch) {
                        satisfiesType = satisfiesMatch[1].trim();
                    }
                }
            }

            if (satisfiesType) {
                existing.setInitializer((writer) => {
                    initializer(writer);
                    writer.write(` satisfies ${satisfiesType}`);
                });
            } else {
                existing.setInitializer(initializer);
            }
            
            // Update JSDoc if provided
            if (jsDocComment) {
                const variableStatement = existing.getVariableStatement();
                if (variableStatement) {
                    variableStatement.getJsDocs().forEach(doc => doc.remove());
                    variableStatement.addJsDoc(jsDocComment);
                }
            }
        } else {
            const varStatement = sourceFile.addVariableStatement({
                declarationKind: VariableDeclarationKind.Const,
                isExported: true,
                declarations: [{ name, initializer }],
            });
            
            // Add JSDoc if provided
            if (jsDocComment) {
                varStatement.addJsDoc(jsDocComment);
            }
        }
    };
    
    // Generate routes
    upsertVariable(
        naming.routingVariableName, 
        generateRoutingObjectLiteral(routeTree, config),
        `⚠️ MAINTAINED by route-shape - DO NOT EDIT!\n\nThis variable is automatically maintained by route-shape.\nAny manual changes will be overwritten on the next generation.`
    );
    
    // Generate navigation tree
    if (config.generateRouteNodes !== false) {
        upsertVariable(
            naming.routeNodesVariableName, 
            generateNavigationTreeLiteral(routeTree),
            `⚠️ MAINTAINED by route-shape - DO NOT EDIT!\n\nThis variable is automatically maintained by route-shape.\nAny manual changes will be overwritten on the next generation.`
        );
    }
    
    // Generate routing points
    if (config.generateRoutingPoints === true) {
        const pointsLiteral = fileExists 
            ? generateRoutingPointsLiteral(routeTree, config, sourceFile)
            : generateRoutingPointsLiteral(routeTree, config);
        
        if (!fileExists) {
            // For new files, only add satisfies and interface if it's a TypeScript file and generateRoutingPointKey is enabled
            const isTypeScriptFile = config.outputRoutingFile.endsWith('.ts') || config.outputRoutingFile.endsWith('.tsx');
            if (isTypeScriptFile && config.generateRoutingPointKey) {
                const routingPointsWriter = (writer: any) => {
                    pointsLiteral(writer);
                    writer.write(` satisfies Record<string, RoutingPointData>`);
                };
                
                upsertVariable(
                    naming.routingPointsVariableName, 
                    routingPointsWriter,
                    `✏️ EDITABLE - Maintained by route-shape\n\nYou can safely edit each entry by adding custom properties/points.\n⚠️ WARNING: Do NOT modify the 'href' and 'key' values - they are maintained by route-shape!`
                );
                
                // Add RoutingPointData interface at the end of the file
                const interfaceText = `export interface RoutingPointData {
  ${config.generateRoutingPointKey ? 'key: string;' : ''}
  href: string | ((...args: string[]) => string);
  
  //icon: IconType; 
}`;
                
                sourceFile.addStatements(interfaceText);
            } else {
                // No satisfies for new files without generateRoutingPointKey
                upsertVariable(
                    naming.routingPointsVariableName, 
                    pointsLiteral,
                    `✏️ EDITABLE - Maintained by route-shape\n\nYou can safely edit each entry by adding custom properties/points.\n⚠️ WARNING: Do NOT modify the 'href' and 'key' values - they are maintained by route-shape!`
                );
            }
        } else {
            // For existing files, use normal generation - upsertVariable will preserve existing satisfies
            upsertVariable(
                naming.routingPointsVariableName, 
                pointsLiteral,
                `✏️ EDITABLE - Maintained by route-shape\n\nYou can safely edit each entry by adding custom properties/points.\n⚠️ WARNING: Do NOT modify the 'href' and 'key' values - they are maintained by route-shape!`
            );
        }
    }
    
    sourceFile.formatText({ indentSize: 4, convertTabsToSpaces: true });
    await sourceFile.save();
}
