export function contractClausesFromSource(source = {}) {
  const list = source.additionalClauses || source.additional_clauses;
  if (Array.isArray(list) && list.length) {
    return list
      .map((clause) => ({
        title: String(clause?.title || "").trim(),
        body: String(clause?.body || "").trim(),
      }))
      .filter((clause) => clause.title && clause.body);
  }

  const title = String(
    source.additionalClauseTitle || source.additional_clause_title || "",
  ).trim();
  const body = String(
    source.additionalClauseBody || source.additional_clause_body || "",
  ).trim();
  if (title && body) return [{ title, body }];
  return [];
}
