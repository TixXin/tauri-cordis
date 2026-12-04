import { Context, Service } from '../../core/lib/index.js';
import { Entry } from './config/entry.ts';
import { EntryChange, EntryTree } from './config/tree.ts';
export * from './config/entry.ts';
export * from './config/group.ts';
export * from './config/isolate.ts';
export * from './config/tree.ts';
export * from './config/utils.ts';
declare module '../../core/lib/index.js' {
    interface Events {
        'exit'(signal: NodeJS.Signals): Promise<void>;
        'loader/config-update'(): void;
    }
    interface Context {
        loader: Loader;
        [Entry.key]?: Entry;
    }
    interface EnvData {
        startTime?: number;
    }
}
export declare namespace Loader {
    interface Intercept {
        await?: boolean;
    }
}
export declare class Loader extends EntryTree {
    [Service.metadata]: Loader.Intercept;
    envData: any;
    name: string;
    internal: import("./internal.ts").InternalLoader | undefined;
    constructor(ctx: Context);
    commit(_change: EntryChange): void;
    [Service.check](): boolean;
    showLog(entry: Entry, type: string): void;
    locate(fiber?: import("../../core/lib/index.js").Fiber): string | undefined;
    unwrapExports(exports: any): any;
}
export default Loader;
