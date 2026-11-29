"""Map the hosted schemes-master catalogue into the website's scheme shape."""
import re

from turso_client import TursoError, execute


def load_public_schemes():
    schemes = execute(
        """
        SELECT scheme_id, scheme_code, scheme_name, description, category,
               government_level, applicable_states, ministry, target_beneficiaries,
               application_url, updated_at
        FROM schemes
        ORDER BY scheme_name
        """
    )
    if not schemes:
        return []
    ids = [row["scheme_id"] for row in schemes]
    benefits = _grouped("scheme_benefits", "benefit_description", ids)
    documents = _grouped("scheme_documents", "document_name", ids)
    steps = _grouped("application_steps", "instruction", ids, order_by="step_number")
    eligibility = _grouped("eligibility_rules", "description", ids)

    published = []
    for row in schemes:
        scheme_id = str(row["scheme_id"])
        name = row.get("scheme_name") or "Untitled scheme"
        category_name = row.get("category") or "Other"
        level = (row.get("government_level") or "").lower()
        state_name = row.get("applicable_states") or None
        published.append({
            "id": row.get("scheme_code") or str(scheme_id),
            "sourceId": scheme_id,
            "slug": _slug(row.get("scheme_code") or name),
            "name": name,
            "ministry": row.get("ministry") or "Government of India",
            "schemeType": "Central" if "state" not in level else "State",
            "stateName": state_name,
            "stateSlug": _slug(state_name) if state_name else None,
            "categorySlug": _category_slug(category_name),
            "categoryName": category_name,
            "shortDescription": _short(row.get("description")),
            "fullDescription": row.get("description") or "",
            "benefits": benefits.get(scheme_id) or [_short(row.get("description"))],
            "eligibilityCriteria": eligibility.get(scheme_id) or ["Check the official portal for the current eligibility rules."],
            "beneficiaryGroups": _groups(row.get("target_beneficiaries")),
            "requiredDocuments": documents.get(scheme_id) or [],
            "howToApply": steps.get(scheme_id) or ["Open the official portal and follow the application instructions."],
            "officialPortalUrl": row.get("application_url"),
            "lastUpdated": row.get("updated_at") or "",
            "featured": len(published) < 6,
            "illustrationKey": _illustration(category_name),
        })
    return published


def _grouped(table, column, scheme_ids, order_by=None):
    if not scheme_ids:
        return {}
    order = f"ORDER BY {order_by}" if order_by else ""
    try:
        rows = execute(
            f"SELECT scheme_id, {column} AS value FROM {table} {order}"
        )
    except TursoError:
        return {}
    grouped = {}
    for row in rows:
        value = (row.get("value") or "").strip()
        if not value:
            continue
        grouped.setdefault(str(row.get("scheme_id")), []).append(value)
    return grouped


def _slug(value):
    text = re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")
    return text or "scheme"


def _category_slug(name):
    folded = (name or "").lower()
    aliases = {
        "agriculture": "agriculture",
        "education": "education",
        "health": "health",
        "employment": "employment",
        "women": "women-child",
        "child": "women-child",
        "housing": "housing",
        "social": "social-security",
        "finance": "finance",
        "skill": "skill-development",
        "infrastructure": "infrastructure",
    }
    for key, slug in aliases.items():
        if key in folded:
            return slug
    return _slug(name)


def _illustration(category):
    slug = _category_slug(category)
    return {
        "agriculture": "farmer",
        "education": "education",
        "health": "health",
        "housing": "housing",
        "women-child": "women",
        "finance": "finance",
        "skill-development": "skill",
    }.get(slug, "farmer")


def _short(text):
    cleaned = " ".join((text or "").split())
    if len(cleaned) <= 180:
        return cleaned or "Government welfare scheme."
    return cleaned[:177].rstrip() + "..."


def _groups(value):
    if not value:
        return ["Citizens"]
    parts = [part.strip() for part in re.split(r"[,;/|]", value) if part.strip()]
    return parts or ["Citizens"]
