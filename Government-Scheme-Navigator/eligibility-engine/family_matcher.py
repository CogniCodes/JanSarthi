
from rules import evaluate_all_rules


def evaluate_family(schemes: list, profile: dict) -> list:
    family_results = []

    members = profile.get("family", {}).get("members", [])

    for scheme in schemes:

        scheme_results = []

        for member in members:

            result = evaluate_all_rules(
                scheme.get("rules", []),
                profile,
                member
            )

            scheme_results.append({
                "member_id": member.get("member_id"),
                "member_name": member.get("name"),
                "status": result["status"],
                "passed": result["passed"],
                "failed": result["failed"],
                "unknown": result["unknown"],
                "rule_results": result["rule_results"]
            })

        family_results.append({
            "scheme_code": scheme.get("scheme_code"),
            "scheme_name": scheme.get("scheme_name"),
            "member_results": scheme_results
        })

    return family_results
