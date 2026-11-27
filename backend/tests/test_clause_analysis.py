import unittest
from unittest.mock import patch

from clause_analysis import analyze_extraction


def pdf(text, page=1):
    return {
        "filename": "contract.pdf",
        "file_type": "pdf",
        "pages": [{"page": page, "text": text}],
        "text": text,
    }


def docx(blocks):
    return {
        "filename": "contract.docx",
        "file_type": "docx",
        "content": blocks,
        "text": "",
    }


class ClauseAnalysisTests(unittest.TestCase):
    def find_category(self, result, category):
        return [finding for finding in result["findings"] if finding["category"] == category]

    def test_payment_obligation_positive_and_negative(self):
        result = analyze_extraction(
            pdf("The Borrower shall pay $500 within 30 days after invoice receipt.")
        )
        finding = self.find_category(result, "payment_obligation")[0]
        self.assertEqual(
            finding["source_text"],
            "The Borrower shall pay $500 within 30 days after invoice receipt.",
        )
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "complete")
        self.assertEqual(finding["missing_information"], [])
        self.assertEqual(
            finding["explanation"],
            "The matched text explicitly states a payment obligation.",
        )

        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("No payment is due under this provision.")),
                "payment_obligation",
            ),
            [],
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("The parties discussed payment options.")),
                "payment_obligation",
            ),
            [],
        )
        uncertain = self.find_category(
            analyze_extraction(pdf("The Borrower may be required to pay the fee.")),
            "payment_obligation",
        )[0]
        self.assertEqual(uncertain["match_status"], "uncertain")

    def test_payment_negations_do_not_create_findings(self):
        for text in (
            "The Borrower is not required to pay the fee.",
            "The Borrower has no obligation to pay the fee.",
        ):
            with self.subTest(text=text):
                result = analyze_extraction(pdf(text))
                self.assertEqual(
                    self.find_category(result, "payment_obligation"),
                    [],
                )

    def test_payment_obligation_incomplete_does_not_invent_values(self):
        finding = self.find_category(
            analyze_extraction(pdf("The Borrower shall pay the fee.")),
            "payment_obligation",
        )[0]
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(
            finding["missing_information"],
            ["amount or calculation basis", "due date or timing condition"],
        )
        self.assertNotIn("amount", finding)
        self.assertNotIn("date", finding)

    def test_deadline_positive_and_negative(self):
        text = "The Supplier must deliver within 10 days after receipt."
        result = analyze_extraction(pdf(text))
        finding = self.find_category(result, "deadline")[0]
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "complete")
        self.assertEqual(finding["source_text"], text)
        self.assertEqual(
            finding["explanation"],
            "The matched text states an action and a deadline or timing condition.",
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("The agreement is dated January 15, 2026.")),
                "deadline",
            ),
            [],
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(
                    pdf("The agreement shall remain effective within 30 days.")
                ),
                "deadline",
            ),
            [],
        )

    def test_deadline_incomplete_start_event(self):
        finding = self.find_category(
            analyze_extraction(pdf("The Supplier must deliver the goods within 10 days.")),
            "deadline",
        )[0]
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(finding["missing_information"], ["event that starts the period"])

    def test_penalty_positive_and_negative(self):
        result = analyze_extraction(
            pdf("Late payment incurs a 2% fee.")
        )
        finding = self.find_category(result, "penalty")[0]
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "complete")
        self.assertEqual(finding["source_text"], "Late payment incurs a 2% fee.")
        self.assertEqual(
            finding["explanation"],
            "The matched text links a fee, charge, interest, or damages to lateness, default, or breach.",
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("Interest accrues on the loan balance.")),
                "penalty",
            ),
            [],
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("No penalty applies to late payment.")),
                "penalty",
            ),
            [],
        )
        self.assertEqual(
            self.find_category(result, "payment_obligation"),
            [],
        )
        monthly_interest = analyze_extraction(pdf("Interest accrues monthly."))
        self.assertEqual(self.find_category(monthly_interest, "penalty"), [])
        self.assertEqual(self.find_category(monthly_interest, "deadline"), [])

    def test_penalty_incomplete(self):
        finding = self.find_category(
            analyze_extraction(pdf("A penalty applies.")),
            "penalty",
        )[0]
        self.assertEqual(finding["match_status"], "uncertain")
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(
            finding["missing_information"],
            ["penalty amount or calculation basis", "triggering event"],
        )

    def test_termination_renewal_positive_and_negative(self):
        result = analyze_extraction(
            pdf(
                "Either party may terminate this agreement for breach "
                "after 30 days' notice."
            )
        )
        finding = self.find_category(result, "termination_renewal")[0]
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "complete")
        self.assertEqual(
            finding["source_text"],
            "Either party may terminate this agreement for breach after 30 days' notice.",
        )
        self.assertEqual(
            finding["explanation"],
            "The matched text explicitly states a termination or renewal mechanism.",
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("The terms and conditions are listed below.")),
                "termination_renewal",
            ),
            [],
        )

    def test_termination_renewal_incomplete(self):
        finding = self.find_category(
            analyze_extraction(pdf("This agreement may terminate.")),
            "termination_renewal",
        )[0]
        self.assertEqual(finding["match_status"], "uncertain")
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(
            finding["missing_information"],
            [
                "party entitled or required to act",
                "termination or renewal trigger",
                "notice period or renewal term",
            ],
        )

    def test_passive_termination_right_is_explicit_but_incomplete(self):
        text = "The agreement may be terminated by either party."
        finding = self.find_category(
            analyze_extraction(pdf(text)),
            "termination_renewal",
        )[0]
        self.assertEqual(finding["source_text"], text)
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(
            finding["missing_information"],
            ["termination or renewal trigger", "notice period or renewal term"],
        )

    def test_collateral_security_positive_and_negative(self):
        result = analyze_extraction(
            pdf(
                "The Borrower grants a security interest in the equipment "
                "to secure the loan."
            )
        )
        finding = self.find_category(result, "collateral_security")[0]
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "complete")
        self.assertEqual(
            finding["source_text"],
            "The Borrower grants a security interest in the equipment to secure the loan.",
        )
        self.assertEqual(
            finding["explanation"],
            "The matched text explicitly identifies a security interest or collateral arrangement.",
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("The provider maintains data security controls.")),
                "collateral_security",
            ),
            [],
        )
        self.assertEqual(
            self.find_category(
                analyze_extraction(pdf("The contract mentions a security interest.")),
                "collateral_security",
            )[0]["match_status"],
            "uncertain",
        )

    def test_collateral_without_stated_secured_obligation_is_incomplete(self):
        text = "The Borrower grants a security interest in its equipment."
        finding = self.find_category(
            analyze_extraction(pdf(text)),
            "collateral_security",
        )[0]
        self.assertEqual(finding["source_text"], text)
        self.assertEqual(finding["match_status"], "explicit")
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(finding["missing_information"], ["secured obligation"])
        self.assertEqual(
            finding["explanation"],
            "The matched text explicitly identifies a security interest or collateral arrangement. "
            "The matched text does not specify: secured obligation.",
        )

    def test_collateral_security_incomplete(self):
        finding = self.find_category(
            analyze_extraction(pdf("A security interest is granted.")),
            "collateral_security",
        )[0]
        self.assertEqual(finding["completeness"], "incomplete")
        self.assertEqual(
            finding["missing_information"],
            [
                "granting or secured party",
                "collateral asset",
                "secured obligation",
            ],
        )

    def test_pdf_locator_is_one_based(self):
        finding = self.find_category(
            analyze_extraction(pdf("The Borrower shall pay $500.", page=4)),
            "payment_obligation",
        )[0]
        self.assertEqual(finding["source"], {"kind": "pdf", "page": 4})

    def test_docx_paragraph_locator_and_exact_text(self):
        text = "The Borrower shall pay $500 within 30 days after receipt."
        result = analyze_extraction(
            docx(
                [
                    {"type": "paragraph", "text": "General provisions."},
                    {"type": "paragraph", "text": text},
                ]
            )
        )
        finding = self.find_category(result, "payment_obligation")[0]
        self.assertEqual(finding["source_text"], text)
        self.assertEqual(
            finding["source"],
            {"kind": "docx", "block_index": 1, "block_type": "paragraph"},
        )

    def test_docx_table_locator_includes_block_row_and_cell(self):
        text = "The Borrower grants a security interest in equipment to secure the loan."
        result = analyze_extraction(
            docx(
                [
                    {"type": "paragraph", "text": "Security"},
                    {"type": "table", "rows": [["Heading"], [text, "Other term"]]},
                ]
            )
        )
        finding = self.find_category(result, "collateral_security")[0]
        self.assertEqual(finding["source_text"], text)
        self.assertEqual(
            finding["source"],
            {
                "kind": "docx",
                "block_index": 1,
                "block_type": "table",
                "row_index": 1,
                "cell_index": 0,
            },
        )

    def test_equivalent_pdf_and_docx_clause_has_same_finding(self):
        text = "The Borrower shall pay $500 within 30 days after receipt."
        pdf_finding = self.find_category(analyze_extraction(pdf(text)), "payment_obligation")[0]
        docx_finding = self.find_category(
            analyze_extraction(docx([{"type": "paragraph", "text": text}])),
            "payment_obligation",
        )[0]
        self.assertEqual(pdf_finding["source_text"], docx_finding["source_text"])
        self.assertEqual(pdf_finding["explanation"], docx_finding["explanation"])
        self.assertEqual(pdf_finding["match_status"], docx_finding["match_status"])
        self.assertEqual(pdf_finding["completeness"], docx_finding["completeness"])

    def test_clauses_spanning_source_units_are_not_joined(self):
        extraction = docx(
            [
                {"type": "paragraph", "text": "The Borrower shall"},
                {"type": "paragraph", "text": "pay $500."},
            ]
        )
        self.assertEqual(
            analyze_extraction(extraction)["findings"],
            [],
        )

    def test_exactly_two_counter_questions_prioritize_incomplete_finding(self):
        result = analyze_extraction(pdf("The Borrower shall pay the fee."))
        self.assertEqual(len(result["counter_questions"]), 2)
        self.assertIn("amount or calculation basis", result["counter_questions"][0])
        self.assertIn("payment obligation", result["counter_questions"][0])
        self.assertIn("deadline", result["counter_questions"][1])

    def test_empty_supported_extraction_returns_no_findings_and_two_questions(self):
        result = analyze_extraction({"file_type": "pdf", "pages": [], "text": ""})
        self.assertEqual(result["findings"], [])
        self.assertEqual(len(result["counter_questions"]), 2)

    def test_malformed_and_unsupported_extractions_raise_value_error(self):
        for extraction in (
            None,
            {},
            {"file_type": "pdf", "pages": [{"page": 0, "text": "text"}]},
            {"file_type": "docx", "content": [{"type": "table", "rows": "bad"}]},
            {"file_type": "txt"},
        ):
            with self.subTest(extraction=extraction):
                with self.assertRaises(ValueError):
                    analyze_extraction(extraction)

    def test_hindi_localizes_explanations_and_missing_information(self):
        source_text = "The Borrower shall pay the fee."
        extraction = pdf(source_text)
        english = analyze_extraction(extraction)
        hindi = analyze_extraction(extraction, language="hi")

        english_finding = self.find_category(english, "payment_obligation")[0]
        hindi_finding = self.find_category(hindi, "payment_obligation")[0]
        self.assertEqual(hindi_finding["source_text"], source_text)
        self.assertEqual(
            hindi_finding["source_text"],
            english_finding["source_text"],
        )
        self.assertEqual(
            hindi_finding["missing_information"],
            ["राशि या गणना का आधार", "देय तिथि या समय की शर्त"],
        )
        self.assertEqual(
            hindi_finding["explanation"],
            "मिलान किए गए पाठ में भुगतान का दायित्व स्पष्ट रूप से बताया गया है। "
            "मिलान किया गया पाठ इन बातों को निर्दिष्ट नहीं करता: "
            "राशि या गणना का आधार, देय तिथि या समय की शर्त।",
        )
        self.assertEqual(len(hindi["counter_questions"]), 2)
        self.assertEqual(
            hindi["counter_questions"][0],
            "उद्धृत पाठ में बताए गए भुगतान दायित्व के बारे में "
            "राशि या गणना का आधार, देय तिथि या समय की शर्त की जानकारी क्या है?",
        )
        self.assertTrue(all(any("\u0900" <= char <= "\u097f" for char in question)
                            for question in hindi["counter_questions"]))

    def test_hindi_localizes_each_category_without_changing_source_text(self):
        clauses = {
            "payment_obligation": "The Borrower shall pay $500 within 30 days after receipt.",
            "deadline": "The Supplier must deliver within 10 days after receipt.",
            "penalty": "Late payment incurs a 2% fee.",
            "termination_renewal": (
                "Either party may terminate this agreement for breach "
                "after 30 days' notice."
            ),
            "collateral_security": (
                "The Borrower grants a security interest in equipment "
                "to secure the loan."
            ),
        }
        for category, expected_source_text in clauses.items():
            with self.subTest(category=category):
                extraction = pdf(expected_source_text)
                english = analyze_extraction(extraction)
                hindi = analyze_extraction(extraction, language="hi")
                english_finding = self.find_category(english, category)[0]
                hindi_finding = self.find_category(hindi, category)[0]
                self.assertEqual(hindi_finding["source_text"], expected_source_text)
                self.assertEqual(
                    hindi_finding["source_text"],
                    english_finding["source_text"],
                )
                self.assertTrue(
                    any("\u0900" <= char <= "\u097f"
                        for char in hindi_finding["explanation"])
                )

    def test_analyzer_rejects_unsupported_explanation_language(self):
        with self.assertRaises(ValueError):
            analyze_extraction(pdf("A provision."), language="fr")

    def test_hindi_missing_information_falls_back_for_unmapped_values(self):
        def finding_with_unmapped_missing_information(category, text):
            if category == "payment_obligation" and text == "A clause.":
                return "explicit", "English explanation", ["future missing value"]
            return None

        with patch(
            "clause_analysis._finding_for",
            side_effect=finding_with_unmapped_missing_information,
        ):
            result = analyze_extraction(pdf("A clause."), language="hi")

        finding = self.find_category(result, "payment_obligation")[0]
        self.assertEqual(
            finding["missing_information"],
            ["अन्य जानकारी: future missing value"],
        )
        self.assertIn(
            "अन्य जानकारी: future missing value",
            finding["explanation"],
        )


if __name__ == "__main__":
    unittest.main()
