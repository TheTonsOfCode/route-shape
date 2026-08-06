import {GenerationRouteNode} from '../type';
import {RouteShapeCLIConfig} from '@/cli/type.ts';
import {ConfigNaming} from '@/cli/core/constants.ts';
import {WriterFunction} from 'ts-morph';

interface RouteLeaf {
    __isRoute: true;
    value: string;
    parameters: string[];
}

interface RouteNode {
    [key: string]: RouteLeaf | RouteNode;
}

function isRouteLeaf(value: RouteLeaf | RouteNode): value is RouteLeaf {
    return '__isRoute' in value;
}

export function generateRoutingObjectLiteral(routeTree: GenerationRouteNode, config: RouteShapeCLIConfig): WriterFunction {
    const naming = ConfigNaming(config);
    
    // Collect all routes from tree
    const routes: Array<{ segments: string[], value: string, parameters: string[] }> = [];
    (function collectRoutes(node: GenerationRouteNode): void {
        if (node.routePoint?.href && node.routeData?.transparent !== true) {
            routes.push({
                segments: node.routePoint.href.path.split('.'),
                value: node.routePoint.href.value,
                parameters: node.routePoint.href.parameters
            });
        }
        node.children?.forEach(collectRoutes);
    })(routeTree);
    
    // Build nested structure
    const structure: RouteNode = {};
    for (const route of routes) {
        let current: RouteNode = structure;
        for (let i = 0; i < route.segments.length - 1; i++) {
            const segment = route.segments[i];
            const existing = current[segment];
            if (!existing || '__isRoute' in existing) {
                current[segment] = {};
            }
            current = current[segment] as RouteNode;
        }
        const lastSegment = route.segments[route.segments.length - 1];
        current[lastSegment] = { __isRoute: true, value: route.value, parameters: route.parameters };
    }
    
    // Generate WriterFunction
    return (writer) => {
        const generate = (obj: RouteNode, indent: number): void => {
            const indentStr = '\t'.repeat(indent);
            
            const sortedEntries = Object.entries(obj).sort(([keyA, valueA], [keyB, valueB]) => {
                const getPriority = (key: string, value: RouteLeaf | RouteNode): number => {
                    if (key.toLowerCase() === naming.rootName.toLowerCase()) return 1;
                    if (isRouteLeaf(value)) {
                        if (value.parameters.length > 0) {
                            return key.toLowerCase() === naming.variableRouteKey.toLowerCase() ? 3 : 4;
                        }
                        return 2;
                    }
                    return 5;
                };
                
                const priorityA = getPriority(keyA, valueA);
                const priorityB = getPriority(keyB, valueB);
                return priorityA !== priorityB ? priorityA - priorityB : keyA.localeCompare(keyB);
            });
            
            writer.write('{').newLine();
            
            sortedEntries.forEach(([key, value], index) => {
                const needsQuoting = !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key);
                const quotedKey = needsQuoting ? `'${key}'` : key;
                
                writer.write(indentStr + '\t');
                
                if (isRouteLeaf(value)) {
                    if (value.parameters.length > 0) {
                        const params = value.parameters.map((p: string) => 
                            config.routeParametersType ? `${p}: ${config.routeParametersType}` : p
                        ).join(', ');
                        writer.write(`${quotedKey}: (${params}) => \`${value.value}\``);
                    } else {
                        writer.write(`${quotedKey}: '${value.value}'`);
                    }
                } else {
                    writer.write(`${quotedKey}: `);
                    generate(value, indent + 1);
                }
                
                if (index < sortedEntries.length - 1) {
                    writer.write(',');
                }
                writer.newLine();
            });
            
            writer.write(indentStr + '}');
        };
        
        generate(structure, 0);
    };
}

