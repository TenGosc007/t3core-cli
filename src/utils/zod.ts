import { en } from "zod/locales";
import { config } from "zod/mini";

// zod/mini ships without error messages; load the English ones that players
// see when a typed input is rejected.
config(en());

// Import this module as `import * as z`: re-exporting the `z` namespace object
// would keep every zod locale in the bundle.
export * from "zod/mini";
