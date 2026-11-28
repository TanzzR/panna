"""Rule-based clause matches, not legal conclusions or legal advice.

Matching is limited to individual PDF pages, DOCX paragraphs, and table cells;
clauses spanning multiple source units are not joined.
"""

import re
from typing import Any


CATEGORIES = (
    "payment_obligation",
    "deadline",
    "penalty",
    "termination_renewal",
    "collateral_security",
)

_PARTY = re.compile(
    r"\b(?:borrower|lender|tenant|landlord|buyer|seller|customer|supplier|"
    r"company|provider|client|employee|employer|party|parties|debtor|"
    r"creditor|grantor|secured party|obligor)\b",
    re.IGNORECASE,
)
_AMOUNT = re.compile(
    r"(?:[$€£₹]\s?\d[\d,]*(?:\.\d+)?|"
    r"\b(?:INR|Rs\.?|रुपये|रुपए|रुपया|रु\.?)\s?\d[\d,]*(?:\.\d+)?|"
    r"\b\d[\d,]*(?:\.\d+)?\s*(?:INR|rupees?|रुपये|रुपए|रुपया)\b|"
    r"\b\d+(?:\.\d+)?\s*%|"
    r"\b(?:fixed|specified|agreed)\s+(?:amount|fee|rate)\b|"
    r"\b(?:as set forth|as stated|specified) in the invoice\b)",
    re.IGNORECASE,
)
_PENALTY_CALCULATION_BASIS = re.compile(
    r"\b(?:(?:twice|double)\s+(?:the\s+)?|(?:two|2)\s*(?:times|x)\s+(?:the\s+)?)"
    r"(?:(?:monthly|annual|daily)\s+)?rent\b",
    re.IGNORECASE,
)
_PERIOD = re.compile(
    r"\b(?:within\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?|years?)|"
    r"no later than|on or before|before the|by\s+"
    r"(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|"
    r"(?:January|February|March|April|May|June|July|August|September|"
    r"October|November|December)\s+\d{1,2}(?:,\s*\d{4})?))\b",
    re.IGNORECASE,
)
_TIMING_TERMS = (
    r"within\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?|years?)|"
    r"no later than|on or before|by\s+\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|"
    r"by\s+(?:January|February|March|April|May|June|July|August|"
    r"September|October|November|December)\s+\d{1,2}|"
    r"upon receipt|on receipt|promptly|immediately|as soon as practicable"
)
_TIMING = re.compile(
    rf"\b(?:{_TIMING_TERMS})\b",
    re.IGNORECASE,
)
_PAYMENT_TIMING = re.compile(
    rf"\b(?:{_TIMING_TERMS}|monthly|weekly|annually|each month)\b",
    re.IGNORECASE,
)
_RELATIVE_START = re.compile(
    r"\b(?:from|after|following|upon|on receipt of|receipt of|"
    r"effective date|date of|execution of|delivery of|expiry of|"
    r"expiration of)\b",
    re.IGNORECASE,
)
_PENALTY_TRIGGER = re.compile(
    r"\b(?:late|overdue|default|breach|failure to|"
    r"unauthori[sz]\w*\s+(?:occupation|occupancy|possession)|"
    r"holdover|hold(?:s|ing)?\s+over|overstay\w*)\b",
    re.IGNORECASE,
)
_OCCUPATION_PENALTY_TRIGGER = re.compile(
    r"\b(?:unauthori[sz]\w*\s+(?:occupation|occupancy|possession)|"
    r"holdover|hold(?:s|ing)?\s+over|overstay\w*)\b",
    re.IGNORECASE,
)


def _has(pattern: str, text: str) -> bool:
    return re.search(pattern, text, re.IGNORECASE) is not None


def _is_negated(text: str, terms: str) -> bool:
    return (
        _has(r"\b(?:shall|must|will|may|does|do|is|are)\s+not\s+" + terms, text)
        or _has(r"\b(?:no|never|without|neither)\b.{0,35}\b" + terms, text)
        or _has(r"\b" + terms + r"\b.{0,25}\b(?:is|are|was|were)\s+not\b", text)
    )


def _split_text(text: str) -> list[str]:
    return [
        part.strip()
        for part in re.split(
            r"(?<!Rs\.)(?<!रु\.)(?<=[.!?;])\s+|"
            r"(?<!Rs\.)(?<!रु\.)(?:\r?\n+)",
            text,
            flags=re.IGNORECASE,
        )
        if part.strip()
    ]


def _source_units(extraction: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
    document_type = extraction.get("file_type")
    units = []

    if document_type == "pdf":
        pages = extraction.get("pages")
        if not isinstance(pages, list):
            raise ValueError("PDF extraction must contain a pages list.")
        for page in pages:
            if (
                not isinstance(page, dict)
                or isinstance(page.get("page"), bool)
                or not isinstance(page.get("page"), int)
                or page["page"] < 1
                or not isinstance(page.get("text"), str)
            ):
                raise ValueError("PDF pages must contain a positive page number and text.")
            units.append((page["text"], {"kind": "pdf", "page": page["page"]}))
        return units

    if document_type == "docx":
        blocks = extraction.get("content")
        if not isinstance(blocks, list):
            raise ValueError("DOCX extraction must contain a content list.")
        for block_index, block in enumerate(blocks):
            if not isinstance(block, dict):
                raise ValueError("DOCX content entries must be block dictionaries.")
            block_type = block.get("type")
            if block_type == "paragraph":
                if not isinstance(block.get("text"), str):
                    raise ValueError("DOCX paragraph blocks must contain text.")
                locator = {
                    "kind": "docx",
                    "block_index": block_index,
                    "block_type": "paragraph",
                }
                units.append((block["text"], locator))
            elif block_type == "table":
                rows = block.get("rows")
                if not isinstance(rows, list):
                    raise ValueError("DOCX table blocks must contain a rows list.")
                for row_index, row in enumerate(rows):
                    if not isinstance(row, list):
                        raise ValueError("DOCX table rows must be lists of cell text.")
                    for cell_index, cell_text in enumerate(row):
                        if not isinstance(cell_text, str):
                            raise ValueError("DOCX table cells must contain text.")
                        locator = {
                            "kind": "docx",
                            "block_index": block_index,
                            "block_type": "table",
                            "row_index": row_index,
                            "cell_index": cell_index,
                        }
                        units.append((cell_text, locator))
            else:
                raise ValueError("DOCX blocks must be paragraphs or tables.")
        return units

    raise ValueError("Extraction file_type must be 'pdf' or 'docx'.")


def _missing_payment(text: str) -> list[str]:
    missing = []
    if not _PARTY.search(text):
        missing.append("payer or obligated party")
    if not _AMOUNT.search(text):
        missing.append("amount or calculation basis")
    if not _PAYMENT_TIMING.search(text):
        missing.append("due date or timing condition")
    return missing


def _missing_deadline(text: str) -> list[str]:
    missing = []
    if not _has(
        r"\b(?:notify|deliver|submit|pay|remit|file|return|complete|perform|"
        r"give|send|renew|terminate|exercise|respond|provide|vacate)\w*\b",
        text,
    ):
        missing.append("required action")
    if not _PERIOD.search(text):
        missing.append("deadline date or period")
    elif re.search(r"\bwithin\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?|years?)\b", text, re.I) and not _RELATIVE_START.search(text):
        missing.append("event that starts the period")
    return missing


def _missing_penalty(text: str) -> list[str]:
    missing = []
    if not (_AMOUNT.search(text) or _PENALTY_CALCULATION_BASIS.search(text)):
        missing.append("penalty amount or calculation basis")
    if not _PENALTY_TRIGGER.search(text):
        missing.append("triggering event")
    return missing


def _missing_termination(text: str) -> list[str]:
    missing = []
    if not _PARTY.search(text):
        missing.append("party entitled or required to act")
    if not _has(
        r"\b(?:if|unless|upon|following|after|for cause|for convenience|"
        r"breach|default|expiry|expiration|end of term|notice)\b",
        text,
    ):
        missing.append("termination or renewal trigger")
    if not _has(
        r"\b(?:\d+\s+(?:days?|weeks?|months?|years?)|automatic(?:ally)?|"
        r"renewal term|renew(?:s|ed|al)? for|notice period)\b",
        text,
    ):
        missing.append("notice period or renewal term")
    return missing


def _payment_is_negated(text: str) -> bool:
    payment_terms = r"(?:pay|payment|remit|reimburse|fee|installment)"
    explicitly_negated = (
        _has(
            r"\b(?:shall|must|will|may|does|do|is|are)\s+not\s+"
            + payment_terms,
            text,
        )
        or _has(r"\b(?:no|never|neither)\b.{0,35}\b" + payment_terms, text)
        or _has(
            r"\b"
            + payment_terms
            + r"\b.{0,25}\b(?:is|are|was|were)\s+not\b",
            text,
        )
        or _has(
            r"\bwithout\s+(?:(?:any|a|an|the)\s+)?"
            r"(?:(?:legal\s+)?obligation\s+to\s+(?:pay|remit|reimburse)|"
            r"pay(?:ing|ment)?|remit(?:ting|tance)?|"
            r"reimburse(?:ment|ing)?|fee|installment)\b",
            text,
        )
    )
    return explicitly_negated or _has(
        r"\b(?:is|are|was|were)\s+not\s+(?:required|obligated|liable)\s+"
        r"to\s+(?:pay|remit|reimburse|make\s+(?:a\s+)?payment)\b|"
        r"\b(?:shall|must|will|may)\s+not\s+be\s+"
        r"(?:required|obligated|liable)\s+to\s+(?:pay|remit|reimburse)\b|"
        r"\b(?:has|have|had)\s+no\s+(?:legal\s+)?obligation\s+to\s+"
        r"(?:pay|remit|reimburse|make\s+(?:a\s+)?payment)\b|"
        r"\b(?:is|are|was|were)\s+under\s+no\s+obligation\s+to\s+"
        r"(?:pay|remit|reimburse)\b",
        text,
    )


def _penalty_is_negated(text: str) -> bool:
    penalty_terms = (
        r"(?:penalt(?:y|ies)|late fee|late charge|default interest|"
        r"liquidated damages)"
    )
    financial_terms = r"(?:fee|charge|interest|damages)"
    return (
        _has(
            r"\b(?:shall|must|will|may|does|do|is|are)\s+not\s+"
            + penalty_terms,
            text,
        )
        or _has(
            r"\b(?:no|never|neither)\b.{0,35}\b" + penalty_terms,
            text,
        )
        or _has(
            r"\b" + penalty_terms + r"\b.{0,25}\b(?:is|are|was|were)\s+not\b",
            text,
        )
        or _has(
            r"\bwithout\s+(?:(?:any|a|an|the)\s+)?"
            + penalty_terms
            + r"\b",
            text,
        )
        or _has(
            r"\b(?:no|never|neither)\b.{0,35}\b" + financial_terms + r"\b|"
            r"\b"
            + financial_terms
            + r"\b.{0,25}\b(?:is|are|was|were)\s+not\b|"
            r"\bwithout\s+(?:(?:any|a|an|the)\s+)?"
            + financial_terms
            + r"\b",
            text,
        )
    )


def _missing_collateral(text: str) -> list[str]:
    missing = []
    if not _PARTY.search(text):
        missing.append("granting or secured party")
    if not _has(
        r"\b(?:equipment|inventory|accounts receivable|accounts|property|"
        r"vehicle|vehicles|shares|assets|goods|deposit|collateral)\b",
        text,
    ):
        missing.append("collateral asset")
    if not _has(
        r"\b(?:secure|securing|secured|security for|obligations|loan|debt)\b",
        text,
    ):
        missing.append("secured obligation")
    return missing


def _finding_for(category: str, text: str) -> tuple[str, str, list[str]] | None:
    if category == "payment_obligation":
        if _payment_is_negated(text):
            return None
        explicit = _has(
            r"\b(?:shall|must|will|agrees? to|undertakes? to|is obligated to|"
            r"is required to)\s+(?:promptly\s+)?"
            r"(?:pay|remit|reimburse|transfer|settle)\b",
            text,
        ) or _has(
            r"\b(?:payment|fee|invoice|installment)\b.{0,30}"
            r"\b(?:is|are|becomes|shall become|will become)\s+(?:due|payable)\b",
            text,
        )
        uncertain = _has(
            r"\b(?:may|might|could)\s+(?:be\s+)?"
            r"(?:required|expected|obligated)\s+to\s+"
            r"(?:pay|remit|reimburse)\b|"
            r"\b(?:may|might|could)\s+(?:pay|remit|reimburse)\b|"
            r"\b(?:payment|fee|invoice|installment)\b.{0,30}"
            r"\b(?:may|might|could)\s+be\s+(?:due|payable|required)\b|"
            r"\b(?:payment|fee)\b.{0,30}\b(?:may|might|could)\s+apply\b",
            text,
        )
        related = explicit or uncertain
        if not explicit and _has(r"\b(?:late|overdue|default)\s+payment\b", text):
            related = False
        if not related:
            return None
        status = "explicit" if explicit else "uncertain"
        missing = _missing_payment(text)
        explanation = (
            "The matched text explicitly states a payment obligation."
            if explicit
            else "The matched text suggests a possible payment obligation but does not state it clearly."
        )
    elif category == "deadline":
        if _is_negated(text, r"(?:deadline|due date|time limit)"):
            return None
        has_action = _has(
            r"\b(?:notify|deliver|submit|pay|remit|file|return|complete|perform|"
            r"give|send|renew|terminate|exercise|respond|provide|vacate)\w*\b",
            text,
        )
        has_timing = bool(_PERIOD.search(text) or _TIMING.search(text))
        has_deadline_label = _has(
            r"\b(?:deadline|due date|time limit)\b",
            text,
        )
        related = (has_action and has_timing) or (
            has_deadline_label and (has_action or has_timing)
        )
        if not related:
            return None
        explicit = has_action and has_timing or has_deadline_label and has_timing
        status = "explicit" if explicit else "uncertain"
        missing = _missing_deadline(text)
        explanation = (
            "The matched text states an action and a deadline or timing condition."
            if explicit
            else "The matched text contains timing-related wording but does not clearly state both an action and its deadline."
        )
    elif category == "penalty":
        if _penalty_is_negated(text):
            return None
        trigger = _PENALTY_TRIGGER.search(text) is not None
        penalty_term = _has(
            r"\b(?:penalt(?:y|ies)|liquidated damages|late fee|late charge|"
            r"default interest|default charge)\b",
            text,
        )
        related = penalty_term or (
            trigger and _has(r"\b(?:fee|charge|interest|damages)\b", text)
        )
        if not related:
            return None
        explicit = trigger and related
        status = "explicit" if explicit else "uncertain"
        missing = _missing_penalty(text)
        explanation = (
            "The matched text identifies a penalty associated with unauthorized occupation or holdover."
            if explicit and _OCCUPATION_PENALTY_TRIGGER.search(text)
            else "The matched text links a fee, charge, interest, or damages to lateness, default, or breach."
            if explicit
            else "The matched text mentions a possible penalty but does not clearly link it to lateness, default, or breach."
        )
    elif category == "termination_renewal":
        term = _has(r"\b(?:terminat\w*|renew\w*|expir\w*)\b", text)
        if not term:
            return None
        explicit = _has(
            r"\b(?:(?:either|each|any)\s+party|"
            r"(?:the\s+)?(?:borrower|lender|tenant|landlord|buyer|seller|"
            r"customer|supplier|company|provider|client|employer|employee))\s+"
            r"(?:may|can|shall|must|will|is entitled to|has the right to)\s+"
            r"(?:not\s+)?(?:terminate|renew)\b|"
            r"\b(?:may|can|shall|must|will)\s+be\s+"
            r"(?:terminated|renewed)\s+by\s+"
            r"(?:either|each|any)\s+party\b|"
            r"\bautomatically renew\w*|renew\w*\s+automatically|"
            r"\b(?:agreement|contract|lease)\s+"
            r"(?:automatically\s+)?(?:terminates|will terminate|shall terminate)"
            r"\s+(?:upon|if|when)\b",
            text,
        )
        status = "explicit" if explicit else "uncertain"
        missing = _missing_termination(text)
        explanation = (
            "The matched text explicitly states a termination or renewal mechanism."
            if explicit
            else "The matched text mentions termination or renewal but does not clearly state a right or mechanism."
        )
    else:
        if _is_negated(text, r"(?:security interest|collateral|lien|pledge|secured by)"):
            return None
        if _has(r"\b(?:data|cyber|network|information|social)\s+security\b", text):
            return None
        collateral_term = _has(
            r"\b(?:security interest|collateral|lien|pledge|secured by|security deposit)\b",
            text,
        )
        if not collateral_term:
            return None
        explicit = _has(
            r"\b(?:grant\w*\s+(?:a\s+)?(?:security interest|lien)|"
            r"(?:security interest|lien|pledge)\s+in\b|"
            r"(?:collateral|assets?)\s+(?:shall\s+be\s+)?(?:secure|securing)|"
            r"secured by\s+(?:the\s+)?[\w-]+|"
            r"security deposit\s+(?:to secure|for)\b)",
            text,
        )
        status = "explicit" if explicit else "uncertain"
        missing = _missing_collateral(text)
        explanation = (
            "The matched text explicitly identifies a security interest or collateral arrangement."
            if explicit
            else "The matched text mentions collateral or security terminology but does not clearly establish the security arrangement."
        )

    if missing:
        explanation += " The matched text does not specify: " + ", ".join(missing) + "."
    return status, explanation, missing


_TOPICS = {
    "en": {
        "payment_obligation": "payment obligation",
        "deadline": "deadline",
        "penalty": "penalty",
        "termination_renewal": "termination or renewal",
        "collateral_security": "collateral or security arrangement",
    },
    "hi": {
        "payment_obligation": "भुगतान दायित्व",
        "deadline": "समय-सीमा",
        "penalty": "दंड",
        "termination_renewal": "समाप्ति या नवीनीकरण",
        "collateral_security": "संपार्श्विक या सुरक्षा व्यवस्था",
    },
}

_MISSING_INFORMATION_HI = {
    "payer or obligated party": "भुगतानकर्ता या बाध्य पक्ष",
    "amount or calculation basis": "राशि या गणना का आधार",
    "due date or timing condition": "देय तिथि या समय की शर्त",
    "required action": "आवश्यक कार्रवाई",
    "deadline date or period": "समय-सीमा की तिथि या अवधि",
    "event that starts the period": "अवधि शुरू करने वाली घटना",
    "penalty amount or calculation basis": "दंड राशि या गणना का आधार",
    "triggering event": "लागू होने वाली घटना",
    "party entitled or required to act": "कार्य करने का अधिकार या दायित्व रखने वाला पक्ष",
    "termination or renewal trigger": "समाप्ति या नवीनीकरण की शर्त",
    "notice period or renewal term": "सूचना अवधि या नवीनीकरण की अवधि",
    "granting or secured party": "अधिकार देने वाला या सुरक्षित पक्ष",
    "collateral asset": "संपार्श्विक संपत्ति",
    "secured obligation": "सुरक्षित दायित्व",
}

_EXPLANATIONS_HI = {
    "payment_obligation": {
        "explicit": "मिलान किए गए पाठ में भुगतान का दायित्व स्पष्ट रूप से बताया गया है।",
        "uncertain": "मिलान किया गया पाठ संभावित भुगतान दायित्व का संकेत देता है, लेकिन इसे स्पष्ट रूप से नहीं बताता।",
    },
    "deadline": {
        "explicit": "मिलान किए गए पाठ में कार्रवाई और उसकी समय-सीमा या समय की शर्त बताई गई है।",
        "uncertain": "मिलान किए गए पाठ में समय-संबंधी शब्द हैं, लेकिन कार्रवाई और उसकी समय-सीमा दोनों स्पष्ट नहीं हैं।",
    },
    "penalty": {
        "explicit": "मिलान किया गया पाठ शुल्क, चार्ज, ब्याज या हर्जाने को देरी, चूक या उल्लंघन से जोड़ता है।",
        "uncertain": "मिलान किए गए पाठ में संभावित दंड का उल्लेख है, लेकिन उसे देरी, चूक या उल्लंघन से स्पष्ट रूप से नहीं जोड़ा गया है।",
    },
    "termination_renewal": {
        "explicit": "मिलान किए गए पाठ में समाप्ति या नवीनीकरण की व्यवस्था स्पष्ट रूप से बताई गई है।",
        "uncertain": "मिलान किए गए पाठ में समाप्ति या नवीनीकरण का उल्लेख है, लेकिन अधिकार या व्यवस्था स्पष्ट नहीं है।",
    },
    "collateral_security": {
        "explicit": "मिलान किया गया पाठ सुरक्षा हित या संपार्श्विक व्यवस्था की स्पष्ट पहचान करता है।",
        "uncertain": "मिलान किए गए पाठ में संपार्श्विक या सुरक्षा संबंधी शब्द हैं, लेकिन व्यवस्था स्पष्ट नहीं है।",
    },
}


def _counter_questions(
    findings: list[dict[str, Any]], language: str = "en"
) -> list[str]:
    topics = _TOPICS[language]
    questions = []
    for finding in findings:
        if finding["match_status"] == "uncertain":
            if language == "hi":
                questions.append(
                    f"उद्धृत पाठ में {topics[finding['category']]} से संबंधित शब्दों का क्या अर्थ है?"
                )
            else:
                questions.append(
                    f"What does the {topics[finding['category']]} wording refer to in the cited text?"
                )
    for finding in findings:
        if finding["completeness"] == "incomplete":
            details = ", ".join(finding["missing_information"])
            if language == "hi":
                questions.append(
                    f"उद्धृत पाठ में बताए गए {topics[finding['category']]} के बारे में {details} की जानकारी क्या है?"
                )
            else:
                questions.append(
                    f"What {details} applies to the {topics[finding['category']]} described in the cited text?"
                )
    found = {finding["category"] for finding in findings}
    for category in CATEGORIES:
        if category not in found:
            if language == "hi":
                questions.append(
                    f"क्या निकाले गए पाठ में {topics[category]} से जुड़ा कोई ऐसा प्रावधान है जो इन नियमों से मेल नहीं खाता?"
                )
            else:
                questions.append(
                    f"Does the extracted text include a {topics[category]} provision that was not matched?"
                )
    for finding in findings:
        if finding["match_status"] == "explicit" and finding["completeness"] == "complete":
            if language == "hi":
                questions.append(
                    f"उद्धृत पाठ में बताए गए {topics[finding['category']]} संबंधी प्रावधान पक्षों पर कैसे लागू होते हैं?"
                )
            else:
                questions.append(
                    f"How does the {topics[finding['category']]} provision apply to the parties?"
                )

    unique_questions = list(dict.fromkeys(questions))
    while len(unique_questions) < 2:
        if language == "hi":
            unique_questions.append(
                "क्या निकाले गए पाठ के किसी अन्य हिस्से में इससे जुड़ी और जानकारी है?"
            )
        else:
            unique_questions.append(
                "Is there additional relevant wording elsewhere in the extracted text?"
            )
    return unique_questions[:2]


def analyze_extraction(
    extraction: dict[str, Any], language: str = "en"
) -> dict[str, Any]:
    """Return rule-based findings with English or Hindi explanatory text."""
    if language not in ("en", "hi"):
        raise ValueError("language must be 'en' or 'hi'.")
    if not isinstance(extraction, dict):
        raise ValueError("Extraction must be a PDF or DOCX extraction dictionary.")

    units = _source_units(extraction)
    findings = []
    for text, locator in units:
        for source_text in _split_text(text):
            for category in CATEGORIES:
                result = _finding_for(category, source_text)
                if result is None:
                    continue
                match_status, explanation, missing = result
                if language == "hi":
                    missing = [
                        _MISSING_INFORMATION_HI.get(
                            item, f"अन्य जानकारी: {item}"
                        )
                        for item in missing
                    ]
                    explanation = _EXPLANATIONS_HI[category][match_status]
                    if (
                        category == "penalty"
                        and match_status == "explicit"
                        and _OCCUPATION_PENALTY_TRIGGER.search(source_text)
                    ):
                        explanation = (
                            "मिलान किया गया पाठ अनधिकृत कब्जे या अवधि समाप्त होने के बाद "
                            "कब्जा जारी रखने से जुड़े दंड की पहचान करता है।"
                        )
                    if missing:
                        explanation += (
                            " मिलान किया गया पाठ इन बातों को निर्दिष्ट नहीं करता: "
                            + ", ".join(missing)
                            + "।"
                        )
                findings.append(
                    {
                        "category": category,
                        "source_text": source_text,
                        "source": locator.copy(),
                        "explanation": explanation,
                        "match_status": match_status,
                        "completeness": "incomplete" if missing else "complete",
                        "missing_information": missing,
                    }
                )

    return {
        "findings": findings,
        "counter_questions": _counter_questions(findings, language),
    }
