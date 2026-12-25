// The one door from the review to the live site: the existing public client, reading only. A preview without a connection is built without this file.
import { getPublicResearchClient } from "../../src/lib/research/researchViewMode.js";
import { readFacts } from "./world/live.js";
export const read = (numbers, options) => readFacts(numbers, getPublicResearchClient(), options);
