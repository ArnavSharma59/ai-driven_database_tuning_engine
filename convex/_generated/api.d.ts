/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiEngine from "../aiEngine.js";
import type * as aiHelpers from "../aiHelpers.js";
import type * as alerts from "../alerts.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as databases from "../databases.js";
import type * as http from "../http.js";
import type * as monitoring from "../monitoring.js";
import type * as rootCauseAnalysis from "../rootCauseAnalysis.js";
import type * as router from "../router.js";
import type * as safety from "../safety.js";
import type * as validation from "../validation.js";
import type * as workloadAnalysis from "../workloadAnalysis.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aiEngine: typeof aiEngine;
  aiHelpers: typeof aiHelpers;
  alerts: typeof alerts;
  auth: typeof auth;
  crons: typeof crons;
  databases: typeof databases;
  http: typeof http;
  monitoring: typeof monitoring;
  rootCauseAnalysis: typeof rootCauseAnalysis;
  router: typeof router;
  safety: typeof safety;
  validation: typeof validation;
  workloadAnalysis: typeof workloadAnalysis;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
