import { knowledgeTools } from "./knowledge";
import { dataTools } from "./linked";

// Natural-language discovery uses the very same data tools as explicit calls.
export const tools = [...knowledgeTools, ...dataTools];
