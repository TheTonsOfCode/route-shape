import {RouteShapeCLIConfig} from '@/cli/type.ts';
import {SourceFile, WriterFunction, SyntaxKind} from 'ts-morph';
import {ConfigNaming} from "@/cli/core/constants.ts";
import {GenerationRouteNode} from '../type.ts';

interface RoutingPoint {
    href: string;
    key?: string;
    [key: string]: any;
}

interface RoutingPointsMap {
    [key: string]: RoutingPoint;
}

export function generateRoutingPointsLiteral(
    routeTree: GenerationRouteNode,
    config: RouteShapeCLIConfig,
    sourceFile?: SourceFile
): WriterFunction {
    const naming = ConfigNaming(config);
    
    // 1. Extract routing points from tree
    const points: RoutingPointsMap = {};
    (function collect(node: GenerationRouteNode): void {
        if (node.routePoint) {
            const segments = node.routePoint.href.path.split('.');
            let href = naming.routingVariableName;
            for (const segment of segments) {
                href += /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(segment) ? `.${segment}` : `['${segment}']`;
            }
            const point: RoutingPoint = { href };
            if (config.generateRoutingPointKey) {
                point.key = node.routePoint.key;
            }
            points[node.routePoint.key] = point;
        }
        node.children?.forEach(collect);
    })(routeTree);
    
    // 2. Parse existing routing points and merge if sourceFile provided
    let finalPoints = points;
    if (sourceFile) {
        const variables = sourceFile.getVariableDeclarations();
        const targetVariable = variables.find(v => v.getName() === naming.routingPointsVariableName);
        
        if (targetVariable) {
            let initializer = targetVariable.getInitializer();
            if (initializer) {
                try {
                    // If initializer is a SatisfiesExpression, extract the inner expression
                    const satisfiesExpr = initializer.asKind(SyntaxKind.SatisfiesExpression);
                    if (satisfiesExpr) {
                        initializer = satisfiesExpr.getExpression();
                    }
                    
                    if (!initializer.isKind(SyntaxKind.ObjectLiteralExpression)) {
                        throw new Error('Not an object literal');
                    }
                    
                    const existing: RoutingPointsMap = {};
                    
                    // Parse existing properties using AST
                    for (const prop of initializer.getProperties()) {
                        const propAssignment = prop.asKind(SyntaxKind.PropertyAssignment);
                        if (propAssignment) {
                            const name = propAssignment.getName();
                            const valueNode = propAssignment.getInitializer();
                            
                            const pointObj = valueNode?.asKind(SyntaxKind.ObjectLiteralExpression);
                            if (pointObj) {
                                const pointData: RoutingPoint = { href: '' };
                                
                                // Extract all properties from the point object
                                for (const pointProp of pointObj.getProperties()) {
                                    const pointPropAssignment = pointProp.asKind(SyntaxKind.PropertyAssignment);
                                    if (pointPropAssignment) {
                                        const propName = pointPropAssignment.getName();
                                        const propValue = pointPropAssignment.getInitializer();
                                        
                                        if (propValue) {
                                            // Store the raw text value (preserves references, strings, etc.)
                                            pointData[propName] = propValue.getText();
                                        }
                                    }
                                }
                                
                                existing[name] = pointData;
                            }
                        }
                    }
                    
                    // Merge: preserve custom properties from existing, update href and key from new
                    const merged: RoutingPointsMap = {};
                    for (const [key, value] of Object.entries(points)) {
                        if (existing[key]) {
                            // Merge: keep all existing properties but update href and key
                            const mergedPoint = { ...existing[key], href: value.href };
                            if (value.key !== undefined) {
                                mergedPoint.key = value.key;
                            }
                            merged[key] = mergedPoint;
                        } else {
                            merged[key] = value;
                        }
                    }
                    finalPoints = merged;
                } catch {
                    // If parsing fails, use new points
                }
            }
        }
    }
    
    // 3. Generate WriterFunction
    return (writer) => {
        writer.write('{').newLine();
        writer.indent(() => {
            const keys = Object.keys(finalPoints).sort((a, b) => a.localeCompare(b));
            keys.forEach((key, index) => {
                const point = finalPoints[key];
                const needsQuotes = !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key);
                const quotedKey = needsQuotes ? `'${key}'` : key;
                const props = Object.entries(point);
                const needsComma = index < keys.length - 1;
                
                // Simple case: only href property (and optionally key)
                const hasOnlyHref = props.length === 1 && props[0][0] === 'href';
                const hasHrefAndKey = props.length === 2 && 
                    props.some(([k]) => k === 'href') && 
                    props.some(([k]) => k === 'key');
                
                if (hasOnlyHref) {
                    writer.write(`${quotedKey}: { href: ${point.href} }`);
                    if (needsComma) writer.write(',');
                } else if (hasHrefAndKey) {
                    writer.write(`${quotedKey}: { key: '${point.key}', href: ${point.href} }`);
                    if (needsComma) writer.write(',');
                } else {
                    // Complex case: href + additional properties
                    writer.write(`${quotedKey}: {`).newLine();
                    writer.indent(() => {
                        const sortedProps = Object.entries(point).sort(([a], [b]) => {
                            if (a === 'key') return -1;
                            if (b === 'key') return 1;
                            if (a === 'href') return -1;
                            if (b === 'href') return 1;
                            return a.localeCompare(b);
                        });
                        
                        sortedProps.forEach(([propKey, propValue], i) => {
                            const quotedPropKey = !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(propKey) ? `'${propKey}'` : propKey;
                            
                            if (propKey === 'key') {
                                writer.write(`${quotedPropKey}: '${propValue}'`);
                            } else if (propKey === 'href') {
                                writer.write(`${quotedPropKey}: ${propValue}`);
                            } else {
                                writer.write(`${quotedPropKey}: ${propValue}`);
                            }
                            
                            if (i < sortedProps.length - 1) {
                                writer.write(',').newLine();
                            }
                        });
                    });
                    writer.newLine().write('}');
                    if (needsComma) writer.write(',');
                }
                
                if (needsComma) writer.newLine();
            });
        });
        writer.newLine().write('}');
    };
}
