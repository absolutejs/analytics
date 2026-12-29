// Package-owned offline checks. Only static call metadata is inspected.
const targets = [
  { from: "@absolutejs/analytics", name: "defineAnalyticsSchema" },
  { from: "@absolutejs/analytics", name: "quantile" },
];
function inspect(input, { absent, unknown }) {
  function analytics(r) {
    if (r.api !== "quantile") return;
    for (const n of list(r, 0) ?? [])
      validate(
        r,
        n.literal("$self"),
        "finite observations",
        (v) => typeof v === "number" && Number.isFinite(v),
      );
    validate(
      r,
      arg(r, 1),
      "a quantile between zero and one",
      numberIn(0, 1, false),
    );
  }
  function list(r, index, key = "$self") {
    const items = r.call.argumentMembers?.(index, key, "list");
    if (!items) {
      const label = key === "$self" ? "argument " + (index + 1) : key;
      if (
        r.call.argumentLiteral?.(index, key === "$self" ? undefined : key) ===
          unknown &&
        !r.call.argumentMembers?.(index, key, "registry") &&
        r.call.argumentCallback?.(index) !== true
      )
        r.pending.add(label);
      else r.errors.add("Supply an array for " + label);
    }
    return items;
  }
  function validate(r, v, label, valid) {
    if (v === unknown) r.pending.add(label);
    else if (!valid(v)) r.errors.add("Provide " + label);
  }
  function arg(r, index, key) {
    return r.call.argumentLiteral
      ? r.call.argumentLiteral(index, key)
      : unknown;
  }
  function numberIn(min, max = Number.MAX_SAFE_INTEGER, integer = true) {
    return (v) =>
      typeof v === "number" &&
      Number.isFinite(v) &&
      (!integer || Number.isSafeInteger(v)) &&
      v >= min &&
      v <= max;
  }
  analytics(input);
}
export default {
  contract: 1,
  check(context) {
    if (!context.reviewSource)
      return [
        {
          id: "source",
          label: "analytics diagnostics",
          status: "skip",
          detail: "Use Doctor 0.147.0 or later for package source checks.",
        },
      ];
    return context.reviewSource(targets, inspect);
  },
};
