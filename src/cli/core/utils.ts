import {CaseFn} from "@/cli/type.ts";
import Case from 'case';

/**
 * Applies case transformation to a string
 */
export function applyCase(str: string, caseType: CaseFn): string {
    if (!caseType || caseType === 'no') {
        return str;
    }

    const caseFunction = (Case as any)[caseType];
    if (typeof caseFunction === 'function') {
        return caseFunction(str);
    }

    return str;
}