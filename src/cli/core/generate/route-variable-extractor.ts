import {Project, SyntaxKind} from 'ts-morph';
import {readFile} from 'fs/promises';
import JSON5 from 'json5';
import {RouteShapeData} from '../../../index.ts';

export async function extractRouteVariableData(
    filePath: string, 
    routeVariable: string
): Promise<RouteShapeData | null> {
    let fileContent: string;
    
    try {
        fileContent = await readFile(filePath, 'utf-8');
    } catch (error) {
        // File doesn't exist or can't be read
        return null;
    }

    // Quick check: does the file even contain the variable name?
    if (!fileContent.includes(routeVariable)) {
        return null;
    }

    try {
        // Create a ts-morph project and add the source file from content
        const project = new Project({
            useInMemoryFileSystem: true,
            compilerOptions: {
                target: 99, // Latest
                jsx: 2, // React JSX
            },
        });

        const sourceFile = project.createSourceFile(filePath, fileContent);

        // Find the top-level variable declaration
        const variableStatement = sourceFile.getVariableStatement((statement) => {
            const declarations = statement.getDeclarations();
            return declarations.some(decl => decl.getName() === routeVariable);
        });

        if (!variableStatement) {
            return null;
        }

        // Get the variable declaration
        const declaration = variableStatement.getDeclarations().find(
            decl => decl.getName() === routeVariable
        );

        if (!declaration) {
            return null;
        }

        // Get the initializer (the value being assigned)
        const initializer = declaration.getInitializer();
        if (!initializer) {
            return null;
        }

        // Check if it's an object literal
        if (initializer.getKind() !== SyntaxKind.ObjectLiteralExpression) {
            throw new Error(
                `Route variable '${routeVariable}' in file '${filePath}' must be an object literal. Got: ${initializer.getKindName()}`
            );
        }

        // Get the entire object as text and parse it with JSON5
        const objectText = initializer.getText();
        
        let routeData: RouteShapeData;
        try {
            routeData = JSON5.parse(objectText);
        } catch (parseError) {
            throw new Error(
                `Route variable '${routeVariable}' in file '${filePath}' is not parseable. ` +
                `The value must be a valid object literal (template strings, computed values, etc. are not supported). ` +
                `Parse error: ${parseError instanceof Error ? parseError.message : String(parseError)}`
            );
        }

        return routeData && typeof routeData === 'object' && Object.keys(routeData).length > 0 ? routeData : null;

    } catch (error) {
        // If it's our custom error about type mismatch or unparseable value, re-throw it
        if (error instanceof Error && (
            error.message.includes('must be an object literal') ||
            error.message.includes('is not parseable')
        )) {
            throw error;
        }
        // For other errors (parsing errors, etc.), return null
        console.error(`Error extracting route variable from ${filePath}:`, error);
        return null;
    }
}

