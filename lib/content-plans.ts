import data from "./content-plans.json";

/** Public planning DTO: evidence and internal acceptance notes stay in editorial docs. */
export type PublicContentPlan = (typeof data.plans)[number];
export type ContentPlanScope = { domainId?: string; topicId?: string; seriesId?: string; stageId?: string | null };
export function getPublicPlans(scope: ContentPlanScope): PublicContentPlan[] {
  if (!scope.domainId && !scope.topicId && !scope.seriesId) return [];
  return data.plans.filter(plan => plan.status !== "published" &&
    (!scope.domainId || plan.domainId === scope.domainId) &&
    (!scope.topicId || plan.topicId === scope.topicId) &&
    (!scope.seriesId || plan.seriesPlacements.some(placement => placement.seriesId === scope.seriesId &&
      (scope.stageId === undefined || placement.stageId === scope.stageId))));
}
export function getContentPlan(todoId: string) { return data.plans.find(plan => plan.todoId === todoId); }
export function getLegacyPlanningTodoId(sourceKey: string) {
  return data.plans.find(plan => plan.legacyPlanningKeys.some(key => key === sourceKey))?.todoId;
}
